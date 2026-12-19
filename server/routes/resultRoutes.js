const express = require('express');
const { listResults, getResult, performanceReport, bulkSaveResults, updateResult } = require('../controllers/resultController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/performance-report', protect, authorize('teacher'), performanceReport);
router.get('/', protect, authorize('teacher'), listResults);
router.get('/:id', protect, authorize('teacher'), validateObjectId('id'), getResult);
router.post('/bulk', protect, authorize('teacher'), bulkSaveResults);
router.put('/:id', protect, authorize('teacher'), validateObjectId('id'), updateResult);

module.exports = router;
