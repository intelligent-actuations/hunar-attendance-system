const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const c = require('../controllers/leaveController');

router.use(authenticate);

router.post('/', authorize('student'), asyncHandler(c.apply));
router.get('/', authorize('teacher'), asyncHandler(c.list));
router.get('/my', authorize('student'), asyncHandler(c.mine));
router.put('/:id/status', authorize('teacher'), asyncHandler(c.decide));

module.exports = router;
