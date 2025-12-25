const Logger = require('../../../../src/core/logger');
const { ApplicationError } = require('../../../../src/core/errors');

describe('Logger', () => {
  // Set global flag to identify Logger tests
  beforeAll(() => {
    global.TESTING_LOGGER = true;
  });

  afterAll(() => {
    global.TESTING_LOGGER = false;
  });

  beforeEach(() => {
    // Explicitly mock console methods for each test
    console.error = jest.fn();
    console.warn = jest.fn();
    console.info = jest.fn();
    console.debug = jest.fn();
    console.log = jest.fn();

    // Reset LOG_LEVEL for each test
    delete process.env.LOG_LEVEL;
    Logger.level = Logger.LEVELS.INFO;
  });

  afterEach(() => {
    // Restore original console methods after each test
    console.error = global.originalConsole.error;
    console.warn = global.originalConsole.warn;
    console.info = global.originalConsole.info;
    console.debug = global.originalConsole.debug;
    console.log = global.originalConsole.log;
  });

  describe('Log Levels', () => {
    it('should have the correct log levels defined', () => {
      expect(Logger.LEVELS).toEqual({
        ERROR: 'error',
        WARN: 'warn',
        INFO: 'info',
        DEBUG: 'debug'
      });
    });

    it('should use LOG_LEVEL from environment variable when available', () => {
      process.env.LOG_LEVEL = 'debug';
      // Need to reimport to pick up the new env var
      jest.resetModules();
      const ReloadedLogger = require('../../../../src/core/logger');
      expect(ReloadedLogger.level).toBe('debug');
      delete process.env.LOG_LEVEL;
    });

    it('should default to INFO level when LOG_LEVEL is not set', () => {
      expect(Logger.level).toBe(Logger.LEVELS.INFO);
    });
  });

  describe('_shouldLog method', () => {
    it('should return true when target level is equal to current level', () => {
      Logger.level = Logger.LEVELS.INFO;
      expect(Logger._shouldLog(Logger.LEVELS.INFO)).toBe(true);
    });

    it('should return true when target level is lower than current level', () => {
      Logger.level = Logger.LEVELS.INFO;
      expect(Logger._shouldLog(Logger.LEVELS.ERROR)).toBe(true);
      expect(Logger._shouldLog(Logger.LEVELS.WARN)).toBe(true);
    });

    it('should return false when target level is higher than current level', () => {
      Logger.level = Logger.LEVELS.WARN;
      expect(Logger._shouldLog(Logger.LEVELS.INFO)).toBe(false);
      expect(Logger._shouldLog(Logger.LEVELS.DEBUG)).toBe(false);
    });

    it('should handle all log levels correctly with DEBUG level set', () => {
      Logger.level = Logger.LEVELS.DEBUG;
      expect(Logger._shouldLog(Logger.LEVELS.ERROR)).toBe(true);
      expect(Logger._shouldLog(Logger.LEVELS.WARN)).toBe(true);
      expect(Logger._shouldLog(Logger.LEVELS.INFO)).toBe(true);
      expect(Logger._shouldLog(Logger.LEVELS.DEBUG)).toBe(true);
    });

    it('should handle all log levels correctly with ERROR level set', () => {
      Logger.level = Logger.LEVELS.ERROR;
      expect(Logger._shouldLog(Logger.LEVELS.ERROR)).toBe(true);
      expect(Logger._shouldLog(Logger.LEVELS.WARN)).toBe(false);
      expect(Logger._shouldLog(Logger.LEVELS.INFO)).toBe(false);
      expect(Logger._shouldLog(Logger.LEVELS.DEBUG)).toBe(false);
    });
  });

  describe('error method', () => {
    it('should log an error message string', () => {
      Logger.error('Test error message');
      
      expect(console.error).toHaveBeenCalled();
      const call = console.error.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('error');
      expect(loggedData.message).toBe('Test error message');
      expect(loggedData.timestamp).toBeDefined();
    });

    it('should log an Error object with stack trace', () => {
      const error = new Error('Test error object');
      Logger.error(error);
      
      expect(console.error).toHaveBeenCalled();
      const call = console.error.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('error');
      expect(loggedData.message).toBe('Test error object');
      expect(loggedData.error.name).toBe('Error');
      expect(loggedData.error.stack).toContain('Error: Test error object');
    });

    it('should include additional context in error logs', () => {
      Logger.error('Test error with context', { userId: 123, requestId: 'abc-123' });
      
      expect(console.error).toHaveBeenCalled();
      const call = console.error.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('error');
      expect(loggedData.message).toBe('Test error with context');
      expect(loggedData.userId).toBe(123);
      expect(loggedData.requestId).toBe('abc-123');
    });

    it('should handle ApplicationError with custom properties', () => {
      const appError = new Error('Application error');
      appError.statusCode = 400;
      appError.metadata = { field: 'username', code: 'INVALID_FORMAT' };
      
      Logger.error(appError);
      
      expect(console.error).toHaveBeenCalled();
      const call = console.error.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.error.statusCode).toBe(400);
      expect(loggedData.error.metadata).toEqual({ field: 'username', code: 'INVALID_FORMAT' });
    });
  });

  describe('warn method', () => {
    it('should log a warning message', () => {
      Logger.warn('Test warning message');
      
      expect(console.warn).toHaveBeenCalled();
      const call = console.warn.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('warn');
      expect(loggedData.message).toBe('Test warning message');
    });

    it('should include additional context in warning logs', () => {
      Logger.warn('Test warning with context', { feature: 'auth', attempt: 2 });
      
      expect(console.warn).toHaveBeenCalled();
      const call = console.warn.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('warn');
      expect(loggedData.message).toBe('Test warning with context');
      expect(loggedData.feature).toBe('auth');
      expect(loggedData.attempt).toBe(2);
    });

    it('should not log warnings when level is set to ERROR', () => {
      Logger.level = Logger.LEVELS.ERROR;
      Logger.warn('Test warning that should be ignored');
      
      expect(console.warn).not.toHaveBeenCalled();
    });
  });

  describe('info method', () => {
    it('should log an info message', () => {
      Logger.info('Test info message');
      
      expect(console.info).toHaveBeenCalled();
      const call = console.info.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('info');
      expect(loggedData.message).toBe('Test info message');
    });

    it('should include additional context in info logs', () => {
      Logger.info('Test info with context', { user: 'john', action: 'login' });
      
      expect(console.info).toHaveBeenCalled();
      const call = console.info.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('info');
      expect(loggedData.message).toBe('Test info with context');
      expect(loggedData.user).toBe('john');
      expect(loggedData.action).toBe('login');
    });

    it('should not log info when level is set to WARN', () => {
      Logger.level = Logger.LEVELS.WARN;
      Logger.info('Test info that should be ignored');
      
      expect(console.info).not.toHaveBeenCalled();
    });
  });

  describe('debug method', () => {
    it('should log a debug message when level is DEBUG', () => {
      Logger.level = Logger.LEVELS.DEBUG;
      Logger.debug('Test debug message');
      
      expect(console.debug).toHaveBeenCalled();
      const call = console.debug.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('debug');
      expect(loggedData.message).toBe('Test debug message');
    });

    it('should include additional context in debug logs', () => {
      Logger.level = Logger.LEVELS.DEBUG;
      Logger.debug('Test debug with context', { component: 'auth', method: 'verify' });
      
      expect(console.debug).toHaveBeenCalled();
      const call = console.debug.mock.calls[0][0];
      const loggedData = JSON.parse(call);
      
      expect(loggedData.level).toBe('debug');
      expect(loggedData.message).toBe('Test debug with context');
      expect(loggedData.component).toBe('auth');
      expect(loggedData.method).toBe('verify');
    });

    it('should not log debug when level is set to INFO', () => {
      Logger.level = Logger.LEVELS.INFO;
      Logger.debug('Test debug that should be ignored');
      
      expect(console.debug).not.toHaveBeenCalled();
    });
  });

  describe('integration with different log levels', () => {
    it('should only log ERROR when level is ERROR', () => {
      Logger.level = Logger.LEVELS.ERROR;
      
      Logger.error('Test error');
      Logger.warn('Test warn');
      Logger.info('Test info');
      Logger.debug('Test debug');
      
      expect(console.error).toHaveBeenCalled();
      expect(console.warn).not.toHaveBeenCalled();
      expect(console.info).not.toHaveBeenCalled();
      expect(console.debug).not.toHaveBeenCalled();
    });

    it('should log ERROR and WARN when level is WARN', () => {
      Logger.level = Logger.LEVELS.WARN;
      
      Logger.error('Test error');
      Logger.warn('Test warn');
      Logger.info('Test info');
      Logger.debug('Test debug');
      
      expect(console.error).toHaveBeenCalled();
      expect(console.warn).toHaveBeenCalled();
      expect(console.info).not.toHaveBeenCalled();
      expect(console.debug).not.toHaveBeenCalled();
    });

    it('should log ERROR, WARN, and INFO when level is INFO', () => {
      Logger.level = Logger.LEVELS.INFO;
      
      Logger.error('Test error');
      Logger.warn('Test warn');
      Logger.info('Test info');
      Logger.debug('Test debug');
      
      expect(console.error).toHaveBeenCalled();
      expect(console.warn).toHaveBeenCalled();
      expect(console.info).toHaveBeenCalled();
      expect(console.debug).not.toHaveBeenCalled();
    });

    it('should log all levels when level is DEBUG', () => {
      Logger.level = Logger.LEVELS.DEBUG;
      
      Logger.error('Test error');
      Logger.warn('Test warn');
      Logger.info('Test info');
      Logger.debug('Test debug');
      
      expect(console.error).toHaveBeenCalled();
      expect(console.warn).toHaveBeenCalled();
      expect(console.info).toHaveBeenCalled();
      expect(console.debug).toHaveBeenCalled();
    });
  });
}); 