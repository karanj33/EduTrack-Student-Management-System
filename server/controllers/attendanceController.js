const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Branch = require('../models/Branch');
const asyncHandler = require('../utils/asyncHandler');
const calculateAttendance = require('../utils/calculateAttendance');
const { escapeRegExp, isValidObjectId, normalizeToDay, isFutureDate } = require('../utils/validate');
const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late', 'Leave'];

// GET /api/attendance/students?branchId=&academicYear=&section=&date=
// Returns the active students of a cohort, merged with any attendance
// already saved for the given date (so the teacher can edit it).
const getAttendanceStudents = asyncHandler(async (req, res) => {
  const { branchId, academicYear, section, date } = req.query;

  if (!branchId || !academicYear || !section) {
    return res.status(400).json({
      success: false,
      message: 'branchId, academicYear and section are required to load students',
    });
  }

  if (!isValidObjectId(branchId)) {
    return res.status(400).json({ success: false, message: 'Invalid branchId format' });
  }

  const students = await Student.find({
    branchId,
    academicYear,
    section,
    isArchived: false,
  })
    .populate('branchId', 'branchName branchCode')
    .sort({ rollNumber: 1 });

  let recordsByStudent = new Map();
  if (date) {
    const day = normalizeToDay(date);
    if (!day) {
      return res.status(400).json({ success: false, message: 'Invalid date format' });
    }
    const records = await Attendance.find({ attendanceDate: day });
    records.forEach((r) => recordsByStudent.set(r.studentId.toString(), r));
  }

  const data = students.map((s) => {
    const record = recordsByStudent.get(s._id.toString());
    return {
      student: s,
      attendanceId: record ? record._id : null,
      status: record ? record.status : null,
    };
  });

  res.json({ success: true, count: data.length, students: data });
});

// GET /api/attendance?branchId=&academicYear=&section=&date=&search=&page=&limit=
const getAttendance = asyncHandler(async (req, res) => {
  const { branchId, academicYear, section, date, search, page = 1, limit = 20 } = req.query;

  const filter = {};
  if (branchId) filter.branchId = branchId;
  if (academicYear) filter.academicYear = academicYear;
  if (section) filter.section = section;
  if (date) {
    const day = normalizeToDay(date);
    if (!day) return res.status(400).json({ success: false, message: 'Invalid date format' });
    filter.attendanceDate = day;
  }

  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    const matching = await Student.find({ $or: [{ fullName: rx }, { rollNumber: rx }] }).select('_id');
    filter.studentId = { $in: matching.map((s) => s._id) };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 20));

  const total = await Attendance.countDocuments(filter);
  const records = await Attendance.find(filter)
    .populate('studentId', 'fullName rollNumber')
    .populate('branchId', 'branchName branchCode')
    .sort({ attendanceDate: -1, createdAt: -1 })
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  res.json({
    success: true,
    count: records.length,
    pagination: { page: pageNum, totalPages: Math.ceil(total / limitNum) || 1, total },
    records,
    summary: calculateAttendance(records),
  });
});

// GET /api/attendance/history?from=&to=&studentId=&branchId=
const getHistory = asyncHandler(async (req, res) => {
  const { date, from, to, studentId, branchId } = req.query;
  const filter = {};

  if (date) {
    const day = normalizeToDay(date);
    if (!day) return res.status(400).json({ success: false, message: 'Invalid date format' });
    filter.attendanceDate = day;
  }

  if (studentId) {
    if (!isValidObjectId(studentId)) return res.status(400).json({ success: false, message: 'Invalid studentId format' });
    filter.studentId = studentId;
  }
  if (branchId) {
    if (!isValidObjectId(branchId)) return res.status(400).json({ success: false, message: 'Invalid branchId format' });
    filter.branchId = branchId;
  }

  if (!date && (from || to)) {
    filter.attendanceDate = {};
    if (from) {
      const fromDay = normalizeToDay(from);
      if (!fromDay) return res.status(400).json({ success: false, message: 'Invalid "from" date' });
      filter.attendanceDate.$gte = fromDay;
    }
    if (to) {
      const toDay = normalizeToDay(to);
      if (!toDay) return res.status(400).json({ success: false, message: 'Invalid "to" date' });
      filter.attendanceDate.$lte = toDay;
    }
  }

  const records = await Attendance.find(filter)
    .populate('studentId', 'fullName rollNumber')
    .populate('branchId', 'branchName branchCode')
    .sort({ attendanceDate: 1 })
    .limit(500);

  res.json({ success: true, count: records.length, records, summary: calculateAttendance(records) });
});

