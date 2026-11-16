const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.send('list books'));
router.get('/:id', (req, res) => res.send('one book'));
router.post('/', (req, res) => res.send('add book'));
router.put('/:id', (req, res) => res.send('update book'));
router.delete('/:id', (req, res) => res.send('delete book'));
router.post('/:id/reviews', (req, res) => res.send('add review'));

module.exports = router;
