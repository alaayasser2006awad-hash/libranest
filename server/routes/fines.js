const express = require('express');
const router = express.Router();

router.get('/my', (req, res) => res.send('my fines'));
router.put('/:id/pay', (req, res) => res.send('mark fine paid'));

module.exports = router;
