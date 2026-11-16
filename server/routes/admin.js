const express = require('express');
const router = express.Router();

router.get('/users', (req, res) => res.send('list users'));
router.put('/users/:id/role', (req, res) => res.send('change role'));
router.get('/reports', (req, res) => res.send('reports'));

module.exports = router;
