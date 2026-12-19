const bcrypt = require('bcryptjs');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('./authController');
const { isValidEmail } = require('../utils/validate');

// POST /api/teachers  (teacher-only; there is no public registration)
const createTeacher = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email and password are required' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(400).json({ success: false, message: 'A user with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const teacher = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'teacher',
    isActive: true,
    mustChangePassword: false,
  });

  res.status(201).json({ success: true, teacher: sanitizeUser(teacher) });
});

// GET /api/teachers  (teacher-only)
const listTeachers = asyncHandler(async (req, res) => {
  const teachers = await User.find({ role: 'teacher' })
    .select('-passwordHash')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: teachers.length, teachers });
});

module.exports = { createTeacher, listTeachers };
