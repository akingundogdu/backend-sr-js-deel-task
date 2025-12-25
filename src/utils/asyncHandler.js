/**
 * Wraps an async controller function to automatically catch errors
 * and pass them to Express error middleware
 * 
 * @param {Function} fn - Async controller function to wrap
 * @returns {Function} Wrapped function that catches errors
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler; 