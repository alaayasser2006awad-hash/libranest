const pool = require('../config/db');
const { parseId, handleError } = require('../services/helpers');

// ---------- POST /api/books/:id/reviews  (any logged-in user) ----------
// Body: { "rating": 5, "comment": "Loved it" }
// Posting again for the same book updates your own review.
exports.saveReview = async (req, res) => {
  try {
    const bookId = parseId(req.params.id);
    if (!bookId) return res.status(400).json({ message: 'Invalid book id' });

    const body = req.body || {};

    if (typeof body.rating !== 'number' || !Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
      return res.status(400).json({ message: 'rating must be a whole number from 1 to 5' });
    }

    let comment = null;
    if (body.comment !== undefined && body.comment !== null && body.comment !== '') {
      if (typeof body.comment !== 'string' || body.comment.trim().length > 2000) {
        return res.status(400).json({ message: 'comment must be text of at most 2000 characters' });
      }
      comment = body.comment.trim();
    }

    const book = await pool.query('SELECT 1 FROM books WHERE id = $1', [bookId]);
    if (book.rows.length === 0) {
      return res.status(404).json({ message: 'Book not found' });
    }

    // Only members who borrowed AND returned the book can review it ("books they have read")
    const read = await pool.query(
      `SELECT 1
       FROM loans l
       JOIN book_copies bc ON bc.id = l.copy_id
       WHERE l.user_id = $1 AND bc.book_id = $2 AND l.returned_at IS NOT NULL
       LIMIT 1`,
      [req.user.id, bookId]
    );
    if (read.rows.length === 0) {
      return res.status(403).json({ message: 'You can review a book after you have borrowed and returned it' });
    }

    // One review per member per book: a second post updates the first
    const result = await pool.query(
      `INSERT INTO reviews (user_id, book_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, book_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()
       RETURNING id, (xmax = 0) AS inserted`,
      [req.user.id, bookId, body.rating, comment]
    );

    const { id, inserted } = result.rows[0];
    res.status(inserted ? 201 : 200).json({
      message: inserted ? 'Review added' : 'Review updated',
      id,
    });
  } catch (err) {
    handleError(err, res);
  }
};
