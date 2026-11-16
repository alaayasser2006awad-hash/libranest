const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    // 1. Validate input (server-side)
    if (typeof full_name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'full_name, email and password are required' });
    }
    const name = full_name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ message: 'Name must be between 2 and 100 characters' });
    }
    if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 150) {
      return res.status(400).json({ message: 'Please enter a valid email' });
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and include a letter and a number',
      });
    }

    // 2. Hash the password (never store the real one)
    const hash = await bcrypt.hash(password, 10);

    // 3. Insert. The role is ALWAYS member here, the user cannot choose it.
    const result = await pool.query(
      `INSERT INTO users (role_id, full_name, email, password_hash)
       VALUES ((SELECT id FROM roles WHERE name = 'member'), $1, $2, $3)
       RETURNING id, full_name, email`,
      [name, cleanEmail, hash]
    );

    res.status(201).json({ message: 'Account created', user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'This email is already registered' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.password_hash, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1`,
      [email.trim().toLowerCase()]
    );

    const user = result.rows[0];
    const passwordOk = user && (await bcrypt.compare(password, user.password_hash));

    // Same message for "no such email" and "wrong password" on purpose
    if (!passwordOk) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = makeToken(user);
    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/logout
// JWT tokens are stateless, so the real logout happens on the client
// (React deletes the token). The server just confirms.
exports.logout = (req, res) => {
  res.json({ message: 'Logged out. The client must delete the token.' });
};

// GET /api/auth/me
exports.me = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.created_at, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
