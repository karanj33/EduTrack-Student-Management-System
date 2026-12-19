const Examination = require('../models/Examination');
const Branch = require('../models/Branch');
const Result = require('../models/Result');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegExp, isValidObjectId } = require('../utils/validate');

/** Validates a subjects array: non-empty, unique names, positive max marks. */
const validateSubjects = (subjects) => {
  if (!Array.isArray(subjects) || subjects.length === 0) {
    return 'At least one subject is required';
  }
  const names = new Set();
  for (const subject of subjects) {
    if (!subject.subjectName || String(subject.subjectName).trim() === '') {
      return 'Every subject must have a name';
    }
    const max = Number(subject.maximumMarks);
    if (!Number.isFinite(max) || max <= 0) {
      return `Maximum marks for "${subject.subjectName}" must be greater than 0`;
    }
    const key = String(subject.subjectName).trim().toLowerCase();
    if (names.has(key)) {
      return `Duplicate subject name: "${subject.subjectName}"`;
    }
    names.add(key);
  }
  return null;
};

const normalizeSubjects = (subjects) =>
  subjects.map((s) => ({
    subjectName: String(s.subjectName).trim(),
    maximumMarks: Number(s.maximumMarks),
  }));

// GET /api/examinations?branchId=&academicYear=&section=&status=&search=
const listExaminations = asyncHandler(async (req, res) => {
  const { branchId, academicYear, section, status, search } = req.query;
  const filter = {};

  if (branchId) filter.branchId = branchId;
  if (academicYear) filter.academicYear = academicYear;
  if (section) filter.section = section;
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ examinationName: rx }, { examinationType: rx }];
  }

  const examinations = await Examination.find(filter)
    .populate('branchId', 'branchName branchCode')
    .sort({ examinationDate: -1, createdAt: -1 })
    .lean();

  // Attach the number of result records stored per examination.
  const counts = await Result.aggregate([
    { $group: { _id: '$examinationId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  const data = examinations.map((e) => ({ ...e, resultCount: countMap.get(e._id.toString()) || 0 }));

  res.json({ success: true, count: data.length, examinations: data });
});

// GET /api/examinations/:id
const getExamination = asyncHandler(async (req, res) => {
  const examination = await Examination.findById(req.params.id)
    .populate('branchId')
    .populate('createdBy', 'name email');
  if (!examination) {
    return res.status(404).json({ success: false, message: 'Examination not found' });
  }
  res.json({ success: true, examination });
});

// POST /api/examinations
const createExamination = asyncHandler(async (req, res) => {
  const { examinationName, examinationType, branchId, academicYear, section, subjects, examinationDate } =
    req.body || {};

  if (!examinationName || !examinationType || !branchId || !academicYear || !section || !examinationDate) {
    return res.status(400).json({
      success: false,
      message: 'Examination name, type, branch, academic year, section and date are required',
    });
  }

  if (!isValidObjectId(branchId)) {
    return res.status(400).json({ success: false, message: 'Invalid branchId format' });
  }

  const branch = await Branch.findById(branchId);
  if (!branch) {
    return res.status(400).json({ success: false, message: 'Selected branch does not exist' });
  }

  const subjectError = validateSubjects(subjects);
  if (subjectError) {
    return res.status(400).json({ success: false, message: subjectError });
  }

  const examination = await Examination.create({
    examinationName: String(examinationName).trim(),
    examinationType,
    branchId: branch._id,
    academicYear,
    section,
    subjects: normalizeSubjects(subjects),
    examinationDate,
    status: 'Draft',
    createdBy: req.user._id,
  });

  const populated = await examination.populate('branchId', 'branchName branchCode');
  res.status(201).json({ success: true, message: 'Examination created successfully', examination: populated });
});

// PUT /api/examinations/:id
const updateExamination = asyncHandler(async (req, res) => {
  const examination = await Examination.findById(req.params.id);
  if (!examination) {
    return res.status(404).json({ success: false, message: 'Examination not found' });
  }

  const { examinationName, examinationType, branchId, academicYear, section, subjects, examinationDate } =
    req.body || {};

  if (branchId) {
    if (!isValidObjectId(branchId)) {
      return res.status(400).json({ success: false, message: 'Invalid branchId format' });
    }
    const branch = await Branch.findById(branchId);
    if (!branch) {
      return res.status(400).json({ success: false, message: 'Selected branch does not exist' });
    }
    examination.branchId = branch._id;
  }

  if (examinationName) examination.examinationName = String(examinationName).trim();
  if (examinationType) examination.examinationType = examinationType;
  if (academicYear) examination.academicYear = academicYear;
  if (section) examination.section = section;
  if (examinationDate) examination.examinationDate = examinationDate;

  if (subjects) {
    const subjectError = validateSubjects(subjects);
    if (subjectError) {
      return res.status(400).json({ success: false, message: subjectError });
    }
    examination.subjects = normalizeSubjects(subjects);
    // Remove results for subjects that no longer exist in this examination.
    const validNames = examination.subjects.map((s) => s.subjectName);
    await Result.deleteMany({ examinationId: examination._id, subjectName: { $nin: validNames } });
  }

  await examination.save();
  const populated = await examination.populate('branchId', 'branchName branchCode');
  res.json({ success: true, message: 'Examination updated successfully', examination: populated });
});

// DELETE /api/examinations/:id
// Results belonging to the examination are deleted with it (documented
// behavior) so no orphaned marks remain.
const deleteExamination = asyncHandler(async (req, res) => {
  const examination = await Examination.findById(req.params.id);
  if (!examination) {
    return res.status(404).json({ success: false, message: 'Examination not found' });
  }

  await Result.deleteMany({ examinationId: examination._id });
  await examination.deleteOne();

  res.json({ success: true, message: `Examination "${examination.examinationName}" and its results deleted` });
});

// PATCH /api/examinations/:id/publish
// Body may contain { status: "Published" | "Draft" }; without a body the
// status is toggled. Students only ever see Published examinations.
const publishExamination = asyncHandler(async (req, res) => {
  const examination = await Examination.findById(req.params.id);
  if (!examination) {
    return res.status(404).json({ success: false, message: 'Examination not found' });
  }

  const requested = req.body && req.body.status;
  if (requested && !['Draft', 'Published'].includes(requested)) {
    return res.status(400).json({ success: false, message: 'Status must be Draft or Published' });
  }

  const nextStatus = requested || (examination.status === 'Published' ? 'Draft' : 'Published');
  examination.status = nextStatus;
  examination.publishedAt = nextStatus === 'Published' ? new Date() : null;
  await examination.save();

  res.json({
    success: true,
    message: nextStatus === 'Published' ? 'Examination results published' : 'Examination unpublished (back to Draft)',
    examination,
  });
});

module.exports = { listExaminations, getExamination, createExamination, updateExamination, deleteExamination, publishExamination };
