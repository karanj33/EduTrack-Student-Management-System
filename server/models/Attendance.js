const mongoose = require('mongoose');

/**
 * Attendance collection — one record per student per day.
 * The unique compound index on { studentId, attendanceDate } guarantees
 * a student can never have two records for the same date; re-saving
 * attendance for a day updates the existing record instead.
 */
const attendanceSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student is required'],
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
    attendanceDate: {
      type: Date,
      required: [true, 'Attendance date is required'],
    },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Late', 'Leave'],
      required: [true, 'Status is required'],
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Marked by is required'],
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ studentId: 1, attendanceDate: 1 }, { unique: true });
attendanceSchema.index({ attendanceDate: 1 });
attendanceSchema.index({ branchId: 1, academicYear: 1, section: 1, attendanceDate: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
