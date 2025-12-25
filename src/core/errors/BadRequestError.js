const ApplicationError = require('./ApplicationError');

/**
 * Error for invalid requests
 */
class BadRequestError extends ApplicationError {
  /**
   * Create a new BadRequestError
   * @param {string} message - Error message
   * @param {Object} details - Additional details about what went wrong
   */
  constructor(message = 'Bad request', details = null) {
    super(message, 400, { details });
  }
}

module.exports = BadRequestError; 