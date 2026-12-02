const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const c = require('../controllers/authController');

router.post('/register', asyncHandler(c.register));
router.post('/login', asyncHandler(c.login));
router.post('/logout', authenticate, asyncHandler(c.logout));
router.get('/me', authenticate, asyncHandler(c.me));

module.exports = router;
