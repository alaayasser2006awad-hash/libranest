const express = require('express');
const router = express.Router();

router.post('/', (req, res) => res.send('reserve book'));
router.get('/my', (req, res) => res.send('my reservations'));

module.exports = router;
