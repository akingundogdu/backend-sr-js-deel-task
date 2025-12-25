/**
 * Simple logger service for the application
 * In a production app, this might be replaced with Winston, Pino, etc.
 */
class Logger {
  /**
   * Log levels
   */
  static LEVELS = {
    ERROR: 'error',
    WARN: 'warn',
    INFO: 'info',
    DEBUG: 'debug'
  };

  /**
   * Current log level
   */
  static level = process.env.LOG_LEVEL || Logger.LEVELS.INFO;

  /**
   * Log an error
   * @param {Error|string} error - Error object or message
   * @param {Object} context - Additional context information
   */
  static error(error, context = {}) {
    Logger._log(Logger.LEVELS.ERROR, error, context);
  }

  /**
   * Log a warning
   * @param {string} message - Warning message
   * @param {Object} context - Additional context information
   */
  static warn(message, context = {}) {
    Logger._log(Logger.LEVELS.WARN, message, context);
  }

  /**
   * Log information
   * @param {string} message - Info message
   * @param {Object} context - Additional context information
   */
  static info(message, context = {}) {
    Logger._log(Logger.LEVELS.INFO, message, context);
  }

  /**
   * Log debug information
   * @param {string} message - Debug message
   * @param {Object} context - Additional context information
   */
  static debug(message, context = {}) {
    Logger._log(Logger.LEVELS.DEBUG, message, context);
  }

  /**
   * Internal logging function
   * @param {string} level - Log level
   * @param {Error|string} messageOrError - Message or error object
   * @param {Object} context - Additional context
   * @private
   */
  static _log(level, messageOrError, context) {
    // Skip logging if current log level doesn't include this level
    if (!Logger._shouldLog(level)) return;

    const timestamp = new Date().toISOString();
    let message = typeof messageOrError === 'string' ? messageOrError : messageOrError.message;
    let error = messageOrError instanceof Error ? messageOrError : null;

    const logData = {
      timestamp,
      level,
      message,
      ...context
    };

    if (error) {
      logData.error = {
        name: error.name,
        stack: error.stack
      };

      // Include custom error properties
      if (error.statusCode) logData.error.statusCode = error.statusCode;
      if (error.metadata) logData.error.metadata = error.metadata;
      if (error.toJSON) logData.error = { ...logData.error, ...error.toJSON() };
    }

    // In production, this would integrate with proper logging systems
    switch (level) {
      case Logger.LEVELS.ERROR:
        console.error(JSON.stringify(logData, null, 2));
        break;
      case Logger.LEVELS.WARN:
        console.warn(JSON.stringify(logData, null, 2));
        break;
      case Logger.LEVELS.INFO:
        console.info(JSON.stringify(logData, null, 2));
        break;
      case Logger.LEVELS.DEBUG:
        console.debug(JSON.stringify(logData, null, 2));
        break;
      default:
        console.log(JSON.stringify(logData, null, 2));
    }
  }

  /**
   * Check if the given level should be logged based on current log level
   * @param {string} level - Log level to check
   * @returns {boolean} Whether the level should be logged
   * @private
   */
  static _shouldLog(level) {
    const levels = Object.values(Logger.LEVELS);
    const currentLevelIndex = levels.indexOf(Logger.level);
    const targetLevelIndex = levels.indexOf(level);
    
    return targetLevelIndex <= currentLevelIndex;
  }
}

module.exports = Logger; 