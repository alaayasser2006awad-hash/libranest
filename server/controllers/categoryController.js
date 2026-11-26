const pool = require('../config/db');

// GET /api/categories (public)
exports.listCategories = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.name, COUNT(b.id)::int AS book_count
       FROM categories c
       LEFT JOIN books b ON b.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
