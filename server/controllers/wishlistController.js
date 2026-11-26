const pool = require('../config/db');
const { parseId, handleError } = require('../services/helpers');

// ---------- GET /api/wishlist  (any logged-in user) ----------
exports.getWishlist = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.title, b.cover_image, c.name AS category,
              COALESCE(string_agg(DISTINCT a.name, ', '), '') AS authors,
              (SELECT COUNT(*)::int FROM book_copies bc
               WHERE bc.book_id = b.id AND bc.status = 'available') AS available_copies
       FROM wishlist w
       JOIN books b ON b.id = w.book_id
       LEFT JOIN categories c ON c.id = b.category_id
       LEFT JOIN book_authors ba ON ba.book_id = b.id
       LEFT JOIN authors a ON a.id = ba.author_id
       WHERE w.user_id = $1
       GROUP BY b.id, c.id
       ORDER BY b.title`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- POST /api/wishlist  (any logged-in user) ----------
// Body: { "book_id": 1 }
exports.addToWishlist = async (req, res) => {
  try {
    const bookId = parseId((req.body || {}).book_id);
    if (!bookId) return res.status(400).json({ message: 'book_id is required' });

    const book = await pool.query('SELECT title FROM books WHERE id = $1', [bookId]);
    if (book.rows.length === 0) {
      return res.status(404).json({ message: 'Book not found' });
    }

    const result = await pool.query(
      `INSERT INTO wishlist (user_id, book_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [req.user.id, bookId]
    );
    if (result.rowCount === 0) {
      return res.status(409).json({ message: 'This book is already in your wishlist' });
    }

    res.status(201).json({ message: 'Added to wishlist', book_id: bookId, title: book.rows[0].title });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- DELETE /api/wishlist/:bookId  (any logged-in user) ----------
exports.removeFromWishlist = async (req, res) => {
  try {
    const bookId = parseId(req.params.bookId);
    if (!bookId) return res.status(400).json({ message: 'Invalid book id' });

    const result = await pool.query(
      'DELETE FROM wishlist WHERE user_id = $1 AND book_id = $2',
      [req.user.id, bookId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'This book is not in your wishlist' });
    }

    res.json({ message: 'Removed from wishlist' });
  } catch (err) {
    handleError(err, res);
  }
};
