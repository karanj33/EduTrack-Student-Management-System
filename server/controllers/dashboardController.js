const User = require('../models/User');
const Student = require('../models/Student');
const Branch = require('../models/Branch');
const Attendance = require('../models/Attendance');
const Examination = require('../models/Examination');
const Result = require('../models/Result');
const Notice = require('../models/Notice');
const asyncHandler = require('../utils/asyncHandler');
const calculateAttendance = require('../utils/calculateAttendance');
const { calculateResultSummary } = require('../utils/calculateGrade');
const { normalizeToDay } = require('../utils/validate');
const { buildStudentNoticeFilter } = require('../utils/noticeUtils');

// GET /api/dashboard/teacher
// Every number and chart series is computed from live MongoDB data.
const teacherDashboard = asyncHandler(async (req, res) => {
  const today = normalizeToDay(new Date());

  const [totalStudents, totalBranches, totalTeachers, presentToday, absentToday, lateToday, leaveToday] = await Promise.all([
    Student.countDocuments({ isArchived: false }),
    Branch.countDocuments(),
    User.countDocuments({ role: 'teacher', isActive: true }),
    Attendance.countDocuments({ attendanceDate: today, status: 'Present' }),
    Attendance.countDocuments({ attendanceDate: today, status: 'Absent' }),
    Attendance.countDocuments({ attendanceDate: today, status: 'Late' }),
    Attendance.countDocuments({ attendanceDate: today, status: 'Leave' }),
  ]);

  // Overall attendance across all recorded days.
  const statusCounts = await Attendance.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const presentTotal = (statusCounts.find((s) => s._id === 'Present') || {}).count || 0;
  const absentTotal = (statusCounts.find((s) => s._id === 'Absent') || {}).count || 0;
  const lateTotal = (statusCounts.find((s) => s._id === 'Late') || {}).count || 0;
  const leaveTotal = (statusCounts.find((s) => s._id === 'Leave') || {}).count || 0;
  const overallTotal = presentTotal + absentTotal + lateTotal + leaveTotal;
  const overallPercentage = overallTotal === 0 ? 0 : Math.round(((presentTotal + lateTotal) / overallTotal) * 10000) / 100;

  // Branch-wise student distribution.
  const branchDistribution = await Student.aggregate([
    { $match: { isArchived: false } },
    { $group: { _id: '$branchId', students: { $sum: 1 } } },
    {
      $lookup: {
        from: 'branches',
        localField: '_id',
        foreignField: '_id',
        as: 'branch',
      },
    },
    { $unwind: { path: '$branch', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        branchName: { $ifNull: ['$branch.branchName', 'Unknown'] },
        branchCode: { $ifNull: ['$branch.branchCode', ''] },
        students: 1,
      },
    },
    { $sort: { students: -1 } },
  ]);

  const enrollmentByBranchRaw = await Student.aggregate([
    { $match: { isArchived: false } },
    { $group: { _id: { branchId: '$branchId', academicYear: '$academicYear' }, students: { $sum: 1 } } },
    {
      $lookup: {
        from: 'branches',
        localField: '_id.branchId',
        foreignField: '_id',
        as: 'branch',
      },
    },
    { $unwind: '$branch' },
    {
      $group: {
        _id: '$branch.branchCode',
        FirstYear: { $sum: { $cond: [{ $eq: ['$_id.academicYear', 'First Year'] }, '$students', 0] } },
        SecondYear: { $sum: { $cond: [{ $eq: ['$_id.academicYear', 'Second Year'] }, '$students', 0] } },
        ThirdYear: { $sum: { $cond: [{ $eq: ['$_id.academicYear', 'Third Year'] }, '$students', 0] } },
        FourthYear: { $sum: { $cond: [{ $eq: ['$_id.academicYear', 'Fourth Year'] }, '$students', 0] } },
      },
    },
  ]);
  const enrollmentByBranch = enrollmentByBranchRaw.map((row) => ({
    branchCode: row._id,
    'First Year': row.FirstYear,
    'Second Year': row.SecondYear,
    'Third Year': row.ThirdYear,
    'Fourth Year': row.FourthYear,
  }));

  const branchAttendance = await Attendance.aggregate([
    {
      $group: {
        _id: '$branchId',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
      },
    },
    {
      $lookup: {
        from: 'branches',
        localField: '_id',
        foreignField: '_id',
        as: 'branch',
      },
    },
    { $unwind: { path: '$branch', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        branchName: { $ifNull: ['$branch.branchName', 'Unknown'] },
        branchCode: { $ifNull: ['$branch.branchCode', ''] },
        present: 1,
        late: 1,
        total: 1,
        percentage: {
          $cond: [
            { $eq: ['$total', 0] },
            0,
            { $multiply: [{ $divide: [{ $add: ['$present', '$late'] }, '$total'] }, 100] },
          ],
        },
      },
    },
    { $sort: { branchName: 1 } },
  ]);

  // Monthly attendance overview (last 6 months, including current).
  const monthStart = new Date(today);
  monthStart.setUTCDate(1);
  monthStart.setUTCMonth(monthStart.getUTCMonth() - 5);

  const monthlyRaw = await Attendance.aggregate([
    { $match: { attendanceDate: { $gte: monthStart } } },
    {
      $group: {
        _id: {
          year: { $year: '$attendanceDate' },
          month: { $month: '$attendanceDate' },
          status: '$status',
        },
        count: { $sum: 1 },
      },
    },
  ]);

  const monthlyAttendance = [];
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(monthStart);
    d.setUTCMonth(d.getUTCMonth() + i);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    const present = (monthlyRaw.find((m) => m._id.year === year && m._id.month === month && m._id.status === 'Present') || {}).count || 0;
    const absent = (monthlyRaw.find((m) => m._id.year === year && m._id.month === month && m._id.status === 'Absent') || {}).count || 0;
    const late = (monthlyRaw.find((m) => m._id.year === year && m._id.month === month && m._id.status === 'Late') || {}).count || 0;
    const leave = (monthlyRaw.find((m) => m._id.year === year && m._id.month === month && m._id.status === 'Leave') || {}).count || 0;
    monthlyAttendance.push({ month: label, year, present, absent, late, leave });
  }

  // Present vs absent distribution.
  const presentVsAbsent = [
    { name: 'Present', value: presentTotal },
    { name: 'Absent', value: absentTotal },
    { name: 'Late', value: lateTotal },
    { name: 'Leave', value: leaveTotal },
  ];

  // Student enrollment overview (by academic year).
  const enrollmentOverview = await Student.aggregate([
    { $match: { isArchived: false } },
    { $group: { _id: '$academicYear', students: { $sum: 1 } } },
    { $project: { _id: 0, academicYear: '$_id', students: 1 } },
    { $sort: { academicYear: 1 } },
  ]);

  // Recent activity.
  const [recentStudents, recentNotices, recentExaminations] = await Promise.all([
    Student.find({ isArchived: false }).populate('branchId', 'branchName branchCode').sort({ createdAt: -1 }).limit(5),
    Notice.find().sort({ createdAt: -1 }).limit(5),
    Examination.find().populate('branchId', 'branchName branchCode').sort({ createdAt: -1 }).limit(5),
  ]);

  res.json({
    success: true,
    stats: {
      totalStudents,
      totalBranches,
      totalTeachers,
      presentToday,
      absentToday,
      lateToday,
      leaveToday,
      totalToday: presentToday + absentToday + lateToday + leaveToday,
      overallAttendance: overallPercentage,
    },
    charts: {
      branchDistribution,
      enrollmentByBranch,
      branchAttendance,
      monthlyAttendance,
      presentVsAbsent,
      enrollmentOverview,
    },
    recentActivity: {
      students: recentStudents,
      notices: recentNotices,
      examinations: recentExaminations,
    },
  });
});

// GET /api/dashboard/student
const studentDashboard = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id }).populate('branchId');
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student profile not found' });
  }

  const attendanceRecords = await Attendance.find({ studentId: student._id });
  const attendance = calculateAttendance(attendanceRecords);

  // Latest published examination result for the student's cohort.
  const latestExam = await Examination.findOne({
    branchId: student.branchId._id,
    academicYear: student.academicYear,
    section: student.section,
    status: 'Published',
  }).sort({ examinationDate: -1 });

  let latestResult = null;
  if (latestExam) {
    const results = await Result.find({ examinationId: latestExam._id, studentId: student._id });
    if (results.length > 0) {
      latestResult = { examination: latestExam, subjects: results, summary: calculateResultSummary(results) };
    }
  }

  const notices = await Notice.find(buildStudentNoticeFilter(student))
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(5);

  res.json({
    success: true,
    student,
    attendance,
    latestResult,
    notices,
  });
});

module.exports = { teacherDashboard, studentDashboard };
