const express = require('express');
const router = express.Router();

router.post('/', (req, res) => res.send('borrow book'));
router.get('/my', (req, res) => res.send('my loans'));
router.put('/:id/return', (req, res) => res.send('return book'));
router.post('/:id/renew', (req, res) => res.send('renew loan'));

module.exports = router;
