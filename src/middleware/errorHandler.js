const Logger = require('../core/logger');
const ResponseContract = require('../core/common/ResponseContract');
const { ApplicationError } = require('../core/errors');

/**
 * Central error handling middleware
 * This should be registered last in the middleware chain
 * 
 * @param {Error} err - The error that occurred
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const errorHandler = (err, req, res, next) => {
  // Skip if headers already sent
  if (res.headersSent) {
    return next(err);
  }

  // Log error with request info for debugging
  const logContext = {
    requestId: req.id,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userId: req.user?.id // If user is authenticated
  };
  
  // Log with appropriate level based on error type
  if (err instanceof ApplicationError && err.statusCode < 500) {
    Logger.warn(err, logContext);
  } else {
    Logger.error(err, logContext);
  }

  // Handle different types of errors
  if (err instanceof ApplicationError) {
    // For our custom application errors, use the statusCode and metadata from the error
    return ResponseContract.send(
      res, 
      ResponseContract.error(
        err.message, 
        err.statusCode, 
        err.metadata
      )
    );
  }

  // Handle Sequelize errors
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    return ResponseContract.send(
      res,
      ResponseContract.validationError(
        'Database validation error',
        err.errors.map(e => ({ field: e.path, message: e.message }))
      )
    );
  }

  // Handle JSON syntax errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return ResponseContract.send(
      res,
      ResponseContract.badRequest('Invalid JSON in request body')
    );
  }

  // Handle Zod validation errors if using Zod
  if (err.name === 'ZodError') {
    return ResponseContract.send(
      res,
      ResponseContract.validationError(
        'Validation error',
        err.errors
      )
    );
  }

  // For production, don't leak error details in response
  const isProduction = process.env.NODE_ENV === 'production';
  const errorMessage = isProduction ? 'Internal server error' : err.message;
  const errorDetails = isProduction ? null : {
    name: err.name,
    stack: err.stack
  };

  // Default to 500 Internal Server Error for unhandled errors
  return ResponseContract.send(
    res,
    ResponseContract.error(errorMessage, 500, errorDetails)
  );
};

module.exports = errorHandler; 