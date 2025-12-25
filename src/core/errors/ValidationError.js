const ApplicationError = require('./ApplicationError');

/**
 * Error for validation failures
 */
class ValidationError extends ApplicationError {
  /**
   * Create a new ValidationError
   * @param {string} message - Error message
   * @param {Object} validationErrors - Detailed validation error objects
   */
  constructor(message = 'Validation failed', validationErrors = null) {
    super(message, 400, { validationErrors });
  }
}

module.exports = ValidationError; 