const express = require('express');
const router = express.Router();
const books = require('../controllers/bookController');
const { verifyToken, requireRole } = require('../middleware/auth');

// Public
router.get('/', books.listBooks);
router.get('/:id', books.getBook);

// Librarian or admin only
router.post('/', verifyToken, requireRole('librarian', 'admin'), books.createBook);
router.put('/:id', verifyToken, requireRole('librarian', 'admin'), books.updateBook);
router.delete('/:id', verifyToken, requireRole('librarian', 'admin'), books.deleteBook);

// Any logged-in user (real logic comes in Phase 5)
router.post('/:id/reviews', verifyToken, (req, res) => res.send('add review'));

module.exports = router;
