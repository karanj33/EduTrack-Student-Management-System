const express = require('express');
const { profile, attendance, results, notices } = require('../controllers/studentSelfController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

// Student self-service endpoints. The student is always resolved from the
// authenticated token — no student id is ever accepted from the client.
router.get('/profile', protect, authorize('student'), profile);
router.get('/attendance', protect, authorize('student'), attendance);
router.get('/results', protect, authorize('student'), results);
router.get('/notices', protect, authorize('student'), notices);

module.exports = router;
