const mongoose = require('mongoose');
const { ACADEMIC_YEARS, SECTIONS } = require('./Student');

const CLASS_TYPES = ['In-Person', 'Online'];
const CLASS_STATUSES = ['Scheduled', 'Completed', 'Cancelled'];

/**
 * ClassSchedules collection — timetable entries and online live-class
 * scheduling (meeting links to external conferencing platforms such as
 * Google Meet, Zoom, or Microsoft Teams).
 */
const classScheduleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Class title is required'],
      trim: true,
      maxlength: [140, 'Class title cannot exceed 140 characters'],
    },
    subjectName: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: [100, 'Subject name cannot exceed 100 characters'],
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
    academicYear: {
      type: String,
      enum: { values: ACADEMIC_YEARS, message: 'Invalid academic year' },
      required: [true, 'Academic year is required'],
    },
    section: {
      type: String,
      enum: { values: SECTIONS, message: 'Invalid section' },
      required: [true, 'Section is required'],
    },
    classType: {
      type: String,
      enum: { values: CLASS_TYPES, message: 'Class type must be In-Person or Online' },
      default: 'In-Person',
    },
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must be in HH:MM format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'End time must be in HH:MM format'],
    },
    room: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Room cannot exceed 80 characters'],
    },
    meetingLink: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Meeting link cannot exceed 500 characters'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [600, 'Notes cannot exceed 600 characters'],
    },
    status: {
      type: String,
      enum: { values: CLASS_STATUSES, message: 'Invalid class status' },
      default: 'Scheduled',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Created by is required'],
    },
  },
  { timestamps: true }
);

classScheduleSchema.index({ branchId: 1, academicYear: 1, section: 1, scheduledDate: 1 });
classScheduleSchema.index({ status: 1, scheduledDate: 1 });

module.exports = mongoose.model('ClassSchedule', classScheduleSchema);
module.exports.CLASS_TYPES = CLASS_TYPES;
module.exports.CLASS_STATUSES = CLASS_STATUSES;
