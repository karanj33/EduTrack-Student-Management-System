const mongoose = require('mongoose');

const ACADEMIC_YEARS = ['First Year', 'Second Year', 'Third Year', 'Fourth Year'];
const SECTIONS = ['A', 'B', 'C'];
const GENDERS = ['Male', 'Female', 'Other'];

/**
 * Students collection — academic profile records.
 * Each student is linked to exactly one login account via userId.
 * Deletion is a soft delete (isArchived) so historical attendance and
 * examination records are never destroyed.
 */
const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Linked user account is required'],
      unique: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [20, 'Roll number cannot exceed 20 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[+]?[0-9\s-]{7,20}$/, 'Please provide a valid phone number'],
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
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    gender: {
      type: String,
      enum: { values: GENDERS, message: 'Invalid gender' },
      required: [true, 'Gender is required'],
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Address cannot exceed 500 characters'],
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

studentSchema.index({ branchId: 1, academicYear: 1, section: 1 });
studentSchema.index({ isArchived: 1 });
studentSchema.index({ fullName: 1 });

module.exports = mongoose.model('Student', studentSchema);
module.exports.ACADEMIC_YEARS = ACADEMIC_YEARS;
module.exports.SECTIONS = SECTIONS;
module.exports.GENDERS = GENDERS;
