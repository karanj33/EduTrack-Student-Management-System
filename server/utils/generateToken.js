const jwt = require('jsonwebtoken');

/**
 * Generates a signed JWT access token for an authenticated user.
 * The role is embedded for convenience, but the backend always re-reads
 * the authoritative role from the database (see authMiddleware).
 */
const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId.toString(), role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

module.exports = generateToken;
