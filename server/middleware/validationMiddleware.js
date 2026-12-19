const { isValidObjectId } = require('../utils/validate');

/**
 * Rejects requests whose route parameter is not a valid MongoDB ObjectId.
 * Usage: router.get('/:id', validateObjectId('id'), handler)
 */
const validateObjectId = (param = 'id') => (req, res, next) => {
  if (!isValidObjectId(req.params[param])) {
    return res.status(400).json({ success: false, message: `Invalid ${param} format` });
  }
  next();
};

/**
 * Rejects requests missing required body fields.
 * Usage: router.post('/', requireFields('branchName', 'branchCode'), handler)
 */
const requireFields = (...fields) => (req, res, next) => {
  const missing = fields.filter((f) => req.body[f] === undefined || req.body[f] === null || String(req.body[f]).trim() === '');
  if (missing.length > 0) {
    return res.status(400).json({ success: false, message: `Missing required field(s): ${missing.join(', ')}` });
  }
  next();
};

module.exports = { validateObjectId, requireFields };
