const express = require('express');
const {
  listExaminations,
  getExamination,
  createExamination,
  updateExamination,
  deleteExamination,
  publishExamination,
} = require('../controllers/examinationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/', protect, authorize('teacher'), listExaminations);
router.get('/:id', protect, authorize('teacher'), validateObjectId('id'), getExamination);
router.post('/', protect, authorize('teacher'), createExamination);
router.put('/:id', protect, authorize('teacher'), validateObjectId('id'), updateExamination);
router.delete('/:id', protect, authorize('teacher'), validateObjectId('id'), deleteExamination);
router.patch('/:id/publish', protect, authorize('teacher'), validateObjectId('id'), publishExamination);

module.exports = router;
