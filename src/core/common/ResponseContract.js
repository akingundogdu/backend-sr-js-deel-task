/**
 * ResponseContract class for standardizing API responses
 * Provides methods for generating success and error responses
 */
class ResponseContract {
  /**
   * Generate a success response
   * @param {*} data - The data to include in the response
   * @param {String} message - Optional success message
   * @param {Number} statusCode - HTTP status code (default: 200)
   * @returns {Object} - Standardized success response object
   */
  static success(data = null, message = '', statusCode = 200) {
    return {
      status: statusCode,
      success: true,
      message: message || 'Operation completed successfully',
      data
    };
  }

  /**
   * Generate an error response
   * @param {String} message - Error message
   * @param {Number} statusCode - HTTP status code (default: 500)
   * @param {*} errors - Additional error details
   * @returns {Object} - Standardized error response object
   */
  static error(message, statusCode = 500, errors = null) {
    return {
      status: statusCode,
      success: false,
      message: message || 'An error occurred',
      errors
    };
  }

  /**
   * Generate a not found error response
   * @param {String} message - Error message
   * @param {*} errors - Additional error details
   * @returns {Object} - Standardized not found response object
   */
  static notFound(message = 'Resource not found', errors = null) {
    return this.error(message, 404, errors);
  }

  /**
   * Generate a bad request error response
   * @param {String} message - Error message
   * @param {*} errors - Additional error details
   * @returns {Object} - Standardized bad request response object
   */
  static badRequest(message = 'Bad request', errors = null) {
    return this.error(message, 400, errors);
  }

  /**
   * Generate a validation error response
   * @param {String} message - Error message
   * @param {*} errors - Validation errors
   * @returns {Object} - Standardized validation error response object
   */
  static validationError(message = 'Validation failed', errors = null) {
    return this.error(message, 400, errors);
  }

  /**
   * Generate an unauthorized error response
   * @param {String} message - Error message
   * @param {*} errors - Additional error details
   * @returns {Object} - Standardized unauthorized response object
   */
  static unauthorized(message = 'Authentication required', errors = null) {
    return this.error(message, 401, errors);
  }

  /**
   * Generate a forbidden error response
   * @param {String} message - Error message
   * @param {*} errors - Additional error details
   * @returns {Object} - Standardized forbidden response object
   */
  static forbidden(message = 'Access forbidden', errors = null) {
    return this.error(message, 403, errors);
  }

  /**
   * Generate a method not allowed error response
   * @param {String} message - Error message
   * @param {*} errors - Additional error details
   * @returns {Object} - Standardized method not allowed response object
   */
  static methodNotAllowed(message = 'Method not allowed', errors = null) {
    return this.error(message, 405, errors);
  }

  /**
   * Format the response for sending through Express
   * @param {Object} res - Express response object
   * @param {Object} responseObject - Response object from one of the methods above
   * @returns {Object} - Express response
   */
  static send(res, responseObject) {
    return res.status(responseObject.status).json({
      success: responseObject.success,
      ...(responseObject.message && { message: responseObject.message }),
      ...(responseObject.data !== null && { data: responseObject.data }),
      ...(responseObject.errors !== null && { errors: responseObject.errors })
    });
  }
}

module.exports = ResponseContract; 