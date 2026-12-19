/**
 * EduTrack API integration tests.
 *
 * Runs the workflow suite against the Express app and an isolated
 * mongodb-memory-server instance.
 * Every test performs actual HTTP calls and asserts on status codes and data.
 *
 * Usage:  npm test
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-edutrack';
process.env.JWT_EXPIRE = '1h';
process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../server');
const User = require('../models/User');
const Branch = require('../models/Branch');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');

const results = [];
let teacherToken;
let studentToken;
let studentTempPassword;
let branchId;
let studentId;
let secondStudentId;
let examinationId;
let draftExaminationId;
let noticeId;

const record = (id, name, expected, actual, pass) => {
  results.push({ id, name, expected, actual, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  TEST ${id}: ${name}`);
  if (!pass) {
    console.log(`      expected: ${expected}`);
    console.log(`      actual:   ${actual}`);
  }
};

const run = async () => {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('Connected to in-memory MongoDB for testing.\n');

  // Seed the teacher account directly (same as scripts/seedTeacher.js).
  const teacher = await User.create({
    name: 'Test Teacher',
    email: 'teacher@test.com',
    passwordHash: await bcrypt.hash('Teacher@123', 12),
    role: 'teacher',
    isActive: true,
  });

  // ---------- TEST 1: Teacher login with valid credentials ----------
  let res = await request(app).post('/api/auth/login').send({ email: 'teacher@test.com', password: 'Teacher@123' });
  teacherToken = res.body.token;
  record(1, 'Teacher can log in with valid credentials', '200 + token + role=teacher',
    `${res.status} + token=${Boolean(teacherToken)} + role=${res.body.user && res.body.user.role}`,
    res.status === 200 && Boolean(teacherToken) && res.body.user.role === 'teacher');

  // ---------- TEST 2: Invalid credentials rejected ----------
  res = await request(app).post('/api/auth/login').send({ email: 'teacher@test.com', password: 'wrong-password' });
  record(2, 'Invalid login credentials are rejected', '401', `${res.status}`, res.status === 401);

  // ---------- TEST 3: Create a branch ----------
  res = await request(app).post('/api/branches').set('Authorization', `Bearer ${teacherToken}`)
    .send({ branchName: 'Computer Science Engineering', branchCode: 'CSE', description: 'CS branch' });
  branchId = res.body.branch && res.body.branch._id;
  record(3, 'Teacher can create a branch', '201 + branch stored', `${res.status} + id=${branchId}`,
    res.status === 201 && Boolean(branchId));

  // ---------- TEST 4: Edit a branch ----------
  res = await request(app).put(`/api/branches/${branchId}`).set('Authorization', `Bearer ${teacherToken}`)
    .send({ description: 'Updated description' });
  record(4, 'Teacher can edit a branch', '200 + description updated', `${res.status} + "${res.body.branch && res.body.branch.description}"`,
    res.status === 200 && res.body.branch.description === 'Updated description');

  // ---------- TEST 5: Cannot delete branch with active students ----------
  // Setup: create a student in this branch first.
  res = await request(app).post('/api/students').set('Authorization', `Bearer ${teacherToken}`).send({
    fullName: 'Aarav Sharma', rollNumber: 'CS101', email: 'aarav@test.com', phone: '9876543210',
    branchId, academicYear: 'First Year', section: 'A', dateOfBirth: '2005-01-15', gender: 'Male',
    address: 'Hyderabad',
  });
  studentId = res.body.student && res.body.student._id;
  studentTempPassword = res.body.credentials && res.body.credentials.temporaryPassword;

  res = await request(app).delete(`/api/branches/${branchId}`).set('Authorization', `Bearer ${teacherToken}`);
  record(5, 'Teacher cannot delete a branch with assigned active students', '400 + clear error',
    `${res.status} + "${res.body.message}"`, res.status === 400 && /Cannot delete branch/.test(res.body.message));

  // ---------- TEST 6: Create a student (with login account + temp password) ----------
  res = await request(app).post('/api/students').set('Authorization', `Bearer ${teacherToken}`).send({
    fullName: 'Diya Patel', rollNumber: 'CS102', email: 'diya@test.com', phone: '9876543211',
    branchId, academicYear: 'First Year', section: 'A', dateOfBirth: '2005-03-20', gender: 'Female',
    address: 'Hyderabad',
  });
  secondStudentId = res.body.student && res.body.student._id;
  record(6, 'Teacher can create a student with a linked login account', '201 + temporary password returned once',
    `${res.status} + tempPassword=${Boolean(res.body.credentials && res.body.credentials.temporaryPassword)}`,
    res.status === 201 && Boolean(res.body.credentials && res.body.credentials.temporaryPassword));

  // ---------- TEST 7: Duplicate roll number rejected ----------
  res = await request(app).post('/api/students').set('Authorization', `Bearer ${teacherToken}`).send({
    fullName: 'Duplicate Roll', rollNumber: 'CS101', email: 'unique@test.com', phone: '9876543212',
    branchId, academicYear: 'First Year', section: 'A', dateOfBirth: '2005-01-01', gender: 'Male',
  });
  record(7, 'Duplicate roll numbers are rejected', '400', `${res.status} + "${res.body.message}"`,
    res.status === 400 && /Roll number/.test(res.body.message));

  // ---------- TEST 8: Duplicate student email rejected ----------
  res = await request(app).post('/api/students').set('Authorization', `Bearer ${teacherToken}`).send({
    fullName: 'Duplicate Email', rollNumber: 'CS999', email: 'aarav@test.com', phone: '9876543213',
    branchId, academicYear: 'First Year', section: 'A', dateOfBirth: '2005-01-01', gender: 'Male',
  });
  record(8, 'Duplicate student emails are rejected', '400', `${res.status} + "${res.body.message}"`,
    res.status === 400 && /email/.test(res.body.message));

  // ---------- TEST 9: Edit a student ----------
  res = await request(app).put(`/api/students/${studentId}`).set('Authorization', `Bearer ${teacherToken}`)
    .send({ phone: '9000000000' });
  record(9, 'Teacher can edit a student', '200 + phone updated', `${res.status} + phone=${res.body.student && res.body.student.phone}`,
    res.status === 200 && res.body.student.phone === '9000000000');

  // ---------- TEST 10: Archive a student (soft delete) ----------
  // Create a third student purely for archiving.
  res = await request(app).post('/api/students').set('Authorization', `Bearer ${teacherToken}`).send({
    fullName: 'To Archive', rollNumber: 'CS103', email: 'archive@test.com', phone: '9876543214',
    branchId, academicYear: 'First Year', section: 'A', dateOfBirth: '2005-06-01', gender: 'Female',
  });
  const archivedId = res.body.student._id;
  const archivedTemp = res.body.credentials.temporaryPassword;

  res = await request(app).delete(`/api/students/${archivedId}`).set('Authorization', `Bearer ${teacherToken}`);
  const archiveOk = res.status === 200;

  const listRes = await request(app).get('/api/students?status=active&limit=100').set('Authorization', `Bearer ${teacherToken}`);
  const inActiveList = listRes.body.students.some((s) => s._id === archivedId);

  const archivedLogin = await request(app).post('/api/auth/login').send({ email: 'archive@test.com', password: archivedTemp });
  record(10, 'Teacher can archive a student (soft delete, login disabled, hidden from active list)',
    '200 + absent from active list + login 401',
    `${res.status} + inActiveList=${inActiveList} + loginStatus=${archivedLogin.status}`,
    archiveOk && !inActiveList && archivedLogin.status === 401);

  // ---------- TEST 11: Mark attendance ----------
  const today = new Date().toISOString().slice(0, 10);
  res = await request(app).post('/api/attendance/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    branchId, academicYear: 'First Year', section: 'A', attendanceDate: today,
    records: [
      { studentId, status: 'Present' },
      { studentId: secondStudentId, status: 'Absent' },
    ],
  });
  record(11, 'Teacher can mark attendance', '200 + saved=2', `${res.status} + saved=${res.body.saved}`,
    res.status === 200 && res.body.saved === 2);

  // ---------- TEST 12: Re-saving updates instead of duplicating ----------
  res = await request(app).post('/api/attendance/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    branchId, academicYear: 'First Year', section: 'A', attendanceDate: today,
    records: [
      { studentId, status: 'Absent' }, // flip student 1 to Absent
      { studentId: secondStudentId, status: 'Present' }, // flip student 2 to Present
    ],
  });
  const count = await Attendance.countDocuments({ attendanceDate: new Date(today + 'T00:00:00.000Z') });
  record(12, 'Existing attendance updates instead of creating duplicates', 'still 2 records for the date',
    `saved=${res.body.saved} + totalRecords=${count}`, res.status === 200 && count === 2);

  // ---------- TEST 13: Attendance percentage calculation ----------
  // Add 2 more days: student 1 Present both days -> total 2P/1A = 66.67%
  const day2 = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const day3 = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  await request(app).post('/api/attendance/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    branchId, academicYear: 'First Year', section: 'A', attendanceDate: day2,
    records: [{ studentId, status: 'Present' }, { studentId: secondStudentId, status: 'Present' }],
  });
  await request(app).post('/api/attendance/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    branchId, academicYear: 'First Year', section: 'A', attendanceDate: day3,
    records: [{ studentId, status: 'Present' }, { studentId: secondStudentId, status: 'Absent' }],
  });
  res = await request(app).get(`/api/students/${studentId}/academic-summary`).set('Authorization', `Bearer ${teacherToken}`);
  const att = res.body.attendance;
  record(13, 'Attendance percentage is calculated correctly', '2 present / 1 absent = 66.67%',
    `present=${att.presentDays} absent=${att.absentDays} pct=${att.percentage}`,
    att.presentDays === 2 && att.absentDays === 1 && Math.abs(att.percentage - 66.67) < 0.01);

  // ---------- TEST 14: Create an examination ----------
  res = await request(app).post('/api/examinations').set('Authorization', `Bearer ${teacherToken}`).send({
    examinationName: 'Unit Test 1', examinationType: 'Unit Test 1', branchId,
    academicYear: 'First Year', section: 'A', examinationDate: today,
    subjects: [
      { subjectName: 'Mathematics', maximumMarks: 100 },
      { subjectName: 'Python', maximumMarks: 100 },
    ],
  });
  examinationId = res.body.examination && res.body.examination._id;
  record(14, 'Teacher can create an examination', '201 + Draft status', `${res.status} + status=${res.body.examination && res.body.examination.status}`,
    res.status === 201 && res.body.examination.status === 'Draft');

  // ---------- TEST 15: Enter examination marks ----------
  res = await request(app).post('/api/results/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    examinationId,
    results: [
      { studentId, subjectName: 'Mathematics', obtainedMarks: 90 },
      { studentId, subjectName: 'Python', obtainedMarks: 80 },
      { studentId: secondStudentId, subjectName: 'Mathematics', obtainedMarks: 60 },
      { studentId: secondStudentId, subjectName: 'Python', obtainedMarks: 70 },
    ],
  });
  record(15, 'Teacher can enter examination marks', '200 + saved=4', `${res.status} + saved=${res.body.saved}`,
    res.status === 200 && res.body.saved === 4);

  // ---------- TEST 16: Invalid marks rejected ----------
  res = await request(app).post('/api/results/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    examinationId,
    results: [{ studentId, subjectName: 'Mathematics', obtainedMarks: 150 }],
  });
  const negative = await request(app).post('/api/results/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    examinationId,
    results: [{ studentId, subjectName: 'Mathematics', obtainedMarks: -5 }],
  });
  record(16, 'Invalid marks are rejected (above max and negative)', '400 + 400',
    `${res.status} + ${negative.status}`, res.status === 400 && negative.status === 400);

  // ---------- TEST 17: Publish examination results ----------
  res = await request(app).patch(`/api/examinations/${examinationId}/publish`).set('Authorization', `Bearer ${teacherToken}`)
    .send({ status: 'Published' });
  record(17, 'Teacher can publish examination results', '200 + status=Published',
    `${res.status} + status=${res.body.examination && res.body.examination.status}`,
    res.status === 200 && res.body.examination.status === 'Published');

  // ---------- TEST 18: Student sees only published results ----------
  // Student logs in with temp password, then changes it (first-login flow).
  res = await request(app).post('/api/auth/login').send({ email: 'aarav@test.com', password: studentTempPassword });
  const mustChange = res.body.user && res.body.user.mustChangePassword;
  const tempToken = res.body.token;

  const beforePasswordChange = await request(app).get('/api/student/profile')
    .set('Authorization', `Bearer ${tempToken}`);
  const firstLoginBlocked = beforePasswordChange.status === 403
    && beforePasswordChange.body.code === 'PASSWORD_CHANGE_REQUIRED';

  res = await request(app).put('/api/auth/change-password').set('Authorization', `Bearer ${tempToken}`)
    .send({ currentPassword: studentTempPassword, newPassword: 'Student@123' });
  const changedOk = res.status === 200;

  res = await request(app).post('/api/auth/login').send({ email: 'aarav@test.com', password: 'Student@123' });
  studentToken = res.body.token;

  // Create a second exam that stays in Draft, with marks.
  res = await request(app).post('/api/examinations').set('Authorization', `Bearer ${teacherToken}`).send({
    examinationName: 'Draft Exam', examinationType: 'Unit Test 2', branchId,
    academicYear: 'First Year', section: 'A', examinationDate: today,
    subjects: [{ subjectName: 'Mathematics', maximumMarks: 100 }],
  });
  draftExaminationId = res.body.examination._id;
  await request(app).post('/api/results/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    examinationId: draftExaminationId,
    results: [{ studentId, subjectName: 'Mathematics', obtainedMarks: 55 }],
  });

  res = await request(app).get('/api/student/results').set('Authorization', `Bearer ${studentToken}`);
  const examNames = res.body.results.map((r) => r.examination.examinationName);
  const seesPublished = examNames.includes('Unit Test 1');
  const seesDraft = examNames.includes('Draft Exam');
  record(18, 'Student can only see published results and must change the temporary password',
    'Published result only; temporary password blocks portal access until changed',
    `visible=[${examNames.join(', ')}] + blockedBeforeChange=${firstLoginBlocked}`,
    seesPublished && !seesDraft && changedOk && mustChange === true && firstLoginBlocked);

  // ---------- TEST 19: Create and publish a notice ----------
  res = await request(app).post('/api/notices').set('Authorization', `Bearer ${teacherToken}`).send({
    title: 'Welcome to EduTrack', description: 'Please check your attendance regularly.',
    priority: 'Important', targetType: 'all',
  });
  noticeId = res.body.notice && res.body.notice._id;
  res = await request(app).patch(`/api/notices/${noticeId}/publish`).set('Authorization', `Bearer ${teacherToken}`)
    .send({ status: 'Published' });
  record(19, 'Teacher can create and publish notices', '201 + 200 Published',
    `${res.status} + status=${res.body.notice && res.body.notice.status}`,
    res.status === 200 && res.body.notice.status === 'Published');

  // ---------- TEST 20: Students see only relevant notices ----------
  // A notice for a different branch must not be visible to this student.
  res = await request(app).post('/api/branches').set('Authorization', `Bearer ${teacherToken}`)
    .send({ branchName: 'Mechanical Engineering', branchCode: 'ME', description: 'Mech' });
  const otherBranchId = res.body.branch._id;
  res = await request(app).post('/api/notices').set('Authorization', `Bearer ${teacherToken}`).send({
    title: 'Mech Only Notice', description: 'For mechanical students only.',
    priority: 'Normal', targetType: 'branch', branchId: otherBranchId,
  });
  const otherNoticeId = res.body.notice._id;
  await request(app).patch(`/api/notices/${otherNoticeId}/publish`).set('Authorization', `Bearer ${teacherToken}`)
    .send({ status: 'Published' });

  res = await request(app).get('/api/student/notices').set('Authorization', `Bearer ${studentToken}`);
  const titles = res.body.notices.map((n) => n.title);
  record(20, 'Students see only notices relevant to them', 'sees "Welcome to EduTrack", not "Mech Only Notice"',
    `visible=[${titles.join(', ')}]`,
    titles.includes('Welcome to EduTrack') && !titles.includes('Mech Only Notice'));

  // ---------- TEST 32: Notice audience types, draft and expiry filtering ----------
  const otherStudentResponse = await request(app).post('/api/students')
    .set('Authorization', `Bearer ${teacherToken}`).send({
      fullName: 'Second Cohort Student',
      rollNumber: 'ME201',
      email: 'second-cohort@test.com',
      phone: '9876543214',
      branchId: otherBranchId,
      academicYear: 'Second Year',
      section: 'B',
      dateOfBirth: '2005-04-15',
      gender: 'Female',
    });
  const otherStudentId = otherStudentResponse.body.student && otherStudentResponse.body.student._id;
  const otherTempPassword = otherStudentResponse.body.credentials && otherStudentResponse.body.credentials.temporaryPassword;
  const otherInitialLogin = await request(app).post('/api/auth/login')
    .send({ email: 'second-cohort@test.com', password: otherTempPassword });
  await request(app).put('/api/auth/change-password')
    .set('Authorization', `Bearer ${otherInitialLogin.body.token}`)
    .send({ currentPassword: otherTempPassword, newPassword: 'Changed@123' });
  const otherStudentLogin = await request(app).post('/api/auth/login')
    .send({ email: 'second-cohort@test.com', password: 'Changed@123' });
  const otherStudentToken = otherStudentLogin.body.token;

  const createAndPublishNotice = async (payload, publish = true) => {
    const created = await request(app).post('/api/notices')
      .set('Authorization', `Bearer ${teacherToken}`).send(payload);
    if (created.status !== 201) return null;
    if (!publish) return created.body.notice._id;
    const published = await request(app).patch(`/api/notices/${created.body.notice._id}/publish`)
      .set('Authorization', `Bearer ${teacherToken}`).send({ status: 'Published' });
    return published.status === 200 ? created.body.notice._id : null;
  };

  const yearNoticeId = await createAndPublishNotice({
    title: 'First Year Audience',
    description: 'For first-year students.',
    targetType: 'year',
    academicYear: 'First Year',
  });
  const sectionNoticeId = await createAndPublishNotice({
    title: 'Section A Audience',
    description: 'For section A students.',
    targetType: 'section',
    section: 'A',
  });
  const combinedNoticeId = await createAndPublishNotice({
    title: 'CSE First Year A Audience',
    description: 'For one exact cohort.',
    targetType: 'combined',
    branchId,
    academicYear: 'First Year',
    section: 'A',
  });
  const draftNoticeId = await createAndPublishNotice({
    title: 'Unpublished Draft',
    description: 'Students must not see drafts.',
    targetType: 'all',
  }, false);
  const expiredNoticeId = await createAndPublishNotice({
    title: 'Expired Announcement',
    description: 'Students must not see expired notices.',
    targetType: 'all',
    expiryDate: new Date(Date.now() - 86400000).toISOString(),
  });

  const originalStudentNotices = await request(app).get('/api/student/notices')
    .set('Authorization', `Bearer ${studentToken}`);
  const otherStudentNotices = await request(app).get('/api/student/notices')
    .set('Authorization', `Bearer ${otherStudentToken}`);
  const originalTitles = originalStudentNotices.body.notices.map((notice) => notice.title);
  const otherTitles = otherStudentNotices.body.notices.map((notice) => notice.title);
  const noticeTargetsCorrectly = Boolean(
    otherStudentId && yearNoticeId && sectionNoticeId && combinedNoticeId && draftNoticeId && expiredNoticeId
      && originalTitles.includes('Welcome to EduTrack')
      && originalTitles.includes('First Year Audience')
      && originalTitles.includes('Section A Audience')
      && originalTitles.includes('CSE First Year A Audience')
      && !originalTitles.includes('Mech Only Notice')
      && !originalTitles.includes('Unpublished Draft')
      && !originalTitles.includes('Expired Announcement')
      && otherTitles.includes('Welcome to EduTrack')
      && otherTitles.includes('Mech Only Notice')
      && !otherTitles.includes('First Year Audience')
      && !otherTitles.includes('Section A Audience')
      && !otherTitles.includes('CSE First Year A Audience')
      && !otherTitles.includes('Unpublished Draft')
      && !otherTitles.includes('Expired Announcement')
  );
  // ---------- TEST 21: Students cannot access teacher APIs ----------
  const teacherApis = ['/api/branches', '/api/students', '/api/dashboard/teacher', '/api/examinations', '/api/notices'];
  let allForbidden = true;
  for (const api of teacherApis) {
    const r = await request(app).get(api).set('Authorization', `Bearer ${studentToken}`);
    if (r.status !== 403) allForbidden = false;
  }
  record(21, 'Students cannot access teacher APIs', '403 on all teacher endpoints',
    `allForbidden=${allForbidden}`, allForbidden);

  // ---------- TEST 22: Student cannot retrieve another student's data ----------
  res = await request(app).get('/api/student/profile').set('Authorization', `Bearer ${studentToken}`);
  const ownProfile = res.body.student && res.body.student._id === studentId;
  const otherStudentApi = await request(app).get(`/api/students/${secondStudentId}`).set('Authorization', `Bearer ${studentToken}`);
  record(22, 'Student cannot retrieve another student\'s academic information',
    'own profile only + 403 on teacher student endpoint',
    `ownProfile=${ownProfile} + otherApi=${otherStudentApi.status}`,
    ownProfile && otherStudentApi.status === 403);

  // ---------- TEST 23: Data persists after backend restart ----------
  const branchesBefore = await Branch.countDocuments();
  const studentsBefore = await Student.countDocuments();
  await mongoose.disconnect();
  await mongoose.connect(uri); // "restart" the backend connection
  const branchesAfter = await Branch.countDocuments();
  const studentsAfter = await Student.countDocuments();
  record(23, 'Data remains available after restarting the backend', 'counts unchanged',
    `branches ${branchesBefore}->${branchesAfter}, students ${studentsBefore}->${studentsAfter}`,
    branchesBefore === branchesAfter && studentsBefore === studentsAfter && branchesAfter > 0);

  // ---------- Extra: unauthenticated access ----------
  res = await request(app).get('/api/branches');
  record(24, 'Unauthenticated requests are rejected', '401', `${res.status}`, res.status === 401);

  // ---------- Extra: future attendance date rejected ----------
  const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  res = await request(app).post('/api/attendance/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    branchId, academicYear: 'First Year', section: 'A', attendanceDate: future,
    records: [{ studentId, status: 'Present' }],
  });
  record(25, 'Future attendance dates are rejected', '400', `${res.status} + "${res.body.message}"`,
    res.status === 400 && /future/.test(res.body.message));

  // ---------- Extra: duplicate branch code rejected ----------
  res = await request(app).post('/api/branches').set('Authorization', `Bearer ${teacherToken}`)
    .send({ branchName: 'Duplicate Code Branch', branchCode: 'cse', description: '' });
  record(26, 'Duplicate branch codes are rejected (case-insensitive)', '400', `${res.status} + "${res.body.message}"`,
    res.status === 400 && /already exists/.test(res.body.message));

  // ---------- Extra: teacher dashboard returns live data ----------
  res = await request(app).get('/api/dashboard/teacher').set('Authorization', `Bearer ${teacherToken}`);
  const statsOk = res.status === 200 && res.body.stats.totalStudents >= 2 && res.body.stats.totalBranches >= 2;
  record(27, 'Teacher dashboard returns live statistics', '200 + real counts',
    `${res.status} + students=${res.body.stats && res.body.stats.totalStudents} branches=${res.body.stats && res.body.stats.totalBranches}`,
    statsOk);

  // ---------- Extra: Late and Leave attendance statuses ----------
  res = await request(app).post('/api/attendance/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    branchId, academicYear: 'First Year', section: 'A', attendanceDate: today,
    records: [
      { studentId, status: 'Late' },
      { studentId: secondStudentId, status: 'Leave' },
    ],
  });
  const lateLeaveCount = await Attendance.countDocuments({ attendanceDate: new Date(today + 'T00:00:00.000Z') });
  record(28, 'Late and Leave statuses are saved without duplicates', '200 + 2 records',
    `saved=${res.body.saved} + records=${lateLeaveCount}`,
    res.status === 200 && res.body.saved === 2 && lateLeaveCount === 2);

  // ---------- Extra: individual attendance editing ----------
  const recordToEdit = await Attendance.findOne({ studentId, attendanceDate: new Date(today + 'T00:00:00.000Z') });
  res = await request(app).put(`/api/attendance/${recordToEdit._id}`).set('Authorization', `Bearer ${teacherToken}`)
    .send({ status: 'Absent' });
  record(29, 'Teacher can edit previously saved attendance', '200 + status=Absent',
    `${res.status} + status=${res.body.record && res.body.record.status}`,
    res.status === 200 && res.body.record.status === 'Absent');

  // ---------- Extra: invalid attendance status and student isolation ----------
  res = await request(app).post('/api/attendance/bulk').set('Authorization', `Bearer ${teacherToken}`).send({
    branchId, academicYear: 'First Year', section: 'A', attendanceDate: today,
    records: [{ studentId, status: 'Unknown' }],
  });
  const invalidStatusRejected = res.status === 400;
  const ownAttendance = await request(app).get('/api/student/attendance').set('Authorization', `Bearer ${studentToken}`);
  const allOwnRecords = ownAttendance.body.records.every((record) => record.studentId && record.studentId.toString() === studentId);
  record(30, 'Invalid statuses are rejected and student attendance is isolated',
    '400 + only own student records',
    `invalidStatus=${res.status} + ownRecords=${allOwnRecords}`,
    invalidStatusRejected && ownAttendance.status === 200 && allOwnRecords);

  record(31, 'Notice targeting filters branch, year, section, combined, draft, and expiry',
    'Only published, unexpired notices matching each student cohort are visible',
    `first=[${originalTitles.join(', ')}] other=[${otherTitles.join(', ')}]`,
    noticeTargetsCorrectly);

  // ---------- Summary ----------
  const passed = results.filter((r) => r.pass).length;
  console.log(`\n========================================`);
  console.log(`RESULTS: ${passed}/${results.length} tests passed`);
  console.log(`========================================`);

  fs.writeFileSync(
    path.join(__dirname, 'results.json'),
    JSON.stringify({ runAt: new Date().toISOString(), passed, total: results.length, results }, null, 2)
  );

  await mongoose.disconnect();
  await mongod.stop();
  process.exit(passed === results.length ? 0 : 1);
};

run().catch((error) => {
  console.error('Test run crashed:', error);
  process.exit(1);
});
