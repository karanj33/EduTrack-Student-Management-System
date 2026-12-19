const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Examination = require('../models/Examination');
const Result = require('../models/Result');
const Notice = require('../models/Notice');
const asyncHandler = require('../utils/asyncHandler');
const calculateAttendance = require('../utils/calculateAttendance');
const { calculateResultSummary } = require('../utils/calculateGrade');
const { buildStudentNoticeFilter } = require('../utils/noticeUtils');

/**
 * Resolves the student profile from the AUTHENTICATED user account.
 * The student id is never taken from the request, so a student can never
 * read or modify another student's records.
 */
const getOwnStudent = async (userId) => {
  const student = await Student.findOne({ userId }).populate('branchId');
  if (!student) {
    const error = new Error('Student profile not found for this account');
    error.statusCode = 404;
    throw error;
  }
  return student;
};

// GET /api/student/profile
const profile = asyncHandler(async (req, res) => {
  const student = await getOwnStudent(req.user._id);
  const records = await Attendance.find({ studentId: student._id });
  res.json({ success: true, student, attendance: calculateAttendance(records) });
});

// GET /api/student/attendance
const attendance = asyncHandler(async (req, res) => {
  const student = await getOwnStudent(req.user._id);
  const records = await Attendance.find({ studentId: student._id }).sort({ attendanceDate: -1 });
  res.json({ success: true, records, summary: calculateAttendance(records) });
});

// GET /api/student/results — published examinations only.
const results = asyncHandler(async (req, res) => {
  const student = await getOwnStudent(req.user._id);

  const examinations = await Examination.find({
    branchId: student.branchId._id,
    academicYear: student.academicYear,
    section: student.section,
    status: 'Published',
  }).sort({ examinationDate: -1 });

  const data = [];
  for (const examination of examinations) {
    const subjectResults = await Result.find({ examinationId: examination._id, studentId: student._id });
    if (subjectResults.length === 0) continue;
    data.push({
      examination,
      subjects: subjectResults,
      summary: calculateResultSummary(subjectResults),
    });
  }

  res.json({ success: true, count: data.length, results: data });
});

// GET /api/student/notices
const notices = asyncHandler(async (req, res) => {
  const student = await getOwnStudent(req.user._id);
  const relevant = await Notice.find(buildStudentNoticeFilter(student))
    .populate('branchId', 'branchName branchCode')
    .sort({ publishedAt: -1, createdAt: -1 });

  res.json({ success: true, count: relevant.length, notices: relevant });
});

module.exports = { profile, attendance, results, notices };
