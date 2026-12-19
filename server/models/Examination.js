const mongoose = require('mongoose');

const EXAMINATION_TYPES = [
  'Unit Test 1',
  'Unit Test 2',
  'Mid Examination',
  'Semester Examination',
  'Final Examination',
];

/**
 * Examinations collection — an exam targets one branch/year/section cohort
 * and carries its own subject list, each subject with a maximum mark value.
 * Status controls visibility: students only ever see "Published" exams.
 */
const examinationSchema = new mongoose.Schema(
  {
    examinationName: {
      type: String,
      required: [true, 'Examination name is required'],
      trim: true,
      maxlength: [120, 'Examination name cannot exceed 120 characters'],
    },
    examinationType: {
      type: String,
      enum: { values: EXAMINATION_TYPES, message: 'Invalid examination type' },
      required: [true, 'Examination type is required'],
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required'],
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
    },
    subjects: {
      type: [
        {
          subjectName: { type: String, required: true, trim: true },
          maximumMarks: { type: Number, required: true, min: [1, 'Maximum marks must be at least 1'] },
        },
      ],
      required: [true, 'At least one subject is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one subject is required',
      },
    },
    examinationDate: {
      type: Date,
      required: [true, 'Examination date is required'],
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
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Created by is required'],
    },
  },
  { timestamps: true }
);

examinationSchema.index({ branchId: 1, academicYear: 1, section: 1 });
examinationSchema.index({ status: 1 });
examinationSchema.index({ examinationDate: -1 });

module.exports = mongoose.model('Examination', examinationSchema);
module.exports.EXAMINATION_TYPES = EXAMINATION_TYPES;
