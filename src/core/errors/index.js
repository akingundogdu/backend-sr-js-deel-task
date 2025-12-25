/**
 * Export all error types from a single file
 */
module.exports = {
  ApplicationError: require('./ApplicationError'),
  ValidationError: require('./ValidationError'),
  NotFoundError: require('./NotFoundError'),
  AuthorizationError: require('./AuthorizationError'),
  AuthenticationError: require('./AuthenticationError'),
  BadRequestError: require('./BadRequestError'),
  ConflictError: require('./ConflictError')
}; 