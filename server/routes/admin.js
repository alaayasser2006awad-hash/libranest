const express = require('express');
const router = express.Router();
const admin = require('../controllers/adminController');
const { verifyToken, requireRole } = require('../middleware/auth');

// Admin only
router.get('/users', verifyToken, requireRole('admin'), admin.listUsers);
router.put('/users/:id/role', verifyToken, requireRole('admin'), admin.changeRole);
router.get('/audit-logs', verifyToken, requireRole('admin'), admin.getAuditLogs);

// Librarian or admin
router.get('/reports', verifyToken, requireRole('librarian', 'admin'), admin.getReports);

module.exports = router;
