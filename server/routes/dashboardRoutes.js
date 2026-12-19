const express = require('express');
const { teacherDashboard, studentDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/teacher', protect, authorize('teacher'), teacherDashboard);
router.get('/student', protect, authorize('student'), studentDashboard);

module.exports = router;
