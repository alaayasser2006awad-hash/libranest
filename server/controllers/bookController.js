const pool = require('../config/db');
const { logAction } = require('../services/auditService');

// ---------- helpers ----------

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Optional text field: returns { value } or { error: true }
function optionalString(v, max) {
  if (v === undefined || v === null || v === '') return { value: null };
  if (typeof v !== 'string' || v.trim().length > max) return { error: true };
  return { value: v.trim() };
}

// Validates the body used by create and update. Returns { error } or { data }
function validateBook(body) {
  if (!body || typeof body !== 'object') return { error: 'Request body is required' };

  const { title, isbn, category_id, publisher, publication_year, description, cover_image, authors } = body;

  if (typeof title !== 'string' || title.trim().length < 1 || title.trim().length > 200) {
    return { error: 'Title is required (max 200 characters)' };
  }

  const isbnR = optionalString(isbn, 20);
  if (isbnR.error) return { error: 'ISBN must be text of at most 20 characters' };

  const publisherR = optionalString(publisher, 100);
  if (publisherR.error) return { error: 'Publisher must be text of at most 100 characters' };

  const descriptionR = optionalString(description, 5000);
  if (descriptionR.error) return { error: 'Description must be text of at most 5000 characters' };

  const coverR = optionalString(cover_image, 255);
  if (coverR.error) return { error: 'cover_image must be text of at most 255 characters' };

  let categoryId = null;
  if (category_id !== undefined && category_id !== null && category_id !== '') {
    categoryId = parseId(category_id);
    if (!categoryId) return { error: 'category_id must be a valid category id' };
  }

  let year = null;
  if (publication_year !== undefined && publication_year !== null && publication_year !== '') {
    year = Number(publication_year);
    if (!Number.isInteger(year) || year < 1000 || year > 2100) {
      return { error: 'publication_year must be between 1000 and 2100' };
    }
  }

  if (!Array.isArray(authors) || authors.length < 1 || authors.length > 10) {
    return { error: 'authors must be a list of 1 to 10 names' };
  }
  const cleanAuthors = [];
  for (const a of authors) {
    if (typeof a !== 'string' || a.trim().length < 1 || a.trim().length > 100) {
      return { error: 'Each author name must be 1 to 100 characters' };
    }
    const name = a.trim();
    if (!cleanAuthors.some((x) => x.toLowerCase() === name.toLowerCase())) cleanAuthors.push(name);
  }

  return {
    data: {
      title: title.trim(),
      isbn: isbnR.value,
      category_id: categoryId,
      publisher: publisherR.value,
      publication_year: year,
      description: descriptionR.value,
      cover_image: coverR.value,
      authors: cleanAuthors,
    },
  };
}

// Replaces the authors of a book (creates authors that don't exist yet)
async function setAuthors(client, bookId, authorNames) {
  await client.query('DELETE FROM book_authors WHERE book_id = $1', [bookId]);

  for (const name of authorNames) {
    const found = await client.query('SELECT id FROM authors WHERE LOWER(name) = LOWER($1)', [name]);
    let authorId;
    if (found.rows.length > 0) {
      authorId = found.rows[0].id;
    } else {
      const created = await client.query('INSERT INTO authors (name) VALUES ($1) RETURNING id', [name]);
      authorId = created.rows[0].id;
    }
    await client.query(
      'INSERT INTO book_authors (book_id, author_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [bookId, authorId]
    );
  }
}

