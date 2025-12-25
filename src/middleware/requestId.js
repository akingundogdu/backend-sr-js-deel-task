const crypto = require('crypto');

/**
 * Middleware to generate a unique request ID for each incoming request
 * This helps with tracking errors and request flows in logs
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const requestId = (req, res, next) => {
  // Generate a random ID or use one from headers if provided (for request tracing)
  req.id = req.headers['x-request-id'] || crypto.randomUUID();
  
  // Add the ID to the response headers for client-side tracking
  res.setHeader('X-Request-ID', req.id);
  
  next();
};

module.exports = requestId; 