const express = require('express');
const {
  listClasses,
  getClass,
  createClass,
  updateClass,
  deleteClass,
} = require('../controllers/classScheduleController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/', protect, authorize('teacher'), listClasses);
router.get('/:id', protect, authorize('teacher'), validateObjectId('id'), getClass);
router.post('/', protect, authorize('teacher'), createClass);
router.put('/:id', protect, authorize('teacher'), validateObjectId('id'), updateClass);
router.delete('/:id', protect, authorize('teacher'), validateObjectId('id'), deleteClass);

module.exports = router;