function handleDbError(err, res) {
  if (err.code === '23505') {
    return res.status(409).json({ message: 'A book with this ISBN already exists' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ message: 'Invalid category_id' });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error' });
}

// ---------- GET /api/books  (public) ----------
// Query params: title, author, category (id), year, available (true/false), page, limit
exports.listBooks = async (req, res) => {
  try {
    const { title, author, category, year, available } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

    const conditions = [];
    const params = [];

    if (typeof title === 'string' && title.trim()) {
      params.push(`%${title.trim()}%`);
      conditions.push(`b.title ILIKE $${params.length}`);
    }

    if (typeof author === 'string' && author.trim()) {
      params.push(`%${author.trim()}%`);
      conditions.push(
        `EXISTS (SELECT 1 FROM book_authors ba2
                 JOIN authors a2 ON a2.id = ba2.author_id
                 WHERE ba2.book_id = b.id AND a2.name ILIKE $${params.length})`
      );
    }

    if (category !== undefined) {
      const categoryId = parseId(category);
      if (!categoryId) return res.status(400).json({ message: 'category must be a category id' });
      params.push(categoryId);
      conditions.push(`b.category_id = $${params.length}`);
    }

    if (year !== undefined) {
      const y = parseInt(year, 10);
      if (!Number.isInteger(y)) return res.status(400).json({ message: 'year must be a number' });
      params.push(y);
      conditions.push(`b.publication_year = $${params.length}`);
    }

    if (available === 'true' || available === 'false') {
      const hasCopy = `EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.status = 'available')`;
      conditions.push(available === 'true' ? hasCopy : `NOT ${hasCopy}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM books b ${where}`, params);
    const total = countResult.rows[0].total;

    const listParams = [...params, limit, (page - 1) * limit];
    const result = await pool.query(
      `SELECT b.id, b.title, b.isbn, b.publisher, b.publication_year, b.description, b.cover_image,
              c.id AS category_id, c.name AS category,
              COALESCE(string_agg(DISTINCT a.name, ', '), '') AS authors,
              (SELECT COUNT(*)::int FROM book_copies bc
                 WHERE bc.book_id = b.id AND bc.status = 'available') AS available_copies,
              (SELECT COUNT(*)::int FROM book_copies bc
                 WHERE bc.book_id = b.id) AS total_copies
       FROM books b
       LEFT JOIN categories c ON c.id = b.category_id
       LEFT JOIN book_authors ba ON ba.book_id = b.id
       LEFT JOIN authors a ON a.id = ba.author_id
       ${where}
       GROUP BY b.id, c.id
       ORDER BY b.title
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams
    );

    res.json({
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
      books: result.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ---------- GET /api/books/:id  (public) ----------
exports.getBook = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid book id' });

    const bookResult = await pool.query(
      `SELECT b.id, b.title, b.isbn, b.publisher, b.publication_year, b.description, b.cover_image,
              c.id AS category_id, c.name AS category,
              (SELECT COUNT(*)::int FROM book_copies bc
                 WHERE bc.book_id = b.id AND bc.status = 'available') AS available_copies,
              (SELECT COUNT(*)::int FROM book_copies bc
                 WHERE bc.book_id = b.id) AS total_copies
       FROM books b
       LEFT JOIN categories c ON c.id = b.category_id
       WHERE b.id = $1`,
      [id]
    );
    if (bookResult.rows.length === 0) {
      return res.status(404).json({ message: 'Book not found' });
    }

    const authorsResult = await pool.query(
      `SELECT a.id, a.name
       FROM authors a
       JOIN book_authors ba ON ba.author_id = a.id
       WHERE ba.book_id = $1
       ORDER BY a.name`,
      [id]
    );

    const reviewsResult = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.book_id = $1
       ORDER BY r.created_at DESC`,
      [id]
    );

    const reviews = reviewsResult.rows;
    const averageRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
        : null;

    res.json({
      ...bookResult.rows[0],
      authors: authorsResult.rows,
      average_rating: averageRating,
      review_count: reviews.length,
      reviews,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ---------- POST /api/books  (librarian / admin) ----------
exports.createBook = async (req, res) => {
  const { error, data } = validateBook(req.body);
  if (error) return res.status(400).json({ message: error });

  let copies = 1;
  if (req.body.copies !== undefined) {
    copies = Number(req.body.copies);
    if (!Number.isInteger(copies) || copies < 1 || copies > 50) {
      return res.status(400).json({ message: 'copies must be a whole number between 1 and 50' });
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO books (title, isbn, category_id, publisher, publication_year, description, cover_image)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [data.title, data.isbn, data.category_id, data.publisher, data.publication_year, data.description, data.cover_image]
    );
    const bookId = result.rows[0].id;

    await setAuthors(client, bookId, data.authors);
    await client.query(
      'INSERT INTO book_copies (book_id) SELECT $1::int FROM generate_series(1, $2::int)',
      [bookId, copies]
    );
    await logAction(req.user.id, 'CREATE_BOOK', 'book', bookId, client);

    await client.query('COMMIT');
    res.status(201).json({ message: 'Book added', id: bookId });
  } catch (err) {
    await client.query('ROLLBACK');
    handleDbError(err, res);
  } finally {
    client.release();
  }
};

// ---------- PUT /api/books/:id  (librarian / admin) ----------
// Send the full book data. Optional "add_copies" adds new copies to the shelf.
exports.updateBook = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Invalid book id' });

  const { error, data } = validateBook(req.body);
  if (error) return res.status(400).json({ message: error });

  let addCopies = 0;
  if (req.body.add_copies !== undefined) {
    addCopies = Number(req.body.add_copies);
    if (!Number.isInteger(addCopies) || addCopies < 0 || addCopies > 50) {
      return res.status(400).json({ message: 'add_copies must be a whole number between 0 and 50' });
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE books
       SET title = $1, isbn = $2, category_id = $3, publisher = $4,
           publication_year = $5, description = $6, cover_image = $7
       WHERE id = $8
       RETURNING id`,
      [data.title, data.isbn, data.category_id, data.publisher, data.publication_year, data.description, data.cover_image, id]
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Book not found' });
    }

    await setAuthors(client, id, data.authors);
    if (addCopies > 0) {
      await client.query(
        'INSERT INTO book_copies (book_id) SELECT $1::int FROM generate_series(1, $2::int)',
        [id, addCopies]
      );
    }
    await logAction(req.user.id, 'UPDATE_BOOK', 'book', id, client);

    await client.query('COMMIT');
    res.json({ message: 'Book updated', id });
  } catch (err) {
    await client.query('ROLLBACK');
    handleDbError(err, res);
  } finally {
    client.release();
  }
};

// ---------- DELETE /api/books/:id  (librarian / admin) ----------
exports.deleteBook = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Invalid book id' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const exists = await client.query('SELECT id FROM books WHERE id = $1', [id]);
    if (exists.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Book not found' });
    }

    // A book with loan history is kept, so past records stay correct
    const loans = await client.query(
      `SELECT 1
       FROM loans l
       JOIN book_copies bc ON bc.id = l.copy_id
       WHERE bc.book_id = $1
       LIMIT 1`,
      [id]
    );
    if (loans.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'This book has loan history and cannot be deleted' });
    }

    await client.query('DELETE FROM books WHERE id = $1', [id]);
    await logAction(req.user.id, 'DELETE_BOOK', 'book', id, client);

    await client.query('COMMIT');
    res.json({ message: 'Book deleted' });
  } catch (err) {

    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
};
