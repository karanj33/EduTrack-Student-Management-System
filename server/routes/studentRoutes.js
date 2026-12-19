const express = require('express');
const {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  archiveStudent,
  academicSummary,
} = require('../controllers/studentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/', protect, authorize('teacher'), listStudents);
router.get('/:id', protect, authorize('teacher'), validateObjectId('id'), getStudent);
router.post('/', protect, authorize('teacher'), createStudent);
router.put('/:id', protect, authorize('teacher'), validateObjectId('id'), updateStudent);
router.delete('/:id', protect, authorize('teacher'), validateObjectId('id'), archiveStudent);
router.get('/:id/academic-summary', protect, authorize('teacher'), validateObjectId('id'), academicSummary);

module.exports = router;
