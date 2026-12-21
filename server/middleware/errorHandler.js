import { AppError } from '../utils/validators.js';

/**
 * 404 handler for unmatched API routes.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`
  });
}

/**
 * Centralized Express error-handling middleware.
 * Never exposes internal stack traces or database credentials.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {})
    });
  }

  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      error: 'Invalid JSON payload.'
    });
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      error: details[0] || 'Validation failed.',
      details
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: `Invalid value for ${err.path || 'parameter'}.`
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err?.message || err);
  }

  return res.status(500).json({
    error: 'Internal server error.'
  });
}
