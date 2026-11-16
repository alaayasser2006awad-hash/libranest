const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.send('my wishlist'));
router.post('/', (req, res) => res.send('add to wishlist'));
router.delete('/:bookId', (req, res) => res.send('remove from wishlist'));

module.exports = router;
