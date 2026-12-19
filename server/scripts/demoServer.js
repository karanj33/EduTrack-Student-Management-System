/**
 * Demo launcher — starts EduTrack with an in-memory MongoDB so the app can
 * be tried instantly without setting up MongoDB Atlas first.
 *
 * It seeds a teacher, sample branches, students, attendance, a published
 * examination with marks, and a notice, then starts the API on port 5000.
 *
 * For real use, follow the README and connect MongoDB Atlas instead.
 *
 * Usage:  node scripts/demoServer.js
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'demo-secret-change-in-production';
process.env.JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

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
const { normalizeToDay } = require('../utils/validate');

const SAMPLE_BRANCHES = [
  { branchName: 'Computer Science Engineering', branchCode: 'CSE', description: 'Computer Science and Engineering' },
  { branchName: 'Artificial Intelligence and Machine Learning', branchCode: 'AIML', description: 'AI and Machine Learning' },
  { branchName: 'Electronics and Communication Engineering', branchCode: 'ECE', description: 'Electronics and Communication' },
  { branchName: 'Mechanical Engineering', branchCode: 'ME', description: 'Mechanical Engineering' },
];

const DEMO_STUDENTS = [
  { fullName: 'Aarav Sharma', rollNumber: 'CS101', email: 'aarav@student.com', academicYear: 'First Year', section: 'A', branchCode: 'CSE', gender: 'Male' },
  { fullName: 'Diya Patel', rollNumber: 'CS102', email: 'diya@student.com', academicYear: 'First Year', section: 'A', branchCode: 'CSE', gender: 'Female' },
  { fullName: 'Rohan Verma', rollNumber: 'CS103', email: 'rohan@student.com', academicYear: 'First Year', section: 'A', branchCode: 'CSE', gender: 'Male' },
  { fullName: 'Sneha Reddy', rollNumber: 'CS104', email: 'sneha@student.com', academicYear: 'First Year', section: 'A', branchCode: 'CSE', gender: 'Female' },
  { fullName: 'Kiran Kumar', rollNumber: 'CS201', email: 'kiran@student.com', academicYear: 'Second Year', section: 'A', branchCode: 'CSE', gender: 'Male' },
  { fullName: 'Ananya Iyer', rollNumber: 'EC101', email: 'ananya@student.com', academicYear: 'First Year', section: 'A', branchCode: 'ECE', gender: 'Female' },
];

const start = async () => {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  console.log('Demo MongoDB (in-memory) connected.');

  // Teacher
  const teacher = await User.create({
    name: 'Admin Teacher',
    email: 'teacher@edutrack.com',
    passwordHash: await bcrypt.hash('Teacher@123', 12),
    role: 'teacher',
    isActive: true,
  });

  // Branches
  const branches = await Branch.insertMany(SAMPLE_BRANCHES);
  const branchByCode = new Map(branches.map((b) => [b.branchCode, b]));

  // Students (each gets a temporary password: Student@123)
  const students = [];
  for (const demo of DEMO_STUDENTS) {
    const user = await User.create({
      name: demo.fullName,
      email: demo.email,
      passwordHash: await bcrypt.hash('Student@123', 12),
      role: 'student',
      isActive: true,
      mustChangePassword: false,
    });
    const student = await Student.create({
      userId: user._id,
      fullName: demo.fullName,
      rollNumber: demo.rollNumber,
      email: demo.email,
      phone: '9876543210',
      branchId: branchByCode.get(demo.branchCode)._id,
      academicYear: demo.academicYear,
      section: demo.section,
      dateOfBirth: new Date('2005-01-15'),
      gender: demo.gender,
      address: 'Hyderabad',
    });
    students.push(student);
  }

  // Attendance for the last 5 days (CSE First Year A cohort)
  const cohort = students.filter(
    (s) => s.branchId.toString() === branchByCode.get('CSE')._id.toString() && s.academicYear === 'First Year'
  );
  const today = normalizeToDay(new Date());
  for (let dayOffset = 0; dayOffset < 5; dayOffset += 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - dayOffset);
    for (const student of cohort) {
      const absent = (dayOffset + student.rollNumber.length) % 4 === 0;
      await Attendance.create({
        studentId: student._id,
        branchId: student.branchId,
        academicYear: student.academicYear,
        section: student.section,
        attendanceDate: date,
        status: absent ? 'Absent' : 'Present',
        markedBy: teacher._id,
      });
    }
  }

  // Published examination with marks
  const exam = await Examination.create({
    examinationName: 'Unit Test 1',
    examinationType: 'Unit Test 1',
    branchId: branchByCode.get('CSE')._id,
    academicYear: 'First Year',
    section: 'A',
    subjects: [
      { subjectName: 'Mathematics', maximumMarks: 100 },
      { subjectName: 'Python', maximumMarks: 100 },
      { subjectName: 'Database', maximumMarks: 100 },
    ],
    examinationDate: today,
    status: 'Published',
    publishedAt: new Date(),
    createdBy: teacher._id,
  });

  const marksPlan = [92, 85, 78, 88];
  for (let i = 0; i < cohort.length; i += 1) {
    const base = marksPlan[i % marksPlan.length];
    await Result.create([
      { examinationId: exam._id, studentId: cohort[i]._id, subjectName: 'Mathematics', obtainedMarks: base, maximumMarks: 100 },
      { examinationId: exam._id, studentId: cohort[i]._id, subjectName: 'Python', obtainedMarks: Math.max(40, base - 5), maximumMarks: 100 },
      { examinationId: exam._id, studentId: cohort[i]._id, subjectName: 'Database', obtainedMarks: Math.max(40, base - 10), maximumMarks: 100 },
    ]);
  }

  // Published notice for everyone
  await Notice.create({
    title: 'Welcome to EduTrack',
    description: 'Welcome to EduTrack! Please check your attendance and results regularly. Contact your teacher if you face any login issues.',
    priority: 'Important',
    targetType: 'all',
    status: 'Published',
    publishedAt: new Date(),
    createdBy: teacher._id,
  });

  console.log('\nDemo data seeded.');
  console.log('  Teacher login : teacher@edutrack.com / Teacher@123');
  console.log('  Student login : aarav@student.com / Student@123');
  console.log('  (more student accounts: diya@, rohan@, sneha@, kiran@, ananya@student.com — same password)\n');

  const app = require('../server');
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`EduTrack demo API running on http://localhost:${PORT}`);
  });
};

start().catch((error) => {
  console.error('Demo server failed:', error);
  process.exit(1);
});
