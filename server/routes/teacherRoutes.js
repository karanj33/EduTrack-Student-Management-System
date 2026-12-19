const express = require('express');
const { createTeacher, listTeachers } = require('../controllers/teacherController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { requireFields } = require('../middleware/validationMiddleware');

const router = express.Router();

// Teacher accounts can only be created by an authenticated teacher.
// There is intentionally no public registration endpoint.
router.post('/', protect, authorize('teacher'), requireFields('name', 'email', 'password'), createTeacher);
router.get('/', protect, authorize('teacher'), listTeachers);

module.exports = router;
