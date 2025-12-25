// Increase timeout for all tests
// jest.setTimeout(30000);

// Environment flag to control log output during tests
global.SHOW_LOGS = process.env.SHOW_LOGS === 'true';
// Flag to identify Logger tests which need real console methods
global.TESTING_LOGGER = false;

// Store original console methods
global.originalConsole = {
  log: console.log,
  error: console.error,
  warn: console.warn,
  info: console.info,
  debug: console.debug
};

// Only suppress logs if not explicitly showing them
if (!global.SHOW_LOGS) {
  // Replace console methods with mocks
  console.log = jest.fn();
  console.error = jest.fn();
  console.warn = jest.fn();
  console.info = jest.fn();
  console.debug = jest.fn();
  
  // Add a hook before each test to check if it's a Logger test
  beforeEach(() => {
    // If it's a Logger test, restore the original console methods
    if (global.TESTING_LOGGER) {
      console.log = global.originalConsole.log;
      console.error = global.originalConsole.error;
      console.warn = global.originalConsole.warn;
      console.info = global.originalConsole.info;
      console.debug = global.originalConsole.debug;
    }
  });
  
  // Add a hook after each test to restore the mocked console
  afterEach(() => {
    // Don't replace the console methods in Logger tests since
    // they manage their own console spies
    if (global.TESTING_LOGGER) {
      // No need to do anything here - the Logger tests
      // will handle their own console mocks
    }
  });
} 