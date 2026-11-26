const express = require('express');
const router = express.Router();
const loans = require('../controllers/loanController');
const { verifyToken, requireRole } = require('../middleware/auth');

// Staff: see all loans (filter with ?status=active|overdue|history)
router.get('/', verifyToken, requireRole('librarian', 'admin'), loans.listLoans);

// Members
router.get('/my', verifyToken, loans.myLoans);
router.post('/', verifyToken, loans.borrowBook);
router.post('/:id/renew', verifyToken, loans.renewLoan);

// Staff: process a return and calculate the fine
router.put('/:id/return', verifyToken, requireRole('librarian', 'admin'), loans.returnLoan);

module.exports = router;
