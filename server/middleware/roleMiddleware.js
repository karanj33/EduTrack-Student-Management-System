/**
 * Role-based authorization. Use after `protect`:
 *   router.get('/teachers', protect, authorize('teacher'), handler)
 *
 * req.user.role always comes from the database (see authMiddleware).
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. This resource requires the ${roles.join(' or ')} role.`,
    });
  }

  if (req.user.mustChangePassword) {
    return res.status(403).json({
      success: false,
      code: 'PASSWORD_CHANGE_REQUIRED',
      message: 'Change your temporary password before continuing.',
    });
  }

  next();
};

module.exports = { authorize };
