const express = require('express');
const {
  getAttendanceStudents,
  getAttendance,
  getHistory,
  getAttendanceReport,
  bulkSave,
  updateAttendance,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

// NOTE: specific paths are registered before parameterized ones.
router.get('/students', protect, authorize('teacher'), getAttendanceStudents);
router.get('/history', protect, authorize('teacher'), getHistory);
router.get('/report', protect, authorize('teacher'), getAttendanceReport);
router.get('/', protect, authorize('teacher'), getAttendance);
router.post('/bulk', protect, authorize('teacher'), bulkSave);
router.put('/:id', protect, authorize('teacher'), validateObjectId('id'), updateAttendance);

module.exports = router;
