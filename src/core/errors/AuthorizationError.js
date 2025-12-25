/**
 * Custom error class for authorization errors
 * Used when a user tries to access an operation they don't have permission for
 */
class AuthorizationError extends Error {
  /**
   * Create a new authorization error
   * @param {string} message - Error message
   * @param {string} operation - The operation that was attempted (optional)
   * @param {string|string[]} requiredRoles - The roles that are required (optional)
   */
  constructor(message, operation = null, requiredRoles = null) {
    super(message || 'You are not authorized to perform this operation');
    this.name = 'AuthorizationError';
    this.statusCode = 403;
    this.operation = operation;
    this.requiredRoles = requiredRoles;
  }
}

module.exports = AuthorizationError; 