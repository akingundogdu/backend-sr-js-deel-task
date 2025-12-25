const Logger = require('../logger');

/**
 * Handles global process errors like uncaught exceptions and unhandled rejections
 */
class GlobalErrorHandler {
  /**
   * Initialize global error handlers
   * @param {Object} options - Configuration options
   * @param {boolean} options.exitOnUncaughtException - Whether to exit the process on uncaught exceptions in production
   */
  static init(options = { exitOnUncaughtException: true }) {
    // Register uncaught exception handler
    process.on('uncaughtException', (error) => {
      Logger.error('Uncaught Exception', { error });
      // In production, we might want to gracefully shut down the server
      if (process.env.NODE_ENV === 'production' && options.exitOnUncaughtException) {
        process.exit(1);
      }
    });

    // Register unhandled rejection handler
    process.on('unhandledRejection', (reason, promise) => {
      Logger.error('Unhandled Rejection', { reason, promise });
    });
    
    Logger.info('Global error handlers registered');
  }
}

module.exports = GlobalErrorHandler; 