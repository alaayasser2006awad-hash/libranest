const pool = require('../config/db');
const { parseId, handleError } = require('../services/helpers');
const { logAction } = require('../services/auditService');

const ROLES = ['member', 'librarian', 'admin'];

// ---------- GET /api/admin/users  (admin) ----------
// Optional: ?q=text (name or email), ?role=member|librarian|admin, ?page=1, ?limit=20
exports.listUsers = async (req, res) => {
  try {
    const { q, role } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

    const conditions = [];
    const params = [];

    if (typeof q === 'string' && q.trim()) {
      params.push(`%${q.trim()}%`);
      conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
    }

    if (role !== undefined) {
      if (!ROLES.includes(role)) {
        return res.status(400).json({ message: 'role must be member, librarian or admin' });
      }
      params.push(role);
      conditions.push(`r.name = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const count = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM users u JOIN roles r ON r.id = u.role_id ${where}`,
      params
    );
    const total = count.rows[0].total;

    // Note: password_hash is never selected
    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.created_at, r.name AS role,
              (SELECT COUNT(*)::int FROM loans l
               WHERE l.user_id = u.id AND l.returned_at IS NULL) AS active_loans
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ${where}
       ORDER BY u.id
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit]
    );

    res.json({ page, limit, total, total_pages: Math.ceil(total / limit), users: result.rows });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- PUT /api/admin/users/:id/role  (admin) ----------
// Body: { "role": "librarian" }
exports.changeRole = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid user id' });

    const role = (req.body || {}).role;
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: 'role must be member, librarian or admin' });
    }

    // Protects the system: an admin cannot remove their own admin rights
    if (id === req.user.id) {
      return res.status(409).json({ message: 'You cannot change your own role' });
    }

    const roleRow = await pool.query('SELECT id FROM roles WHERE name = $1', [role]);
    const updated = await pool.query(
      'UPDATE users SET role_id = $1 WHERE id = $2 RETURNING id',
      [roleRow.rows[0].id, id]
    );
    if (updated.rowCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    await logAction(req.user.id, `CHANGE_ROLE_TO_${role.toUpperCase()}`, 'user', id);
    res.json({ message: `Role changed to ${role}. The user must log in again to get the new permissions` });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- GET /api/admin/reports  (librarian / admin) ----------
exports.getReports = async (req, res) => {
  try {
    const summary = await pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM books) AS total_books,
         (SELECT COUNT(*)::int FROM book_copies) AS total_copies,
         (SELECT COUNT(*)::int FROM book_copies WHERE status = 'available') AS available_copies,
         (SELECT COUNT(*)::int FROM users u JOIN roles r ON r.id = u.role_id
            WHERE r.name = 'member') AS registered_members,
         (SELECT COUNT(*)::int FROM loans WHERE returned_at IS NULL) AS active_loans,
         (SELECT COUNT(*)::int FROM loans
            WHERE returned_at IS NULL AND due_date < CURRENT_DATE) AS overdue_loans,
         (SELECT COUNT(*)::int FROM reservations WHERE status = 'waiting') AS waiting_reservations,
         (SELECT COALESCE(SUM(amount), 0)::float FROM fines WHERE is_paid = FALSE) AS unpaid_fines_total`
    );

    const mostBorrowed = await pool.query(
      `SELECT b.id, b.title, COUNT(l.id)::int AS times_borrowed
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id
       JOIN loans l ON l.copy_id = bc.id
       GROUP BY b.id
       ORDER BY times_borrowed DESC, b.title
       LIMIT 5`
    );

    const overdue = await pool.query(
      `SELECT l.id AS loan_id, u.full_name, u.email, b.title,
              to_char(l.due_date, 'YYYY-MM-DD') AS due_date,
              (CURRENT_DATE - l.due_date) AS days_overdue
       FROM loans l
       JOIN users u ON u.id = l.user_id
       JOIN book_copies bc ON bc.id = l.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE l.returned_at IS NULL AND l.due_date < CURRENT_DATE
       ORDER BY days_overdue DESC
       LIMIT 10`
    );

    res.json({
      summary: summary.rows[0],
      most_borrowed_books: mostBorrowed.rows,
      overdue_loans: overdue.rows,
    });
  } catch (err) {
    handleError(err, res);
  }
};

// ---------- GET /api/admin/audit-logs  (admin) ----------
// Optional: ?limit=50 (max 200)
exports.getAuditLogs = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);

    const result = await pool.query(
      `SELECT a.id, a.action, a.entity, a.entity_id, a.created_at,
              u.full_name AS user_name, u.email AS user_email
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.id DESC
       LIMIT $1`,
      [limit]
    );
    res.json(result.rows);
  } catch (err) {
    handleError(err, res);
  }
};
