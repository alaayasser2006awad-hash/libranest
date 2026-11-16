const express = require('express');
const router = express.Router();

router.post('/register', (req, res) => res.send('register'));
router.post('/login', (req, res) => res.send('login'));
router.post('/logout', (req, res) => res.send('logout'));
router.get('/me', (req, res) => res.send('my profile'));

module.exports = router;
