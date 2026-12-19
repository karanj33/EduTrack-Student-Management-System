const Branch = require('../models/Branch');
const Student = require('../models/Student');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegExp } = require('../utils/validate');

// GET /api/branches?search=
const listBranches = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = {};

  if (search) {
    const rx = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ branchName: rx }, { branchCode: rx }];
  }

  const branches = await Branch.find(filter).sort({ branchName: 1 }).lean();

  // Attach the number of active students per branch.
  const counts = await Student.aggregate([
    { $match: { isArchived: false } },
    { $group: { _id: '$branchId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  const data = branches.map((b) => ({ ...b, studentCount: countMap.get(b._id.toString()) || 0 }));

  res.json({ success: true, count: data.length, branches: data });
});

// GET /api/branches/:id
const getBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return res.status(404).json({ success: false, message: 'Branch not found' });
  }
  const studentCount = await Student.countDocuments({ branchId: branch._id, isArchived: false });
  res.json({ success: true, branch: { ...branch.toObject(), studentCount } });
});

// POST /api/branches
const createBranch = asyncHandler(async (req, res) => {
  const { branchName, branchCode, description } = req.body || {};

  if (!branchName || !branchCode) {
    return res.status(400).json({ success: false, message: 'Branch name and branch code are required' });
  }

  const code = String(branchCode).trim().toUpperCase();
  const existing = await Branch.findOne({ branchCode: code });
  if (existing) {
    return res.status(400).json({ success: false, message: `Branch code "${code}" already exists` });
  }

  const branch = await Branch.create({
    branchName: String(branchName).trim(),
    branchCode: code,
    description: description ? String(description).trim() : '',
  });

  res.status(201).json({ success: true, branch });
});

// PUT /api/branches/:id
const updateBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return res.status(404).json({ success: false, message: 'Branch not found' });
  }

  const { branchName, branchCode, description } = req.body || {};

  if (branchCode) {
    const code = String(branchCode).trim().toUpperCase();
    const duplicate = await Branch.findOne({ branchCode: code, _id: { $ne: branch._id } });
    if (duplicate) {
      return res.status(400).json({ success: false, message: `Branch code "${code}" already exists` });
    }
    branch.branchCode = code;
  }

  if (branchName) branch.branchName = String(branchName).trim();
  if (description !== undefined) branch.description = String(description).trim();

  await branch.save();
  res.json({ success: true, branch });
});

// DELETE /api/branches/:id
const deleteBranch = asyncHandler(async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return res.status(404).json({ success: false, message: 'Branch not found' });
  }

  const activeStudents = await Student.countDocuments({ branchId: branch._id, isArchived: false });
  if (activeStudents > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete branch "${branch.branchName}" because ${activeStudents} active student(s) are assigned to it. Reassign or archive those students first.`,
    });
  }

  await branch.deleteOne();
  res.json({ success: true, message: `Branch "${branch.branchName}" deleted successfully` });
});

module.exports = { listBranches, getBranch, createBranch, updateBranch, deleteBranch };
