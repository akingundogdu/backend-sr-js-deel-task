const ApplicationError = require('./ApplicationError');

/**
 * Error for authentication failures
 */
class AuthenticationError extends ApplicationError {
  /**
   * Create a new AuthenticationError
   * @param {string} message - Error message
   * @param {string} reason - Specific reason for the authentication failure
   */
  constructor(message = 'Authentication required', reason = null) {
    super(message, 401, { reason });
  }
}

module.exports = AuthenticationError; 