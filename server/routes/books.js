const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

// Public
router.get('/', (req, res) => res.send('list books'));
router.get('/:id', (req, res) => res.send('one book'));

// Librarian or admin only
router.post('/', verifyToken, requireRole('librarian', 'admin'), (req, res) => res.send('add book'));
router.put('/:id', verifyToken, requireRole('librarian', 'admin'), (req, res) => res.send('update book'));
router.delete('/:id', verifyToken, requireRole('librarian', 'admin'), (req, res) => res.send('delete book'));

// Any logged-in user
router.post('/:id/reviews', verifyToken, (req, res) => res.send('add review'));

module.exports = router;