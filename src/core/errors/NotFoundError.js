const ApplicationError = require('./ApplicationError');

/**
 * Error for resources that cannot be found
 */
class NotFoundError extends ApplicationError {
  /**
   * Create a new NotFoundError
   * @param {string} message - Error message
   * @param {string} resource - The resource type that was not found
   * @param {string|number} identifier - The identifier that was searched for
   */
  constructor(message = 'Resource not found', resource = null, identifier = null) {
    super(message, 404, { resource, identifier });
  }
}

module.exports = NotFoundError; 