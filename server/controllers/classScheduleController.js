const ClassSchedule = require('../models/ClassSchedule');
const { CLASS_TYPES, CLASS_STATUSES } = require('../models/ClassSchedule');
const Branch = require('../models/Branch');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegExp, isValidObjectId, normalizeToDay } = require('../utils/validate');

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isValidHttpUrl = (value) => {
  if (!value) return false;
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const validateTimes = (startTime, endTime) => {
  if (!TIME_RE.test(String(startTime || '')) || !TIME_RE.test(String(endTime || ''))) {
    return 'Start time and end time must use HH:MM (24-hour) format';
  }
  if (String(endTime) <= String(startTime)) {
    return 'End time must be after start time';
  }
  return null;
};

// GET /api/classes?branchId=&academicYear=&section=&classType=&status=&search=&upcoming=
const listClasses = asyncHandler(async (req, res) => {
  const { branchId, academicYear, section, classType, status, search, upcoming } = req.query;
  const filter = {};

  if (branchId) {
    if (!isValidObjectId(branchId)) {
      return res.status(400).json({ success: false, message: 'Invalid branchId format' });
    }
    filter.branchId = branchId;
  }
  if (academicYear) filter.academicYear = academicYear;
  if (section) filter.section = section;
  if (classType) filter.classType = classType;
  if (status) filter.status = status;

  if (upcoming === 'true') {
    const today = normalizeToDay(new Date());
    filter.scheduledDate = { $gte: today };
    if (!status) filter.status = 'Scheduled';
  }

  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ title: rx }, { subjectName: rx }, { room: rx }];
  }

  const classes = await ClassSchedule.find(filter)
    .populate('branchId', 'branchName branchCode')
    .populate('createdBy', 'name email')
    .sort({ scheduledDate: 1, startTime: 1 });

  res.json({ success: true, count: classes.length, classes });
});

// GET /api/classes/:id
const getClass = asyncHandler(async (req, res) => {
  const item = await ClassSchedule.findById(req.params.id)
    .populate('branchId', 'branchName branchCode')
    .populate('createdBy', 'name email');
  if (!item) {
    return res.status(404).json({ success: false, message: 'Class schedule not found' });
  }
  res.json({ success: true, classSchedule: item });
});

// POST /api/classes
const createClass = asyncHandler(async (req, res) => {
  const {
    title,
    subjectName,
    branchId,
    academicYear,
    section,
    classType = 'In-Person',
    scheduledDate,
    startTime,
    endTime,
    room,
    meetingLink,
    notes,
  } = req.body || {};

  if (!title || !subjectName || !branchId || !academicYear || !section || !scheduledDate || !startTime || !endTime) {
    return res.status(400).json({
      success: false,
      message: 'Title, subject, branch, academic year, section, date, start time and end time are required',
    });
  }

  if (!isValidObjectId(branchId)) {
    return res.status(400).json({ success: false, message: 'Invalid branchId format' });
  }
  const branch = await Branch.findById(branchId);
  if (!branch) {
    return res.status(400).json({ success: false, message: 'Selected branch does not exist' });
  }

  if (!CLASS_TYPES.includes(classType)) {
    return res.status(400).json({ success: false, message: 'Class type must be In-Person or Online' });
  }

  const day = normalizeToDay(scheduledDate);
  if (!day) {
    return res.status(400).json({ success: false, message: 'Invalid scheduled date' });
  }

  const timeError = validateTimes(startTime, endTime);
  if (timeError) {
    return res.status(400).json({ success: false, message: timeError });
  }

  const cleanLink = meetingLink ? String(meetingLink).trim() : '';
  if (classType === 'Online' && !isValidHttpUrl(cleanLink)) {
    return res.status(400).json({
      success: false,
      message: 'A valid meeting link (starting with http:// or https://) is required for online classes',
    });
  }
  if (cleanLink && !isValidHttpUrl(cleanLink)) {
    return res.status(400).json({
      success: false,
      message: 'Meeting link must start with http:// or https://',
    });
  }

  const created = await ClassSchedule.create({
    title: String(title).trim(),
    subjectName: String(subjectName).trim(),
    branchId: branch._id,
    academicYear,
    section,
    classType,
    scheduledDate: day,
    startTime: String(startTime).trim(),
    endTime: String(endTime).trim(),
    room: classType === 'In-Person' && room ? String(room).trim() : '',
    meetingLink: classType === 'Online' ? cleanLink : '',
    notes: notes ? String(notes).trim() : '',
    status: 'Scheduled',
    createdBy: req.user._id,
  });

  const populated = await created.populate('branchId', 'branchName branchCode');
  res.status(201).json({ success: true, message: 'Class scheduled successfully', classSchedule: populated });
});

