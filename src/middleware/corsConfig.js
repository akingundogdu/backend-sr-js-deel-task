const cors = require('cors');
const Logger = require('../core/logger');

/**
 * CorsConfig class for managing CORS configurations across the application
 */
class CorsConfig {
  /**
   * Constructor initializes CORS configurations
   */
  constructor() {
    this._corsConfigs = this._initializeConfigurations();
  }

  /**
   * Initialize all CORS configurations
   * @returns {Object} Map of CORS configurations
   * @private
   */
  _initializeConfigurations() {
    return {
      /**
       * Default CORS configuration
       * Moderately restrictive with specific origin whitelist
       */
      default: cors({
        origin: (origin, callback) => {
          // Allow requests with no origin (like mobile apps, curl, postman)
          if (!origin) return callback(null, true);
          
          // Define whitelisted origins
          const whitelist = [
            'http://localhost:3000',
            'http://localhost:8080',
            'https://deel-frontend.example.com'
          ];
          
          if (whitelist.indexOf(origin) !== -1) {
            callback(null, true);
          } else {
            Logger.warn(`CORS blocked request from origin: ${origin}`);
            callback(new Error('Not allowed by CORS'));
          }
        },
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'profile_id', 'X-Request-ID'],
        exposedHeaders: ['X-Request-ID', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
        credentials: true,
        maxAge: 86400 // 24 hours
      }),

      /**
       * Development CORS configuration
       * Less restrictive for local development
       */
      development: cors({
        origin: true, // Allow all origins in development
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
        allowedHeaders: ['Content-Type', 'Authorization', 'profile_id', 'X-Request-ID'],
        exposedHeaders: ['X-Request-ID', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
        credentials: true
      }),

      /**
       * Production CORS configuration
       * Most restrictive for production use
       */
      production: cors({
        origin: (origin, callback) => {
          // Only allow requests from production frontend
          const whitelist = [
            'https://deel-frontend.example.com',
            'https://dashboard.deel-app.example.com'
          ];
          
          if (!origin || whitelist.indexOf(origin) !== -1) {
            callback(null, true);
          } else {
            Logger.warn(`Production CORS blocked request from origin: ${origin}`);
            callback(new Error('Not allowed by CORS'));
          }
        },
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization', 'profile_id', 'X-Request-ID'],
        exposedHeaders: ['X-Request-ID'],
        credentials: true,
        maxAge: 86400
      }),

      /**
       * API CORS configuration
       * Specific configuration for API endpoints
       */
      api: cors({
        origin: (origin, callback) => {
          // Define whitelisted origins for the API
          const whitelist = [
            'http://localhost:3000',
            'http://localhost:8080',
            'https://deel-frontend.example.com',
            'https://api.thirdparty-integration.com'
          ];
          
          if (!origin || whitelist.indexOf(origin) !== -1) {
            callback(null, true);
          } else {
            Logger.warn(`API CORS blocked request from origin: ${origin}`);
            callback(new Error('Not allowed by CORS'));
          }
        },
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization', 'profile_id', 'X-Request-ID', 'X-API-KEY'],
        exposedHeaders: ['X-Request-ID', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
        credentials: true,
        maxAge: 86400
      })
    };
  }

  /**
   * Get the default CORS configuration
   * @returns {Function} Express middleware for default CORS
   */
  getDefaultCors() {
    return this._corsConfigs.default;
  }

  /**
   * Get the development CORS configuration
   * @returns {Function} Express middleware for development CORS
   */
  getDevelopmentCors() {
    return this._corsConfigs.development;
  }

  /**
   * Get the production CORS configuration
   * @returns {Function} Express middleware for production CORS
   */
  getProductionCors() {
    return this._corsConfigs.production;
  }

  /**
   * Get the API CORS configuration
   * @returns {Function} Express middleware for API CORS
   */
  getApiCors() {
    return this._corsConfigs.api;
  }

  /**
   * Get the appropriate CORS configuration based on environment
   * @returns {Function} Environment-appropriate CORS middleware
   */
  getEnvironmentCors() {
    const env = process.env.NODE_ENV || 'development';
    
    switch(env) {
      case 'production':
        return this._corsConfigs.production;
      case 'development':
        return this._corsConfigs.development;
      default:
        return this._corsConfigs.default;
    }
  }

  /**
   * Create a custom CORS configuration
   * @param {Object} options - CORS options
   * @returns {Function} Express middleware for custom CORS
   */
  createCustomCors(options) {
    // Log the custom CORS configuration creation
    Logger.debug('Creating custom CORS configuration', { options });
    
    return cors(options);
  }
}

// Create a singleton instance
const corsConfig = new CorsConfig();

module.exports = corsConfig; 