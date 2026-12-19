require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seed = async () => {
  await connectDB();

  try {
    const { SEED_TEACHER_NAME, SEED_TEACHER_EMAIL, SEED_TEACHER_PASSWORD } = process.env;
    if (!SEED_TEACHER_NAME || !SEED_TEACHER_EMAIL || !SEED_TEACHER_PASSWORD) {
      throw new Error('Missing SEED_TEACHER_NAME / SEED_TEACHER_EMAIL / SEED_TEACHER_PASSWORD in .env');
    }

    const email = String(SEED_TEACHER_EMAIL).toLowerCase().trim();
    const existing = await User.findOne({ email });

    if (existing) {
      if (existing.role !== 'teacher') {
        throw new Error('Configured teacher email belongs to a non-teacher account; no records were changed.');
      }
      console.log('Teacher account already exists; no changes made.');
      return;
    }

    await User.create({
      name: String(SEED_TEACHER_NAME).trim(),
      email,
      passwordHash: await bcrypt.hash(SEED_TEACHER_PASSWORD, 12),
      role: 'teacher',
      isActive: true,
      mustChangePassword: false,
    });
    console.log('Teacher account created.');
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  seed().catch((error) => {
    console.error(`Teacher seed failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { seed };
