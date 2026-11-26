const express = require('express');
const router = express.Router();
const fines = require('../controllers/fineController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/my', verifyToken, fines.myFines);
router.get('/', verifyToken, requireRole('librarian', 'admin'), fines.listFines);
router.put('/:id/pay', verifyToken, requireRole('librarian', 'admin'), fines.payFine);

module.exports = router;
