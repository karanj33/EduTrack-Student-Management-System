const express = require('express');
const { listBranches, getBranch, createBranch, updateBranch, deleteBranch } = require('../controllers/branchController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateObjectId, requireFields } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/', protect, authorize('teacher'), listBranches);
router.get('/:id', protect, authorize('teacher'), validateObjectId('id'), getBranch);
router.post('/', protect, authorize('teacher'), requireFields('branchName', 'branchCode'), createBranch);
router.put('/:id', protect, authorize('teacher'), validateObjectId('id'), updateBranch);
router.delete('/:id', protect, authorize('teacher'), validateObjectId('id'), deleteBranch);

module.exports = router;
