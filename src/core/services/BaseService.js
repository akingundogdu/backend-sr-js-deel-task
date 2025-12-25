const { 
  NotFoundError, 
  ValidationError, 
  AuthorizationError, 
  ConflictError,
  BadRequestError
} = require('../errors');

/**
 * Base service class that all services should extend
 * Provides common business logic functionality
 */
class BaseService {
  constructor(repository) {
    this.repository = repository;
  }

  /**
   * Create a NotFoundError
   * @param {String} message - Error message
   * @param {String} resource - Resource type
   * @param {String|Number} identifier - Resource identifier
   * @returns {NotFoundError} - NotFoundError
   */
  createNotFoundError(message, resource = null, identifier = null) {
    return new NotFoundError(message, resource, identifier);
  }

  /**
   * Create a ValidationError
   * @param {String} message - Error message
   * @param {Object} validationErrors - Validation errors
   * @returns {ValidationError} - ValidationError
   */
  createValidationError(message, validationErrors = null) {
    return new ValidationError(message, validationErrors);
  }

  /**
   * Create an AuthorizationError
   * @param {String} message - Error message
   * @param {String} reason - Reason for authorization failure
   * @returns {AuthorizationError} - AuthorizationError
   */
  createAuthorizationError(message, reason = null) {
    return new AuthorizationError(message, reason);
  }

  /**
   * Create a ConflictError
   * @param {String} message - Error message
   * @param {String} resource - Resource type
   * @param {Object} conflictDetails - Details about the conflict
   * @returns {ConflictError} - ConflictError
   */
  createConflictError(message, resource = null, conflictDetails = null) {
    return new ConflictError(message, resource, conflictDetails);
  }

  /**
   * Create a BadRequestError
   * @param {String} message - Error message
   * @param {Object} details - Additional details
   * @returns {BadRequestError} - BadRequestError
   */
  createBadRequestError(message, details = null) {
    return new BadRequestError(message, details);
  }
}

module.exports = BaseService; 