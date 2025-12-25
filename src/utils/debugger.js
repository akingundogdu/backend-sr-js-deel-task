/**
 * Debug utility for application logging
 * Usage: 
 * const { createDebugger } = require('./utils/debugger');
 * const debug = createDebugger('module-name');
 * debug('Debug message');
 */
const debug = require('debug');

/**
 * Creates a debug instance with the appropriate namespace
 * @param {string} moduleName - Name of the module to create debugger for
 * @returns {Function} - Debug function for the specified module
 */
function createDebugger(moduleName) {
  return debug(`app:${moduleName}`);
}

module.exports = { createDebugger }; 