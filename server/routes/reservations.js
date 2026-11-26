const express = require('express');
const router = express.Router();
const reservations = require('../controllers/reservationController');
const { verifyToken } = require('../middleware/auth');

router.post('/', verifyToken, reservations.createReservation);
router.get('/my', verifyToken, reservations.myReservations);
router.delete('/:id', verifyToken, reservations.cancelReservation);

module.exports = router;