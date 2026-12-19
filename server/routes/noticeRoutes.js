const express = require('express');
const {
  listNotices,
  getNotice,
  createNotice,
  updateNotice,
  deleteNotice,
  publishNotice,
} = require('../controllers/noticeController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/', protect, authorize('teacher'), listNotices);
router.get('/:id', protect, authorize('teacher'), validateObjectId('id'), getNotice);
router.post('/', protect, authorize('teacher'), createNotice);
router.put('/:id', protect, authorize('teacher'), validateObjectId('id'), updateNotice);
router.delete('/:id', protect, authorize('teacher'), validateObjectId('id'), deleteNotice);
router.patch('/:id/publish', protect, authorize('teacher'), validateObjectId('id'), publishNotice);

module.exports = router;
