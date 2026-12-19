const express = require('express');
const { login, logout, me, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', login);
router.post('/logout', protect, logout);
router.get('/me', protect, me);
router.put('/change-password', protect, changePassword);

module.exports = router;
