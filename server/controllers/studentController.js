const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Student = require('../models/Student');
const Branch = require('../models/Branch');
const Attendance = require('../models/Attendance');
const Examination = require('../models/Examination');
const Result = require('../models/Result');
const asyncHandler = require('../utils/asyncHandler');
const calculateAttendance = require('../utils/calculateAttendance');
const { calculateResultSummary } = require('../utils/calculateGrade');
const { escapeRegExp, isValidEmail, isValidObjectId, generateTemporaryPassword } = require('../utils/validate');

const ALLOWED_SORT_FIELDS = new Set(['createdAt', 'fullName', 'rollNumber', 'academicYear', 'section']);

const REQUIRED_FIELDS = [
  'fullName',
  'rollNumber',
  'email',
  'phone',
  'branchId',
  'academicYear',
  'section',
  'dateOfBirth',
  'gender',
];

// GET /api/students?search=&branchId=&academicYear=&section=&status=active|archived|all&page=&limit=
const listStudents = asyncHandler(async (req, res) => {
  const {
    search,
    branchId,
    academicYear,
    section,
    status = 'active',
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const filter = {};
  if (status === 'active') filter.isArchived = false;
  else if (status === 'archived') filter.isArchived = true;

  if (branchId) {
    if (!isValidObjectId(branchId)) {
      return res.status(400).json({ success: false, message: 'Invalid branchId format' });
    }
    filter.branchId = branchId;
  }
  if (academicYear) filter.academicYear = academicYear;
  if (section) filter.section = section;

  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ fullName: rx }, { rollNumber: rx }, { email: rx }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const safeSortField = ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : 'createdAt';
  const sort = { [safeSortField]: sortOrder === 'asc' ? 1 : -1 };

  const total = await Student.countDocuments(filter);
  const students = await Student.find(filter)
    .populate('branchId', 'branchName branchCode')
    .sort(sort)
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  res.json({
    success: true,
    count: students.length,
    pagination: { page: pageNum, totalPages: Math.ceil(total / limitNum) || 1, total },
    students,
  });
});

// GET /api/students/:id
const getStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate('branchId')
    .populate('userId', 'name email isActive mustChangePassword');
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  res.json({ success: true, student });
});