// PUT /api/classes/:id
const updateClass = asyncHandler(async (req, res) => {
  const item = await ClassSchedule.findById(req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Class schedule not found' });
  }

  const {
    title,
    subjectName,
    branchId,
    academicYear,
    section,
    classType,
    scheduledDate,
    startTime,
    endTime,
    room,
    meetingLink,
    notes,
    status,
  } = req.body || {};

  if (branchId) {
    if (!isValidObjectId(branchId)) {
      return res.status(400).json({ success: false, message: 'Invalid branchId format' });
    }
    const branch = await Branch.findById(branchId);
    if (!branch) {
      return res.status(400).json({ success: false, message: 'Selected branch does not exist' });
    }
    item.branchId = branch._id;
  }

  const nextType = classType || item.classType;
  if (!CLASS_TYPES.includes(nextType)) {
    return res.status(400).json({ success: false, message: 'Class type must be In-Person or Online' });
  }

  const nextStart = startTime !== undefined ? startTime : item.startTime;
  const nextEnd = endTime !== undefined ? endTime : item.endTime;
  const timeError = validateTimes(nextStart, nextEnd);
  if (timeError) {
    return res.status(400).json({ success: false, message: timeError });
  }

  if (scheduledDate !== undefined) {
    const day = normalizeToDay(scheduledDate);
    if (!day) {
      return res.status(400).json({ success: false, message: 'Invalid scheduled date' });
    }
    item.scheduledDate = day;
  }

  const nextLink = meetingLink !== undefined ? String(meetingLink).trim() : item.meetingLink;
  if (nextType === 'Online' && !isValidHttpUrl(nextLink)) {
    return res.status(400).json({
      success: false,
      message: 'A valid meeting link (starting with http:// or https://) is required for online classes',
    });
  }
  if (nextType === 'Online' && nextLink && !isValidHttpUrl(nextLink)) {
    return res.status(400).json({
      success: false,
      message: 'Meeting link must start with http:// or https://',
    });
  }

  if (status !== undefined) {
    if (!CLASS_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid class status' });
    }
    item.status = status;
  }

  if (title !== undefined) item.title = String(title).trim();
  if (subjectName !== undefined) item.subjectName = String(subjectName).trim();
  if (academicYear !== undefined) item.academicYear = academicYear;
  if (section !== undefined) item.section = section;
  item.classType = nextType;
  item.startTime = String(nextStart).trim();
  item.endTime = String(nextEnd).trim();
  item.room = nextType === 'In-Person' ? String(room !== undefined ? room : item.room).trim() : '';
  item.meetingLink = nextType === 'Online' ? nextLink : '';
  if (notes !== undefined) item.notes = String(notes).trim();

  await item.save();
  const populated = await item.populate('branchId', 'branchName branchCode');
  res.json({ success: true, message: 'Class schedule updated successfully', classSchedule: populated });
});

// DELETE /api/classes/:id
const deleteClass = asyncHandler(async (req, res) => {
  const item = await ClassSchedule.findById(req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Class schedule not found' });
  }
  await item.deleteOne();
  res.json({ success: true, message: `Class "${item.title}" deleted successfully` });
});

module.exports = { listClasses, getClass, createClass, updateClass, deleteClass };
