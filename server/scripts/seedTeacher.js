require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Branch = require('../models/Branch');

/**
 * Seeds the initial teacher account from environment variables:
 *   SEED_TEACHER_NAME, SEED_TEACHER_EMAIL, SEED_TEACHER_PASSWORD
 *
 * Safe to run repeatedly: if the teacher already exists, nothing is changed.
 * Also seeds the six sample academic branches when the Branches collection
 * is empty, so the application is usable immediately after setup.
 *
 * Usage:  npm run seed:teacher
 */
const SAMPLE_BRANCHES = [
  { branchName: 'Computer Science Engineering', branchCode: 'CSE', description: 'Computer Science and Engineering' },
  { branchName: 'Artificial Intelligence and Machine Learning', branchCode: 'AIML', description: 'Artificial Intelligence and Machine Learning' },
  { branchName: 'Electronics and Communication Engineering', branchCode: 'ECE', description: 'Electronics and Communication Engineering' },
  { branchName: 'Electrical and Electronics Engineering', branchCode: 'EEE', description: 'Electrical and Electronics Engineering' },
  { branchName: 'Mechanical Engineering', branchCode: 'ME', description: 'Mechanical Engineering' },
  { branchName: 'Civil Engineering', branchCode: 'CE', description: 'Civil Engineering' },
  { branchName: 'Computer Science and Business Systems', branchCode: 'CSM', description: 'Computer Science and Business Systems' },
  { branchName: 'Computer Science and Design', branchCode: 'CSD', description: 'Computer Science and Design' },
];

const seed = async () => {
  await connectDB();

  const { SEED_TEACHER_NAME, SEED_TEACHER_EMAIL, SEED_TEACHER_PASSWORD } = process.env;

  if (!SEED_TEACHER_NAME || !SEED_TEACHER_EMAIL || !SEED_TEACHER_PASSWORD) {
    console.error('Missing SEED_TEACHER_NAME / SEED_TEACHER_EMAIL / SEED_TEACHER_PASSWORD in .env');
    await mongoose.disconnect();
    process.exit(1);
  }

  const email = String(SEED_TEACHER_EMAIL).toLowerCase().trim();
  const existing = await User.findOne({ email });

  if (existing) {
    console.log(`Teacher account already exists for ${email} — skipping creation.`);
  } else {
    const passwordHash = await bcrypt.hash(SEED_TEACHER_PASSWORD, 12);
    await User.create({
      name: String(SEED_TEACHER_NAME).trim(),
      email,
      passwordHash,
      role: 'teacher',
      isActive: true,
      mustChangePassword: false,
    });
    console.log(`Teacher account created: ${email}`);
  }

  let seededBranches = 0;
  for (const branch of SAMPLE_BRANCHES) {
    const result = await Branch.updateOne(
      { branchCode: branch.branchCode },
      { $setOnInsert: branch },
      { upsert: true }
    );
    if (result.upsertedCount === 1) seededBranches += 1;
  }
  const branchCount = await Branch.countDocuments();
  console.log(`Branch setup complete (${branchCount} total, ${seededBranches} newly added).`);

  await mongoose.disconnect();
  console.log('Seeding complete.');
  process.exit(0);
};

seed().catch((error) => {
  console.error(`Seeding failed: ${error.message}`);
  process.exit(1);
});
