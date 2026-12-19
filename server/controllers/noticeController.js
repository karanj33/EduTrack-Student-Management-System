const Notice = require('../models/Notice');
const Branch = require('../models/Branch');
const Student = require('../models/Student');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegExp, isValidObjectId } = require('../utils/validate');
const { buildStudentNoticeFilter } = require('../utils/noticeUtils');

/** Validates targeting fields against the chosen targetType. */
const validateTargeting = async ({ targetType, branchId, academicYear, section }) => {
  if (targetType === 'all') return null;

  if (['branch', 'combined'].includes(targetType)) {
    if (!branchId) return 'branchId is required for this target type';
    if (!isValidObjectId(branchId)) return 'Invalid branchId format';
    const branch = await Branch.findById(branchId);
    if (!branch) return 'Selected branch does not exist';
  }
  if (['year', 'combined'].includes(targetType) && !academicYear) {
    return 'academicYear is required for this target type';
  }
  if (['section', 'combined'].includes(targetType) && !section) {
    return 'section is required for this target type';
  }
  return null;
};

const normalizeTargeting = ({ targetType, branchId, academicYear, section }) => ({
  targetType: targetType || 'all',
  branchId: ['branch', 'combined'].includes(targetType) ? branchId : null,
  academicYear: ['year', 'combined'].includes(targetType) ? academicYear : null,
  section: ['section', 'combined'].includes(targetType) ? section : null,
});

// GET /api/notices (teacher view: everything)
const listNotices = asyncHandler(async (req, res) => {
  const { status, priority, targetType, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (targetType) filter.targetType = targetType;
  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }

  const notices = await Notice.find(filter)
    .populate('branchId', 'branchName branchCode')
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: notices.length, notices });
});

// GET /api/notices/:id (teacher view)
const getNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id)
    .populate('branchId')
    .populate('createdBy', 'name email');
  if (!notice) {
    return res.status(404).json({ success: false, message: 'Notice not found' });
  }
  res.json({ success: true, notice });
});

// POST /api/notices
const createNotice = asyncHandler(async (req, res) => {
  const { title, description, priority, targetType, branchId, academicYear, section, expiryDate } = req.body || {};

  if (!title || !description) {
    return res.status(400).json({ success: false, message: 'Title and description are required' });
  }

  const targetingError = await validateTargeting({ targetType: targetType || 'all', branchId, academicYear, section });
  if (targetingError) {
    return res.status(400).json({ success: false, message: targetingError });
  }

  const notice = await Notice.create({
    title: String(title).trim(),
    description: String(description).trim(),
    priority: priority || 'Normal',
    ...normalizeTargeting({ targetType: targetType || 'all', branchId, academicYear, section }),
    status: 'Draft',
    expiryDate: expiryDate || null,
    createdBy: req.user._id,
  });

  const populated = await notice.populate('branchId', 'branchName branchCode');
  res.status(201).json({ success: true, message: 'Notice created successfully', notice: populated });
});

// PUT /api/notices/:id
const updateNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return res.status(404).json({ success: false, message: 'Notice not found' });
  }

  const { title, description, priority, targetType, branchId, academicYear, section, expiryDate } = req.body || {};

  const effectiveTargetType = targetType || notice.targetType;
  const targetingError = await validateTargeting({
    targetType: effectiveTargetType,
    branchId: branchId !== undefined ? branchId : notice.branchId,
    academicYear: academicYear !== undefined ? academicYear : notice.academicYear,
    section: section !== undefined ? section : notice.section,
  });
  if (targetingError) {
    return res.status(400).json({ success: false, message: targetingError });
  }

  if (title) notice.title = String(title).trim();
  if (description) notice.description = String(description).trim();
  if (priority) notice.priority = priority;
  if (expiryDate !== undefined) notice.expiryDate = expiryDate || null;

  Object.assign(
    notice,
    normalizeTargeting({
      targetType: effectiveTargetType,
      branchId: branchId !== undefined ? branchId : notice.branchId,
      academicYear: academicYear !== undefined ? academicYear : notice.academicYear,
      section: section !== undefined ? section : notice.section,
    })
  );

  await notice.save();
  const populated = await notice.populate('branchId', 'branchName branchCode');
  res.json({ success: true, message: 'Notice updated successfully', notice: populated });
});

// DELETE /api/notices/:id
const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return res.status(404).json({ success: false, message: 'Notice not found' });
  }
  await notice.deleteOne();
  res.json({ success: true, message: 'Notice deleted successfully' });
});

// PATCH /api/notices/:id/publish
const publishNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return res.status(404).json({ success: false, message: 'Notice not found' });
  }

  const requested = req.body && req.body.status;
  if (requested && !['Draft', 'Published'].includes(requested)) {
    return res.status(400).json({ success: false, message: 'Status must be Draft or Published' });
  }

  const nextStatus = requested || (notice.status === 'Published' ? 'Draft' : 'Published');
  notice.status = nextStatus;
  notice.publishedAt = nextStatus === 'Published' ? new Date() : null;
  await notice.save();

  res.json({
    success: true,
    message: nextStatus === 'Published' ? 'Notice published' : 'Notice unpublished (back to Draft)',
    notice,
  });
});

// GET /api/student/notices — notices relevant to the logged-in student only.
const studentNotices = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student profile not found' });
  }

  const notices = await Notice.find(buildStudentNoticeFilter(student))
    .populate('branchId', 'branchName branchCode')
    .sort({ publishedAt: -1, createdAt: -1 });

  res.json({ success: true, count: notices.length, notices });
});

module.exports = { listNotices, getNotice, createNotice, updateNotice, deleteNotice, publishNotice, studentNotices };
