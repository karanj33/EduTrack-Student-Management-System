const mongoose = require('mongoose');

/**
 * Branches collection — academic departments (e.g. Computer Science Engineering).
 * branchCode is unique and stored uppercase so "cse" and "CSE" cannot collide.
 */
const branchSchema = new mongoose.Schema(
  {
    branchName: {
      type: String,
      required: [true, 'Branch name is required'],
      trim: true,
      maxlength: [120, 'Branch name cannot exceed 120 characters'],
    },
    branchCode: {
      type: String,
      required: [true, 'Branch code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [20, 'Branch code cannot exceed 20 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
  },
  { timestamps: true }
);

branchSchema.index({ branchName: 1 });

module.exports = mongoose.model('Branch', branchSchema);