// POST /api/attendance/bulk
// Upserts one record per student for the date: existing records are updated,
// never duplicated (enforced by the unique { studentId, attendanceDate } index).
const bulkSave = asyncHandler(async (req, res) => {
  const { branchId, academicYear, section, attendanceDate, records } = req.body || {};

  if (!branchId || !academicYear || !section || !attendanceDate || !Array.isArray(records)) {
    return res.status(400).json({
      success: false,
      message: 'branchId, academicYear, section, attendanceDate and a records array are required',
    });
  }

  if (records.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one attendance record is required' });
  }

  if (!isValidObjectId(branchId)) {
    return res.status(400).json({ success: false, message: 'Invalid branchId format' });
  }

  const branch = await Branch.findById(branchId);
  if (!branch) {
    return res.status(400).json({ success: false, message: 'Selected branch does not exist' });
  }

  const day = normalizeToDay(attendanceDate);
  if (!day) {
    return res.status(400).json({ success: false, message: 'Invalid attendance date' });
  }

  if (isFutureDate(attendanceDate)) {
    return res.status(400).json({ success: false, message: 'Attendance cannot be marked for a future date' });
  }

  let saved = 0;
  for (const record of records) {
    const { studentId, status } = record || {};

    if (!studentId || !ATTENDANCE_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Each record must include a valid studentId and a status of Present, Absent, Late or Leave',
      });
    }

    if (!isValidObjectId(studentId)) {
      return res.status(400).json({ success: false, message: `Invalid studentId: ${studentId}` });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(400).json({ success: false, message: `Student not found: ${studentId}` });
    }
    if (student.isArchived) {
      return res.status(400).json({ success: false, message: `Student ${student.rollNumber} is archived` });
    }
    if (
      student.branchId.toString() !== branchId.toString() ||
      student.academicYear !== academicYear ||
      student.section !== section
    ) {
      return res.status(400).json({
        success: false,
        message: `Student ${student.rollNumber} does not belong to the selected branch/year/section`,
      });
    }

    await Attendance.updateOne(
      { studentId: student._id, attendanceDate: day },
      {
        $set: {
          branchId: branch._id,
          academicYear,
          section,
          status,
          markedBy: req.user._id,
        },
      },
      { upsert: true }
    );
    saved += 1;
  }

  res.json({
    success: true,
    message: `Attendance saved for ${saved} student(s)`,
    saved,
    attendanceDate: day,
  });
});

// PUT /api/attendance/:id
const updateAttendance = asyncHandler(async (req, res) => {
  const { status } = req.body || {};

  if (!ATTENDANCE_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be Present, Absent, Late or Leave' });
  }

  const record = await Attendance.findById(req.params.id);
  if (!record) {
    return res.status(404).json({ success: false, message: 'Attendance record not found' });
  }

  record.status = status;
  record.markedBy = req.user._id;
  await record.save();

  res.json({ success: true, message: 'Attendance updated successfully', record });
});

// GET /api/attendance/report?date=&from=&to=&branchId=&studentId=&search=
const getAttendanceReport = asyncHandler(async (req, res) => {
  const { date, from, to, branchId, studentId, search } = req.query;
  const filter = {};

  if (date) {
    const day = normalizeToDay(date);
    if (!day) return res.status(400).json({ success: false, message: 'Invalid date format' });
    filter.attendanceDate = day;
  } else if (from || to) {
    filter.attendanceDate = {};
    if (from) {
      const fromDay = normalizeToDay(from);
      if (!fromDay) return res.status(400).json({ success: false, message: 'Invalid "from" date' });
      filter.attendanceDate.$gte = fromDay;
    }
    if (to) {
      const toDay = normalizeToDay(to);
      if (!toDay) return res.status(400).json({ success: false, message: 'Invalid "to" date' });
      filter.attendanceDate.$lte = toDay;
    }
  }

  if (branchId) {
    if (!isValidObjectId(branchId)) return res.status(400).json({ success: false, message: 'Invalid branchId format' });
    filter.branchId = branchId;
  }
  if (studentId) {
    if (!isValidObjectId(studentId)) return res.status(400).json({ success: false, message: 'Invalid studentId format' });
    filter.studentId = studentId;
  }
  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    const students = await Student.find({ $or: [{ fullName: rx }, { rollNumber: rx }] }).select('_id');
    filter.studentId = { $in: students.map((student) => student._id) };
  }

  const records = await Attendance.find(filter)
    .populate('studentId', 'fullName rollNumber')
    .populate('branchId', 'branchName branchCode')
    .sort({ attendanceDate: -1, createdAt: -1 })
    .limit(500);

  const summary = calculateAttendance(records);
  const dailyCounts = ATTENDANCE_STATUSES.reduce((counts, status) => {
    counts[status] = records.filter((record) => record.status === status).length;
    return counts;
  }, {});

  res.json({ success: true, count: records.length, records, summary: { ...summary, dailyCounts } });
});

module.exports = {
  getAttendanceStudents,
  getAttendance,
  getHistory,
  getAttendanceReport,
  bulkSave,
  updateAttendance,
};
