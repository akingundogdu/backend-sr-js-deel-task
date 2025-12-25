/**
 * Base application error class
 * All custom application errors should extend this class
 */
class ApplicationError extends Error {
  /**
   * Create a new ApplicationError
   * @param {string} message - Error message
   * @param {number} statusCode - HTTP status code
   * @param {Object} metadata - Additional error metadata
   */
  constructor(message, statusCode = 500, metadata = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.metadata = metadata;
    this.timestamp = new Date();
    
    // Ensures the correct error types in stack traces
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Convert error to a plain object for logging/serialization
   * @returns {Object} Serialized error
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      statusCode: this.statusCode,
      metadata: this.metadata,
      timestamp: this.timestamp,
      stack: this.stack
    };
  }
}

module.exports = ApplicationError; 