// POST /api/students
// Creates the academic record AND the linked login account with a temporary
// password. The temporary password is returned exactly once so the teacher
// can hand it to the student; the student must change it on first login.
const createStudent = asyncHandler(async (req, res) => {
  const missing = REQUIRED_FIELDS.filter((f) => !req.body[f]);
  if (missing.length > 0) {
    return res.status(400).json({ success: false, message: `Missing required field(s): ${missing.join(', ')}` });
  }

  const {
    fullName,
    rollNumber,
    email,
    phone,
    branchId,
    academicYear,
    section,
    dateOfBirth,
    gender,
    address,
  } = req.body;

  if (!isValidObjectId(branchId)) {
    return res.status(400).json({ success: false, message: 'Invalid branchId format' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }

  const branch = await Branch.findById(branchId);
  if (!branch) {
    return res.status(400).json({ success: false, message: 'Selected branch does not exist' });
  }

  const normalizedRoll = String(rollNumber).trim().toUpperCase();
  const normalizedEmail = String(email).toLowerCase().trim();

  const duplicateRoll = await Student.findOne({ rollNumber: normalizedRoll });
  if (duplicateRoll) {
    return res.status(400).json({ success: false, message: `Roll number "${normalizedRoll}" is already in use` });
  }

  const duplicateEmail = await Student.findOne({ email: normalizedEmail });
  if (duplicateEmail) {
    return res.status(400).json({ success: false, message: 'A student with this email already exists' });
  }

  const duplicateUser = await User.findOne({ email: normalizedEmail });
  if (duplicateUser) {
    return res.status(400).json({ success: false, message: 'A user account with this email already exists' });
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);

  const user = await User.create({
    name: String(fullName).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'student',
    isActive: true,
    mustChangePassword: true,
  });

  let student;
  try {
    student = await Student.create({
      userId: user._id,
      fullName: String(fullName).trim(),
      rollNumber: normalizedRoll,
      email: normalizedEmail,
      phone: String(phone).trim(),
      branchId: branch._id,
      academicYear,
      section,
      dateOfBirth,
      gender,
      address: address ? String(address).trim() : '',
      isArchived: false,
    });
  } catch (err) {
    // Roll back the linked login account so failed student creation leaves no orphan user.
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  const populated = await student.populate('branchId', 'branchName branchCode');

  res.status(201).json({
    success: true,
    message: 'Student created successfully',
    student: populated,
    credentials: {
      email: normalizedEmail,
      temporaryPassword,
      note: 'Share this temporary password with the student once. They must change it on first login.',
    },
  });
});

// PUT /api/students/:id
const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  const { fullName, rollNumber, email, phone, branchId, academicYear, section, dateOfBirth, gender, address } =
    req.body || {};
  const originalFullName = student.fullName;
  const originalEmail = student.email;
  let synchronizedName;
  let synchronizedEmail;

  if (rollNumber) {
    const normalizedRoll = String(rollNumber).trim().toUpperCase();
    const duplicate = await Student.findOne({ rollNumber: normalizedRoll, _id: { $ne: student._id } });
    if (duplicate) {
      return res.status(400).json({ success: false, message: `Roll number "${normalizedRoll}" is already in use` });
    }
    student.rollNumber = normalizedRoll;
  }

  if (email) {
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
    }
    const normalizedEmail = String(email).toLowerCase().trim();
    const duplicateStudent = await Student.findOne({ email: normalizedEmail, _id: { $ne: student._id } });
    if (duplicateStudent) {
      return res.status(400).json({ success: false, message: 'A student with this email already exists' });
    }
    const duplicateUser = await User.findOne({ email: normalizedEmail, _id: { $ne: student.userId } });
    if (duplicateUser) {
      return res.status(400).json({ success: false, message: 'A user account with this email already exists' });
    }
    student.email = normalizedEmail;
    synchronizedEmail = normalizedEmail;
  }

  if (branchId) {
    if (!isValidObjectId(branchId)) {
      return res.status(400).json({ success: false, message: 'Invalid branchId format' });
    }
    const branch = await Branch.findById(branchId);
    if (!branch) {
      return res.status(400).json({ success: false, message: 'Selected branch does not exist' });
    }
    student.branchId = branch._id;
  }

  if (fullName) {
    const trimmedName = String(fullName).trim();
    student.fullName = trimmedName;
    synchronizedName = trimmedName;
  }
  if (phone) student.phone = String(phone).trim();
  if (academicYear) student.academicYear = academicYear;
  if (section) student.section = section;
  if (dateOfBirth) student.dateOfBirth = dateOfBirth;
  if (gender) student.gender = gender;
  if (address !== undefined) student.address = String(address).trim();

  await student.save();
  if (synchronizedEmail || synchronizedName) {
    try {
      const userUpdates = {};
      if (synchronizedEmail) userUpdates.email = synchronizedEmail;
      if (synchronizedName) userUpdates.name = synchronizedName;
      await User.updateOne({ _id: student.userId }, { $set: userUpdates }, { runValidators: true });
    } catch (err) {
      // Roll back the student record if the linked account cannot be synchronized.
      student.fullName = originalFullName;
      student.email = originalEmail;
      await student.save();
      throw err;
    }
  }
  const populated = await student.populate('branchId', 'branchName branchCode');

  res.json({ success: true, message: 'Student updated successfully', student: populated });
});

// DELETE /api/students/:id  -> soft delete (archive)
// Historical attendance and results are preserved; the login is disabled.
const archiveStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  student.isArchived = true;
  await student.save();

  await User.updateOne({ _id: student.userId }, { isActive: false });

  res.json({ success: true, message: `Student "${student.fullName}" archived successfully` });
});

// GET /api/students/:id/academic-summary
const academicSummary = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).populate('branchId');
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  const attendanceRecords = await Attendance.find({ studentId: student._id }).sort({ attendanceDate: -1 });
  const attendance = calculateAttendance(attendanceRecords);

  const results = await Result.find({ studentId: student._id });
  const byExam = new Map();
  results.forEach((r) => {
    const key = r.examinationId.toString();
    if (!byExam.has(key)) byExam.set(key, []);
    byExam.get(key).push(r);
  });

  const examSummaries = [];
  for (const [examId, examResults] of byExam.entries()) {
    const exam = await Examination.findById(examId).select('examinationName examinationType examinationDate status');
    if (!exam) continue;
    examSummaries.push({
      examination: exam,
      subjects: examResults,
      summary: calculateResultSummary(examResults),
    });
  }
  examSummaries.sort((a, b) => new Date(b.examination.examinationDate) - new Date(a.examination.examinationDate));

  res.json({
    success: true,
    student,
    attendance,
    recentAttendance: attendanceRecords.slice(0, 10),
    examinations: examSummaries.slice(0, 5),
  });
});

module.exports = { listStudents, getStudent, createStudent, updateStudent, archiveStudent, academicSummary };
