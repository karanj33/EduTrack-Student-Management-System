const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../models/User');
const Branch = require('../models/Branch');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Examination = require('../models/Examination');
const Result = require('../models/Result');
const Notice = require('../models/Notice');

const runSeeder = (uri, email) => spawnSync(
  process.execPath,
  [path.join(__dirname, '..', 'scripts', 'seedTeacher.js')],
  {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    timeout: 120000,
    env: {
      ...process.env,
      MONGODB_URI: uri,
      SEED_TEACHER_NAME: 'Seed Safety Teacher',
      SEED_TEACHER_EMAIL: email,
      SEED_TEACHER_PASSWORD: 'Temporary-Test-Only',
    },
  }
);

const run = async () => {
  const mongod = await MongoMemoryServer.create();

  try {
    await mongoose.connect(mongod.getUri());

    const teacher = await User.create({
      name: 'Existing Teacher',
      email: 'existing-teacher@example.test',
      passwordHash: await bcrypt.hash('not-used', 4),
      role: 'teacher',
      isActive: true,
    });
    const studentUser = await User.create({
      name: 'Existing Student',
      email: 'existing-student@example.test',
      passwordHash: await bcrypt.hash('not-used', 4),
      role: 'student',
      isActive: true,
    });
    const branch = await Branch.create({ branchName: 'Test Branch', branchCode: 'TEST' });
    const student = await Student.create({
      userId: studentUser._id,
      fullName: 'Existing Student',
      rollNumber: 'TEST001',
      email: 'existing-student@example.test',
      phone: '1234567890',
      branchId: branch._id,
      academicYear: 'First Year',
      section: 'A',
      dateOfBirth: new Date('2006-01-15'),
      gender: 'Other',
    });
    const examination = await Examination.create({
      examinationName: 'Existing Exam',
      examinationType: 'Unit Test 1',
      branchId: branch._id,
      academicYear: 'First Year',
      section: 'A',
      subjects: [{ subjectName: 'Math', maximumMarks: 100 }],
      examinationDate: new Date('2026-01-15'),
      createdBy: teacher._id,
    });
    const attendance = await Attendance.create({
      studentId: student._id,
      branchId: branch._id,
      academicYear: 'First Year',
      section: 'A',
      attendanceDate: new Date('2026-01-15'),
      status: 'Present',
      markedBy: teacher._id,
    });
    const result = await Result.create({
      examinationId: examination._id,
      studentId: student._id,
      subjectName: 'Math',
      obtainedMarks: 80,
      maximumMarks: 100,
    });
    const notice = await Notice.create({
      title: 'Existing Notice',
      description: 'Existing data must remain.',
      createdBy: teacher._id,
    });

    await mongoose.disconnect();

    const existingTeacherRun = runSeeder(mongod.getUri(), 'existing-teacher@example.test');
    assert.equal(existingTeacherRun.status, 0, 'Seeder should safely skip an existing teacher.');

    const createTeacherRun = runSeeder(mongod.getUri(), 'new-teacher@example.test');
    assert.equal(createTeacherRun.status, 0, 'Seeder should create a missing teacher.');

    await mongoose.connect(mongod.getUri());
    assert.ok(await User.findById(teacher._id), 'Existing teacher must remain.');
    assert.ok(await User.findOne({ email: 'new-teacher@example.test', role: 'teacher' }), 'Missing teacher should be created.');
    assert.ok(await User.findById(studentUser._id), 'Existing student login must remain.');
    assert.ok(await Branch.findById(branch._id), 'Existing branch must remain.');
    assert.ok(await Student.findById(student._id), 'Existing student profile must remain.');
    assert.ok(await Attendance.findById(attendance._id), 'Existing attendance must remain.');
    assert.ok(await Examination.findById(examination._id), 'Existing examination must remain.');
    assert.ok(await Result.findById(result._id), 'Existing result must remain.');
    assert.ok(await Notice.findById(notice._id), 'Existing notice must remain.');

    console.log('PASS: teacher seeding preserves existing users and academic records.');
  } finally {
    await mongoose.disconnect();
    await mongod.stop();
  }
};

run().catch((error) => {
  console.error('Seed safety test failed:', error);
  process.exitCode = 1;
});
