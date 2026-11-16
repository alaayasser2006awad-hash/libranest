const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.send('list categories'));

module.exports = router;
