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
  next();
};

module.exports = { authorize };
