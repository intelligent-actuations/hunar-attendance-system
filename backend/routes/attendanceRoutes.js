const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const c = require('../controllers/attendanceController');

router.use(authenticate);

router.post('/', authorize('teacher'), asyncHandler(c.mark));
router.get('/', authorize('teacher'), asyncHandler(c.list));
router.get('/summary', authorize('teacher'), asyncHandler(c.summary));   // must stay above /:studentId
router.get('/:studentId', authorize('teacher', 'student'), asyncHandler(c.forStudent)); // student: own only

module.exports = router;
