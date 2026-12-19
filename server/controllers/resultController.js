const Result = require('../models/Result');
const Examination = require('../models/Examination');
const Student = require('../models/Student');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegExp, isValidObjectId } = require('../utils/validate');
const { calculateGrade } = require('../utils/calculateGrade');

// GET /api/results?examinationId=&studentId=&search=&page=&limit=
const listResults = asyncHandler(async (req, res) => {
  const { examinationId, studentId, search, page = 1, limit = 50 } = req.query;
  const filter = {};

  if (examinationId) {
    if (!isValidObjectId(examinationId)) {
      return res.status(400).json({ success: false, message: 'Invalid examinationId format' });
    }
    filter.examinationId = examinationId;
  }
  if (studentId) {
    if (!isValidObjectId(studentId)) {
      return res.status(400).json({ success: false, message: 'Invalid studentId format' });
    }
    filter.studentId = studentId;
  }

  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    const matching = await Student.find({ $or: [{ fullName: rx }, { rollNumber: rx }] }).select('_id');
    filter.$or = [{ subjectName: rx }, { studentId: { $in: matching.map((s) => s._id) } }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 50));

  const total = await Result.countDocuments(filter);
  const results = await Result.find(filter)
    .populate('examinationId', 'examinationName examinationType status examinationDate')
    .populate('studentId', 'fullName rollNumber')
    .sort({ createdAt: -1 })
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  res.json({
    success: true,
    count: results.length,
    pagination: { page: pageNum, totalPages: Math.ceil(total / limitNum) || 1, total },
    results,
  });
});

// GET /api/results/:id
const getResult = asyncHandler(async (req, res) => {
  const result = await Result.findById(req.params.id)
    .populate('examinationId', 'examinationName examinationType status examinationDate')
    .populate('studentId', 'fullName rollNumber');
  if (!result) {
    return res.status(404).json({ success: false, message: 'Result not found' });
  }
  res.json({ success: true, result });
});

// POST /api/results/bulk
// Upserts subject-wise marks. Validation:
//  - the examination must exist
//  - the student must belong to the examination's branch/year/section cohort
//  - the subject must exist in the examination
//  - 0 <= obtainedMarks <= subject maximumMarks (maximum is taken from the
//    examination definition, never trusted from the client)
const bulkSaveResults = asyncHandler(async (req, res) => {
  const { examinationId, results } = req.body || {};

  if (!examinationId || !Array.isArray(results)) {
    return res.status(400).json({ success: false, message: 'examinationId and a results array are required' });
  }

  if (results.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one result is required' });
  }

  if (!isValidObjectId(examinationId)) {
    return res.status(400).json({ success: false, message: 'Invalid examinationId format' });
  }

  const examination = await Examination.findById(examinationId);
  if (!examination) {
    return res.status(404).json({ success: false, message: 'Examination not found' });
  }

  const subjectMax = new Map(examination.subjects.map((s) => [s.subjectName, s.maximumMarks]));

  let saved = 0;
  for (const entry of results) {
    const { studentId, subjectName, obtainedMarks } = entry || {};

    if (!studentId || !subjectName || obtainedMarks === undefined || obtainedMarks === null || obtainedMarks === '') {
      return res.status(400).json({
        success: false,
        message: 'Each result must include studentId, subjectName and obtainedMarks',
      });
    }

    if (!isValidObjectId(studentId)) {
      return res.status(400).json({ success: false, message: `Invalid studentId: ${studentId}` });
    }

    if (!subjectMax.has(subjectName)) {
      return res.status(400).json({
        success: false,
        message: `Subject "${subjectName}" is not part of examination "${examination.examinationName}"`,
      });
    }

    const maximumMarks = subjectMax.get(subjectName);
    const obtained = Number(obtainedMarks);

    if (!Number.isFinite(obtained) || obtained < 0) {
      return res.status(400).json({ success: false, message: `Obtained marks for "${subjectName}" cannot be negative` });
    }
    if (obtained > maximumMarks) {
      return res.status(400).json({
        success: false,
        message: `Obtained marks for "${subjectName}" cannot exceed the maximum of ${maximumMarks}`,
      });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(400).json({ success: false, message: `Student not found: ${studentId}` });
    }
    if (student.isArchived) {
      return res.status(400).json({ success: false, message: `Student ${student.rollNumber} is archived` });
    }
    if (
      student.branchId.toString() !== examination.branchId.toString() ||
      student.academicYear !== examination.academicYear ||
      student.section !== examination.section
    ) {
      return res.status(400).json({
        success: false,
        message: `Student ${student.rollNumber} does not belong to this examination's branch/year/section`,
      });
    }

    await Result.updateOne(
      { examinationId: examination._id, studentId: student._id, subjectName },
      { $set: { obtainedMarks: obtained, maximumMarks } },
      { upsert: true }
    );
    saved += 1;
  }

  res.json({ success: true, message: `Saved ${saved} result record(s)`, saved });
});

