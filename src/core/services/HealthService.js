/**
 * Service for health checking system components
 */
const { createDebugger } = require('../../utils/debugger');
const debug = createDebugger('health-service');

class HealthService {
  /**
   * Constructor for HealthService
   * @param {Object} options - Configuration options
   * @param {Object} options.sequelize - Sequelize instance
   * @param {Object} options.dependencies - Other system dependencies to check
   */
  constructor(options = {}) {
    this.sequelize = options.sequelize;
    this.dependencies = options.dependencies || {};
    this.startTime = Date.now();
    debug('HealthService initialized');
  }

  /**
   * Get basic health status of the application
   * @returns {Object} Health status information
   */
  async getBasicHealth() {
    debug('Getting basic health status');
    return {
      status: 'ok',
      uptime: this._getUptime(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get detailed health status including database and dependencies
   * @returns {Object} Detailed health information
   */
  async getDetailedHealth() {
    debug('Getting detailed health status');
    try {
      const dbStatus = await this._checkDatabase();
      const dependenciesStatus = await this._checkDependencies();
      
      const allHealthy = dbStatus.healthy && 
        Object.values(dependenciesStatus).every(dep => dep.healthy);
      
      debug('Health status: %s', allHealthy ? 'ok' : 'degraded');
      
      return {
        status: allHealthy ? 'ok' : 'degraded',
        uptime: this._getUptime(),
        timestamp: new Date().toISOString(),
        database: dbStatus,
        dependencies: dependenciesStatus,
        version: process.env.npm_package_version || 'unknown'
      };
    } catch (error) {
      debug('Error getting health status: %O', error);
      return {
        status: 'error',
        uptime: this._getUptime(),
        timestamp: new Date().toISOString(),
        error: error.message
      };
    }
  }

  /**
   * Check database connection
   * @returns {Object} Database status
   * @private
   */
  async _checkDatabase() {
    debug('Checking database connection');
    if (!this.sequelize) {
      debug('Database not configured');
      return { healthy: false, message: 'Database not configured' };
    }

    try {
      // Simple query to check DB connectivity
      await this.sequelize.authenticate();
      debug('Database connection successful');
      return { healthy: true, message: 'Database connection successful' };
    } catch (error) {
      debug('Database connection error: %O', error);
      return { healthy: false, message: `Database error: ${error.message}` };
    }
  }

  /**
   * Check configured dependencies
   * @returns {Object} Dependencies status
   * @private
   */
  async _checkDependencies() {
    debug('Checking dependencies');
    const results = {};
    
    // Check each configured dependency
    for (const [name, checkFn] of Object.entries(this.dependencies)) {
      debug('Checking dependency: %s', name);
      try {
        if (typeof checkFn === 'function') {
          const result = await Promise.resolve(checkFn());
          results[name] = { healthy: true, ...result };
          debug('Dependency %s is healthy', name);
        } else {
          results[name] = { healthy: true, message: 'Dependency available' };
          debug('Dependency %s is available', name);
        }
      } catch (error) {
        debug('Dependency %s check failed: %O', name, error);
        results[name] = { 
          healthy: false, 
          message: `Dependency check failed: ${error.message}`
        };
      }
    }
    
    return results;
  }

  /**
   * Calculate system uptime
   * @returns {string} Formatted uptime string
   * @private
   */
  _getUptime() {
    const uptimeSeconds = (Date.now() - this.startTime) / 1000;
    
    const days = Math.floor(uptimeSeconds / 86400);
    const hours = Math.floor((uptimeSeconds % 86400) / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);
    const seconds = Math.floor(uptimeSeconds % 60);
    
    const uptime = `${days}d ${hours}h ${minutes}m ${seconds}s`;
    debug('System uptime: %s', uptime);
    return uptime;
  }
}

module.exports = HealthService; 