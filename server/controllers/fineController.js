const pool = require('../config/db');
const { parseId, handleError } = require('../services/helpers');
const { logAction } = require('../services/auditService');

// ---------- GET /api/fines/my  (any logged-in user) ----------
exports.myFines = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT f.id, f.amount::float AS amount, f.is_paid, f.paid_at,
              b.title, to_char(l.due_date, 'YYYY-MM-DD') AS due_date, l.returned_at,
              (l.returned_at::date - l.due_date) AS overdue_days
       FROM fines f
       JOIN loans l ON l.id = f.loan_id
       JOIN book_copies bc ON bc.id = l.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE l.user_id = $1
       ORDER BY f.is_paid, f.id DESC`,
      [req.user.id]
    );

    const totalUnpaid = result.rows
      .filter((f) => !f.is_paid)
      .reduce((sum, f) => sum + f.amount, 0);

    res.json({ total_unpaid: Math.round(totalUnpaid * 100) / 100, fines: result.rows });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- GET /api/fines  (librarian / admin) ----------
// Optional: ?paid=true or ?paid=false
exports.listFines = async (req, res) => {
  try {
    const { paid } = req.query;
    let filter = '';
    if (paid === 'true') filter = 'WHERE f.is_paid = TRUE';
    else if (paid === 'false') filter = 'WHERE f.is_paid = FALSE';
    else if (paid !== undefined) {
      return res.status(400).json({ message: 'paid must be true or false' });
    }

    const result = await pool.query(
      `SELECT f.id, f.amount::float AS amount, f.is_paid, f.paid_at,
              u.id AS user_id, u.full_name, u.email, b.title,
              (l.returned_at::date - l.due_date) AS overdue_days
       FROM fines f
       JOIN loans l ON l.id = f.loan_id
       JOIN users u ON u.id = l.user_id
       JOIN book_copies bc ON bc.id = l.copy_id
       JOIN books b ON b.id = bc.book_id
       ${filter}
       ORDER BY f.is_paid, f.id DESC
       LIMIT 200`
    );
    res.json(result.rows);
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- PUT /api/fines/:id/pay  (librarian / admin) ----------
exports.payFine = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid fine id' });

    const result = await pool.query(
      `UPDATE fines SET is_paid = TRUE, paid_at = NOW()
       WHERE id = $1 AND is_paid = FALSE
       RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      const exists = await pool.query('SELECT 1 FROM fines WHERE id = $1', [id]);
      if (exists.rows.length === 0) return res.status(404).json({ message: 'Fine not found' });
      return res.status(409).json({ message: 'This fine is already paid' });
    }

    await logAction(req.user.id, 'MARK_FINE_PAID', 'fine', id);
    res.json({ message: 'Fine marked as paid' });
  } catch (err) {
    handleError(err, res);
  }
};
