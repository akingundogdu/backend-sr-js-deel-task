const ApplicationError = require('./ApplicationError');

/**
 * Error for resource conflicts (e.g., duplicate entries)
 */
class ConflictError extends ApplicationError {
  /**
   * Create a new ConflictError
   * @param {string} message - Error message
   * @param {string} resource - The resource type that has a conflict
   * @param {Object} conflictDetails - Details about the conflict
   */
  constructor(message = 'Resource conflict', resource = null, conflictDetails = null) {
    super(message, 409, { resource, conflictDetails });
  }
}

module.exports = ConflictError; 