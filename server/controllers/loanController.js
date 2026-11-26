const pool = require('../config/db');
const rules = require('../config/rules');
const { HttpError, parseId, withTransaction, handleError, lockBook } = require('../services/helpers');

// Reused SQL pieces (a loan is "active" until it has a returned_at date)
const STATUS_SQL = `CASE WHEN l.returned_at IS NOT NULL THEN 'returned'
                         WHEN l.due_date < CURRENT_DATE THEN 'overdue'
                         ELSE 'active' END`;
const DAYS_OVERDUE_SQL = `CASE WHEN l.returned_at IS NULL AND l.due_date < CURRENT_DATE
                               THEN CURRENT_DATE - l.due_date ELSE 0 END`;

// ---------- POST /api/loans  (any logged-in user) ----------
// Body: { "book_id": 7 }
exports.borrowBook = async (req, res) => {
  try {
    const bookId = parseId((req.body || {}).book_id);
    if (!bookId) return res.status(400).json({ message: 'book_id is required' });
    const userId = req.user.id;

    const loan = await withTransaction(async (client) => {
      // Lock the book so two people cannot take the last copy at the same time
      const book = await lockBook(client, bookId);

      // Rule 1: no unpaid fines
      const fines = await client.query(
        `SELECT 1 FROM fines f
         JOIN loans l ON l.id = f.loan_id
         WHERE l.user_id = $1 AND f.is_paid = FALSE
         LIMIT 1`,
        [userId]
      );
      if (fines.rows.length > 0) {
        throw new HttpError(409, 'You have unpaid fines. Please pay them before borrowing');
      }

      // Rule 2: no overdue books
      const overdue = await client.query(
        `SELECT 1 FROM loans
         WHERE user_id = $1 AND returned_at IS NULL AND due_date < CURRENT_DATE
         LIMIT 1`,
        [userId]
      );
      if (overdue.rows.length > 0) {
        throw new HttpError(409, 'You have an overdue book. Please return it before borrowing');
      }

      // Rule 3: maximum number of active loans
      const active = await client.query(
        'SELECT COUNT(*)::int AS n FROM loans WHERE user_id = $1 AND returned_at IS NULL',
        [userId]
      );
      if (active.rows[0].n >= rules.MAX_ACTIVE_LOANS) {
        throw new HttpError(409, `You can borrow at most ${rules.MAX_ACTIVE_LOANS} books at the same time`);
      }

      // Rule 4: not already borrowing this book
      const same = await client.query(
        `SELECT 1 FROM loans l
         JOIN book_copies bc ON bc.id = l.copy_id
         WHERE l.user_id = $1 AND bc.book_id = $2 AND l.returned_at IS NULL`,
        [userId, bookId]
      );
      if (same.rows.length > 0) {
        throw new HttpError(409, 'You are already borrowing this book');
      }

      // Rule 5: a copy must be available, and the reservation queue has priority
      const avail = await client.query(
        `SELECT COUNT(*)::int AS n FROM book_copies WHERE book_id = $1 AND status = 'available'`,
        [bookId]
      );
      const available = avail.rows[0].n;
      if (available === 0) {
        throw new HttpError(409, 'No copies are available. You can reserve this book');
      }

      const queue = await client.query(
        `SELECT id, user_id FROM reservations
         WHERE book_id = $1 AND status = 'waiting'
         ORDER BY created_at, id`,
        [bookId]
      );
      const position = queue.rows.findIndex((r) => r.user_id === userId); // -1 = not in the queue

      if (position === -1) {
        // Not in the queue: only allowed if there are more copies than waiting members
        if (available <= queue.rows.length) {
          throw new HttpError(409, 'The available copies are held for members in the reservation queue');
        }
      } else if (position >= available) {
        throw new HttpError(409, 'Other members are ahead of you in the reservation queue');
      }

      // Take a copy and create the loan with an automatic due date
      const copy = await client.query(
        `SELECT id FROM book_copies
         WHERE book_id = $1 AND status = 'available'
         ORDER BY id LIMIT 1`,
        [bookId]
      );
      const copyId = copy.rows[0].id;
      await client.query(`UPDATE book_copies SET status = 'borrowed' WHERE id = $1`, [copyId]);

      const created = await client.query(
        `INSERT INTO loans (user_id, copy_id, due_date)
         VALUES ($1, $2, CURRENT_DATE + $3::int)
         RETURNING id, to_char(due_date, 'YYYY-MM-DD') AS due_date`,
        [userId, copyId, rules.LOAN_DAYS]
      );

      // If this member was in the queue, the reservation is now fulfilled
      if (position !== -1) {
        await client.query(`UPDATE reservations SET status = 'fulfilled' WHERE id = $1`, [queue.rows[position].id]);
      }

      return {
        id: created.rows[0].id,
        book_id: bookId,
        title: book.title,
        due_date: created.rows[0].due_date,
      };
    });

    res.status(201).json({ message: 'Book borrowed', loan });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- GET /api/loans/my  (any logged-in user) ----------
// Optional: ?status=active or ?status=history
exports.myLoans = async (req, res) => {
  try {
    const { status } = req.query;
    let filter = '';
    if (status === 'active') filter = 'AND l.returned_at IS NULL';
    else if (status === 'history') filter = 'AND l.returned_at IS NOT NULL';
    else if (status !== undefined) {
      return res.status(400).json({ message: 'status must be active or history' });
    }

    const result = await pool.query(
      `SELECT l.id, b.id AS book_id, b.title, b.cover_image,
              l.borrowed_at, to_char(l.due_date, 'YYYY-MM-DD') AS due_date,
              l.returned_at, l.renewed,
              ${STATUS_SQL} AS status,
              ${DAYS_OVERDUE_SQL} AS days_overdue,
              f.amount::float AS fine_amount, f.is_paid AS fine_paid
       FROM loans l
       JOIN book_copies bc ON bc.id = l.copy_id
       JOIN books b ON b.id = bc.book_id
       LEFT JOIN fines f ON f.loan_id = l.id
       WHERE l.user_id = $1 ${filter}
       ORDER BY (l.returned_at IS NULL) DESC, l.borrowed_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- GET /api/loans  (librarian / admin) ----------
// Optional: ?status=active | overdue | history
exports.listLoans = async (req, res) => {
  try {
    const { status } = req.query;
    let filter = '';
    if (status === 'active') filter = 'WHERE l.returned_at IS NULL';
    else if (status === 'overdue') filter = 'WHERE l.returned_at IS NULL AND l.due_date < CURRENT_DATE';
    else if (status === 'history') filter = 'WHERE l.returned_at IS NOT NULL';
    else if (status !== undefined) {
      return res.status(400).json({ message: 'status must be active, overdue or history' });
    }

    const result = await pool.query(
      `SELECT l.id, u.id AS user_id, u.full_name, u.email, b.title,
              l.borrowed_at, to_char(l.due_date, 'YYYY-MM-DD') AS due_date,
              l.returned_at, l.renewed,
              ${STATUS_SQL} AS status,
              ${DAYS_OVERDUE_SQL} AS days_overdue
       FROM loans l
       JOIN users u ON u.id = l.user_id
       JOIN book_copies bc ON bc.id = l.copy_id
       JOIN books b ON b.id = bc.book_id
       ${filter}
       ORDER BY l.borrowed_at DESC
       LIMIT 200`
    );
    res.json(result.rows);
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- POST /api/loans/:id/renew  (the borrower) ----------
exports.renewLoan = async (req, res) => {
  try {
    const loanId = parseId(req.params.id);
    if (!loanId) return res.status(400).json({ message: 'Invalid loan id' });

    const dueDate = await withTransaction(async (client) => {
      const found = await client.query(
        `SELECT l.user_id, l.returned_at, l.renewed, (l.due_date < CURRENT_DATE) AS is_overdue, bc.book_id
         FROM loans l
         JOIN book_copies bc ON bc.id = l.copy_id
         WHERE l.id = $1`,
        [loanId]
      );
      const loan = found.rows[0];
      // Members can only renew their own loans
      if (!loan || loan.user_id !== req.user.id) throw new HttpError(404, 'Loan not found');

      await lockBook(client, loan.book_id);

      if (loan.returned_at) throw new HttpError(409, 'This loan is already returned');
      if (loan.renewed) throw new HttpError(409, 'You can renew a loan only once');
      if (loan.is_overdue) throw new HttpError(409, 'Overdue loans cannot be renewed. Please return the book');

      const waiting = await client.query(
        `SELECT 1 FROM reservations WHERE book_id = $1 AND status = 'waiting' LIMIT 1`,
        [loan.book_id]
      );
      if (waiting.rows.length > 0) {
        throw new HttpError(409, 'This book is reserved by another member, so it cannot be renewed');
      }

      const updated = await client.query(
        `UPDATE loans
         SET due_date = due_date + $2::int, renewed = TRUE
         WHERE id = $1 AND renewed = FALSE AND returned_at IS NULL
         RETURNING to_char(due_date, 'YYYY-MM-DD') AS due_date`,
        [loanId, rules.RENEW_DAYS]
      );
      if (updated.rowCount === 0) throw new HttpError(409, 'This loan can no longer be renewed');

      return updated.rows[0].due_date;
    });

    res.json({ message: 'Loan renewed', due_date: dueDate });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- PUT /api/loans/:id/return  (librarian / admin) ----------
exports.returnLoan = async (req, res) => {
  try {
    const loanId = parseId(req.params.id);
    if (!loanId) return res.status(400).json({ message: 'Invalid loan id' });

    const result = await withTransaction(async (client) => {
      const found = await client.query(
        `SELECT l.copy_id, bc.book_id
         FROM loans l
         JOIN book_copies bc ON bc.id = l.copy_id
         WHERE l.id = $1`,
        [loanId]
      );
      if (found.rows.length === 0) throw new HttpError(404, 'Loan not found');
      const { copy_id, book_id } = found.rows[0];

      await lockBook(client, book_id);

      // Close the loan and count the overdue days (0 if returned on time)
      const updated = await client.query(
        `UPDATE loans
         SET returned_at = NOW()
         WHERE id = $1 AND returned_at IS NULL
         RETURNING GREATEST(returned_at::date - due_date, 0) AS overdue_days`,
        [loanId]
      );
      if (updated.rowCount === 0) throw new HttpError(409, 'This loan is already returned');
      const overdueDays = updated.rows[0].overdue_days;

      // The copy goes back on the shelf
      await client.query(`UPDATE book_copies SET status = 'available' WHERE id = $1`, [copy_id]);

      // Fine = overdue days x fine per day
      let fineAmount = 0;
      if (overdueDays > 0) {
        fineAmount = Math.round(overdueDays * rules.FINE_PER_DAY * 100) / 100;
        await client.query('INSERT INTO fines (loan_id, amount) VALUES ($1, $2)', [loanId, fineAmount]);
      }

      // Tell the librarian if members are waiting for this book
      const waiting = await client.query(
        `SELECT COUNT(*)::int AS n FROM reservations WHERE book_id = $1 AND status = 'waiting'`,
        [book_id]
      );

      return { overdue_days: overdueDays, fine_amount: fineAmount, members_waiting: waiting.rows[0].n };
    });

    res.json({ message: 'Book returned', ...result });
  } catch (err) {
    handleError(err, res);
  }
};
