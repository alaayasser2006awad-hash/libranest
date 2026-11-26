const express = require('express');
const router = express.Router();
const wishlist = require('../controllers/wishlistController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, wishlist.getWishlist);
router.post('/', verifyToken, wishlist.addToWishlist);
router.delete('/:bookId', verifyToken, wishlist.removeFromWishlist);

module.exports = router;