// PUT /api/results/:id
const updateResult = asyncHandler(async (req, res) => {
  const { obtainedMarks } = req.body || {};

  if (obtainedMarks === undefined || obtainedMarks === null || obtainedMarks === '') {
    return res.status(400).json({ success: false, message: 'obtainedMarks is required' });
  }

  const result = await Result.findById(req.params.id);
  if (!result) {
    return res.status(404).json({ success: false, message: 'Result not found' });
  }

  const examination = await Examination.findById(result.examinationId);
  const subject = examination ? examination.subjects.find((s) => s.subjectName === result.subjectName) : null;
  const maximumMarks = subject ? subject.maximumMarks : result.maximumMarks;

  const obtained = Number(obtainedMarks);
  if (!Number.isFinite(obtained) || obtained < 0) {
    return res.status(400).json({ success: false, message: 'Obtained marks cannot be negative' });
  }
  if (obtained > maximumMarks) {
    return res.status(400).json({ success: false, message: `Obtained marks cannot exceed the maximum of ${maximumMarks}` });
  }

  result.obtainedMarks = obtained;
  result.maximumMarks = maximumMarks;
  await result.save();

  res.json({ success: true, message: 'Result updated successfully', result });
});

// GET /api/results/performance-report?examinationId=&branchId=&academicYear=&section=
// Aggregates cohort performance metrics from live MongoDB Result documents.
const performanceReport = asyncHandler(async (req, res) => {
  const { examinationId, branchId, academicYear, section } = req.query;

  const resultFilter = {};
  if (examinationId) {
    if (!isValidObjectId(examinationId)) {
      return res.status(400).json({ success: false, message: 'Invalid examinationId format' });
    }
    resultFilter.examinationId = examinationId;
  } else if (branchId || academicYear || section) {
    const examFilter = {};
    if (branchId) {
      if (!isValidObjectId(branchId)) {
        return res.status(400).json({ success: false, message: 'Invalid branchId format' });
      }
      examFilter.branchId = branchId;
    }
    if (academicYear) examFilter.academicYear = academicYear;
    if (section) examFilter.section = section;
    const exams = await Examination.find(examFilter).select('_id').lean();
    resultFilter.examinationId = { $in: exams.map((e) => e._id) };
  }

  const results = await Result.find(resultFilter)
    .populate('studentId', 'fullName rollNumber academicYear section isArchived')
    .populate('examinationId', 'examinationName examinationType status')
    .lean();

  const byStudent = new Map();
  for (const r of results) {
    if (!r.studentId || r.studentId.isArchived) continue;
    const sid = r.studentId._id.toString();
    if (!byStudent.has(sid)) {
      byStudent.set(sid, {
        student: r.studentId,
        totalObtained: 0,
        totalMaximum: 0,
        subjectsCount: 0,
        examIds: new Set(),
      });
    }
    const bucket = byStudent.get(sid);
    bucket.totalObtained += Number(r.obtainedMarks || 0);
    bucket.totalMaximum += Number(r.maximumMarks || 0);
    bucket.subjectsCount += 1;
    if (r.examinationId) bucket.examIds.add(r.examinationId._id.toString());
  }

  const students = Array.from(byStudent.values())
    .map((b) => {
      const percentage =
        b.totalMaximum === 0 ? 0 : Math.round((b.totalObtained / b.totalMaximum) * 10000) / 100;
      const grade = calculateGrade(percentage);
      return {
        student: b.student,
        totalObtained: b.totalObtained,
        totalMaximum: b.totalMaximum,
        examsCount: b.examIds.size,
        subjectsCount: b.subjectsCount,
        percentage,
        grade,
        passed: percentage >= 35,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);

  const gradeDistributionMap = new Map();
  for (const grade of ['A+', 'A', 'B', 'C', 'D', 'F']) {
    gradeDistributionMap.set(grade, 0);
  }
  for (const s of students) {
    gradeDistributionMap.set(s.grade, (gradeDistributionMap.get(s.grade) || 0) + 1);
  }

  const count = students.length;
  const averagePercentage =
    count === 0 ? 0 : Math.round((students.reduce((sum, s) => sum + s.percentage, 0) / count) * 100) / 100;
  const highestPercentage = count === 0 ? 0 : students[0].percentage;
  const lowestPercentage = count === 0 ? 0 : students[count - 1].percentage;
  const passCount = students.filter((s) => s.passed).length;
  const passRate = count === 0 ? 0 : Math.round((passCount / count) * 10000) / 100;

  res.json({
    success: true,
    summary: {
      totalStudents: count,
      averagePercentage,
      highestPercentage,
      lowestPercentage,
      passCount,
      passRate,
    },
    gradeDistribution: Array.from(gradeDistributionMap.entries()).map(([grade, total]) => ({ grade, count: total })),
    students,
  });
});

module.exports = { listResults, getResult, performanceReport, bulkSaveResults, updateResult };
