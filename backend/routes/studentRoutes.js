const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const c = require('../controllers/studentController');

router.use(authenticate);

router.get('/', authorize('teacher'), asyncHandler(c.list));
router.post('/', authorize('teacher'), asyncHandler(c.create));
router.get('/:id', authorize('teacher', 'student'), asyncHandler(c.getOne)); // student: own record only (checked in controller)
router.put('/:id', authorize('teacher'), asyncHandler(c.update));
router.delete('/:id', authorize('teacher'), asyncHandler(c.remove));

module.exports = router;
