const pool = require('../config/db');

// An error that carries an HTTP status (for example 409)
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Runs several queries as ONE unit: all succeed, or none are saved
async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Locks a book row so two requests cannot take the last copy at the same time
async function lockBook(client, bookId) {
  const result = await client.query('SELECT id, title FROM books WHERE id = $1 FOR UPDATE', [bookId]);
  if (result.rows.length === 0) throw new HttpError(404, 'Book not found');
  return result.rows[0];
}

function handleError(err, res) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.code === '23505') {
    return res.status(409).json({ message: 'This record already exists' });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error' });
}

module.exports = { HttpError, parseId, withTransaction, lockBook, handleError };
