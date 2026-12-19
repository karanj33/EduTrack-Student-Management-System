require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Branch = require('../models/Branch');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Result = require('../models/Result');
const Examination = require('../models/Examination');

/**
 * Seeds the initial teacher account from environment variables:
 *   SEED_TEACHER_NAME, SEED_TEACHER_EMAIL, SEED_TEACHER_PASSWORD
 *
 * Safe to run repeatedly: if the teacher already exists, nothing is changed.
 * Also resets the five required branches and 200 sample students safely.
 *
 * Usage:  npm run seed:teacher
 */
const SAMPLE_BRANCHES = [
  { branchName: 'Computer Science and Machine Learning', branchCode: 'CSM', description: 'Computer Science and Machine Learning' },
  { branchName: 'Computer Science Engineering', branchCode: 'CSE', description: 'Computer Science Engineering' },
  { branchName: 'Computer Science and Design', branchCode: 'CSD', description: 'Computer Science and Design' },
  { branchName: 'Mechanical Engineering', branchCode: 'MECH', description: 'Mechanical Engineering' },
  { branchName: 'Civil Engineering', branchCode: 'CIVIL', description: 'Civil Engineering' },
];

const MALE_NAMES = ['Arjun', 'Rahul', 'Rohan', 'Suresh', 'Vikram', 'Nikhil', 'Aditya', 'Kiran', 'Manoj', 'Sai'];
const FEMALE_NAMES = ['Ananya', 'Diya', 'Sravya', 'Pooja', 'Nisha', 'Keerthi', 'Sneha', 'Aisha', 'Priya', 'Lakshmi'];
const ACADEMIC_YEARS = ['First Year', 'Second Year', 'Third Year', 'Fourth Year'];

const ALLOCATIONS = [
  { branchCode: 'CSM', start: 1, end: 40 },
  { branchCode: 'CSE', start: 41, end: 80 },
  { branchCode: 'CSD', start: 81, end: 120 },
  { branchCode: 'MECH', start: 121, end: 160 },
  { branchCode: 'CIVIL', start: 161, end: 200 },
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
      { $set: branch },
      { upsert: true }
    );
    if (result.upsertedCount === 1) seededBranches += 1;
  }

  const requiredCodes = SAMPLE_BRANCHES.map((branch) => branch.branchCode);
  const extraBranches = await Branch.find({ branchCode: { $nin: requiredCodes } }).select('_id');
  const extraBranchIds = extraBranches.map((branch) => branch._id);
  if (extraBranchIds.length > 0) {
    await Attendance.deleteMany({ branchId: { $in: extraBranchIds } });
    await Result.deleteMany({});
    await Examination.deleteMany({ branchId: { $in: extraBranchIds } });
  }
  await Branch.deleteMany({ branchCode: { $nin: requiredCodes } });

  await Attendance.deleteMany({});
  await Result.deleteMany({});
  await Examination.deleteMany({});

  const existingStudents = await Student.find({}).select('userId');
  if (existingStudents.length > 0) {
    await User.deleteMany({ _id: { $in: existingStudents.map((student) => student.userId) } });
  }
  await User.deleteMany({ role: 'student' });
  await Student.deleteMany({});

  const passwordHash = await bcrypt.hash('Student@123', 12);
  let createdStudents = 0;

  for (const allocation of ALLOCATIONS) {
    const branch = await Branch.findOne({ branchCode: allocation.branchCode });
    for (let rollNumber = allocation.start; rollNumber <= allocation.end; rollNumber += 1) {
      const indexInBranch = rollNumber - allocation.start;
      const academicYear = ACADEMIC_YEARS[Math.floor(indexInBranch / 10)];
      const yearIndex = indexInBranch % 10;
      const male = yearIndex < 5;
      const names = male ? MALE_NAMES : FEMALE_NAMES;
      const nameIndex = yearIndex < 5 ? yearIndex : yearIndex - 5;
      const fullName = `${names[nameIndex]} ${allocation.branchCode} ${rollNumber}`;
      const roll = `SIET${String(rollNumber).padStart(3, '0')}`;
      const email = `${roll.toLowerCase()}@siddhartha.ac.in`;

      const user = await User.create({
        name: fullName,
        email,
        passwordHash,
        role: 'student',
        isActive: true,
        mustChangePassword: true,
      });

      await Student.create({
        userId: user._id,
        fullName,
        rollNumber: roll,
        email,
        phone: '9999999999',
        branchId: branch._id,
        academicYear,
        section: 'A',
        dateOfBirth: new Date(`${2006 - ACADEMIC_YEARS.indexOf(academicYear)}-01-15`),
        gender: male ? 'Male' : 'Female',
        address: 'Siddhartha Institute of Engineering and Technology',
        isArchived: false,
      });
      createdStudents += 1;
    }
  }

  const branchCount = await Branch.countDocuments();
  console.log(`Branch setup complete (${branchCount} branches, ${seededBranches} newly added).`);
  console.log(`Student reset complete (${createdStudents} students created).`);

  await mongoose.disconnect();
  console.log('Seeding complete.');
  process.exit(0);
};

seed().catch((error) => {
  console.error(`Seeding failed: ${error.message}`);
  process.exit(1);
});
