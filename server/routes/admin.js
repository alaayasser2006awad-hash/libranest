const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/users', verifyToken, requireRole('admin'), (req, res) => res.send('list users'));
router.put('/users/:id/role', verifyToken, requireRole('admin'), (req, res) => res.send('change role'));
router.get('/reports', verifyToken, requireRole('librarian', 'admin'), (req, res) => res.send('reports'));

module.exports = router;
