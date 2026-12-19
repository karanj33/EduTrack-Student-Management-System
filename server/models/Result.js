const mongoose = require('mongoose');

/**
 * Results collection — subject-wise marks for one student in one examination.
 * The unique compound index on { examinationId, studentId, subjectName }
 * prevents duplicate student-subject-examination records; saving marks
 * again updates the existing record.
 */
const resultSchema = new mongoose.Schema(
  {
    examinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Examination',
      required: [true, 'Examination is required'],
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student is required'],
    },
    subjectName: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
    },
    obtainedMarks: {
      type: Number,
      required: [true, 'Obtained marks are required'],
      min: [0, 'Obtained marks cannot be negative'],
    },
    maximumMarks: {
      type: Number,
      required: [true, 'Maximum marks are required'],
      min: [1, 'Maximum marks must be at least 1'],
    },
  },
  { timestamps: true }
);

resultSchema.index({ examinationId: 1, studentId: 1, subjectName: 1 }, { unique: true });
resultSchema.index({ studentId: 1, examinationId: 1 });

module.exports = mongoose.model('Result', resultSchema);
