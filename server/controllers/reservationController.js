const pool = require('../config/db');
const { HttpError, parseId, withTransaction, handleError, lockBook } = require('../services/helpers');

// ---------- POST /api/reservations  (any logged-in user) ----------
// Body: { "book_id": 7 }
exports.createReservation = async (req, res) => {
  try {
    const bookId = parseId((req.body || {}).book_id);
    if (!bookId) return res.status(400).json({ message: 'book_id is required' });
    const userId = req.user.id;

    const reservation = await withTransaction(async (client) => {
      const book = await lockBook(client, bookId);

      // Cannot reserve a book you are already borrowing
      const loan = await client.query(
        `SELECT 1 FROM loans l
         JOIN book_copies bc ON bc.id = l.copy_id
         WHERE l.user_id = $1 AND bc.book_id = $2 AND l.returned_at IS NULL`,
        [userId, bookId]
      );
      if (loan.rows.length > 0) {
        throw new HttpError(409, 'You are already borrowing this book');
      }

      // Cannot reserve twice
      const queue = await client.query(
        `SELECT user_id FROM reservations WHERE book_id = $1 AND status = 'waiting'`,
        [bookId]
      );
      if (queue.rows.some((r) => r.user_id === userId)) {
        throw new HttpError(409, 'You already have a reservation for this book');
      }

      // Only reserve when no copy is free for you (all copies borrowed or already promised to the queue)
      const avail = await client.query(
        `SELECT COUNT(*)::int AS n FROM book_copies WHERE book_id = $1 AND status = 'available'`,
        [bookId]
      );
      if (avail.rows[0].n > queue.rows.length) {
        throw new HttpError(409, 'Copies are available, you can borrow this book directly');
      }

      const created = await client.query(
        `INSERT INTO reservations (user_id, book_id) VALUES ($1, $2) RETURNING id`,
        [userId, bookId]
      );

      return {
        id: created.rows[0].id,
        book_id: bookId,
        title: book.title,
        queue_position: queue.rows.length + 1,
      };
    });

    res.status(201).json({ message: 'Book reserved', reservation });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- GET /api/reservations/my  (any logged-in user) ----------
exports.myReservations = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.id, b.id AS book_id, b.title, b.cover_image, r.status, r.created_at,
              CASE WHEN r.status = 'waiting' THEN
                (SELECT COUNT(*)::int FROM reservations r2
                 WHERE r2.book_id = r.book_id AND r2.status = 'waiting'
                   AND (r2.created_at, r2.id) <= (r.created_at, r.id))
              END AS queue_position,
              (SELECT COUNT(*)::int FROM book_copies bc
               WHERE bc.book_id = r.book_id AND bc.status = 'available') AS available_copies
       FROM reservations r
       JOIN books b ON b.id = r.book_id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    // "ready_to_borrow" = it is this member's turn and a copy is on the shelf
    const rows = result.rows.map((r) => ({
      ...r,
      ready_to_borrow: r.status === 'waiting' && r.queue_position <= r.available_copies,
    }));
    res.json(rows);
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- DELETE /api/reservations/:id  (the owner) ----------
exports.cancelReservation = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid reservation id' });

    const result = await pool.query(
      `UPDATE reservations SET status = 'cancelled'
       WHERE id = $1 AND user_id = $2 AND status = 'waiting'
       RETURNING id`,
      [id, req.user.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Waiting reservation not found' });
    }
    res.json({ message: 'Reservation cancelled' });
  } catch (err) {
    handleError(err, res);
  }
};
