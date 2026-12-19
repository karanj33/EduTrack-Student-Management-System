/**
 * Centralized error handling.
 * - 404 for unmatched routes
 * - Mongoose validation errors -> 400 with field messages
 * - Duplicate key errors (unique indexes) -> 400 with a friendly message
 * - Cast errors (malformed ObjectIds) -> 400
 * - Any other error -> its statusCode or 500 (message hidden in production)
 */
const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Internal server error';

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // Duplicate key error (unique index violation)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyPattern || err.keyValue || {}).join(', ') || 'field';
    message = `A record with this ${field} already exists. Please use a different value.`;
  }

  // Malformed ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // JWT errors (should normally be caught in authMiddleware)
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Not authorized, token is invalid or expired';
  }

  res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'production' && statusCode === 500 ? 'Internal server error' : message,
  });
};

module.exports = { notFound, errorHandler };
