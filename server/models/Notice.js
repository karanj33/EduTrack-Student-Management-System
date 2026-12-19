const mongoose = require('mongoose');

const PRIORITIES = ['Normal', 'Important', 'Urgent'];
const TARGET_TYPES = ['all', 'branch', 'year', 'section', 'combined'];

/**
 * Notices collection — announcements targeted at all students or at a
 * specific cohort (branch / academic year / section / combined).
 * Only "Published" notices that have not expired are visible to students.
 */
const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Notice title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Notice description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: 'Invalid priority' },
      default: 'Normal',
    },
    targetType: {
      type: String,
      enum: { values: TARGET_TYPES, message: 'Invalid target type' },
      default: 'all',
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
    },
    academicYear: {
      type: String,
      default: null,
    },
    section: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['Draft', 'Published'],
      default: 'Draft',
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Created by is required'],
    },
  },
  { timestamps: true }
);

noticeSchema.index({ status: 1, publishedAt: -1 });
noticeSchema.index({ targetType: 1, branchId: 1 });

module.exports = mongoose.model('Notice', noticeSchema);
module.exports.PRIORITIES = PRIORITIES;
module.exports.TARGET_TYPES = TARGET_TYPES;
