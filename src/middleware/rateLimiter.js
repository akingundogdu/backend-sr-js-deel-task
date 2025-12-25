const rateLimit = require('express-rate-limit');
const Logger = require('../core/logger');

/**
 * RateLimiter class for managing different rate limits across the application
 */
class RateLimiter {
  /**
   * Constructor initializes various rate limiters
   */
  constructor() {
    this._limiters = this._initializeLimiters();
  }

  /**
   * Initialize all rate limiters with proper configurations
   * @returns {Object} Map of limiters
   * @private
   */
  _initializeLimiters() {
    return {
      /**
       * Default API rate limiter
       * Limits all API requests to 100 per 15 minutes per IP
       */
      default: rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 100, // 100 requests per window
        standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
        legacyHeaders: false, // Don't use the `X-RateLimit-*` headers
        message: {
          success: false,
          message: 'Too many requests, please try again later',
          status: 429
        },
        handler: (req, res, next, options) => {
          Logger.warn(`Rate limit exceeded for IP: ${req.ip}`, { 
            path: req.path, 
            method: req.method,
            headers: req.headers 
          });
          res.status(options.statusCode).json(options.message);
        }
      }),

      /**
       * Auth rate limiter - stricter limits for auth endpoints
       * Limits authentication related endpoints to 5 requests per minute per IP
       * Useful for preventing brute force attacks
       */
      auth: rateLimit({
        windowMs: 60 * 1000, // 1 minute
        max: 5, // 5 requests per window
        standardHeaders: true,
        legacyHeaders: false,
        message: {
          success: false,
          message: 'Too many authentication attempts, please try again later',
          status: 429
        },
        handler: (req, res, next, options) => {
          Logger.warn(`Auth rate limit exceeded for IP: ${req.ip}`, { 
            path: req.path, 
            method: req.method,
            headers: req.headers 
          });
          res.status(options.statusCode).json(options.message);
        }
      }),

      /**
       * Admin rate limiter
       * Limits admin endpoints to 30 requests per 5 minutes per IP
       */
      admin: rateLimit({
        windowMs: 5 * 60 * 1000, // 5 minutes
        max: 30, // 30 requests per window
        standardHeaders: true,
        legacyHeaders: false,
        message: {
          success: false,
          message: 'Rate limit exceeded for admin endpoints',
          status: 429
        },
        handler: (req, res, next, options) => {
          Logger.warn(`Admin rate limit exceeded for IP: ${req.ip}`, { 
            path: req.path, 
            method: req.method,
            headers: req.headers,
            user: req.user 
          });
          res.status(options.statusCode).json(options.message);
        }
      })
    };
  }

  /**
   * Get the default limiter
   * @returns {Function} Express middleware for default rate limiting
   */
  getDefaultLimiter() {
    return this._limiters.default;
  }

  /**
   * Get the auth limiter
   * @returns {Function} Express middleware for auth rate limiting
   */
  getAuthLimiter() {
    return this._limiters.auth;
  }

  /**
   * Get the admin limiter
   * @returns {Function} Express middleware for admin rate limiting
   */
  getAdminLimiter() {
    return this._limiters.admin;
  }

  /**
   * Create a custom rate limiter with specific settings
   * @param {Object} options - Rate limiter options
   * @returns {Function} Express middleware for custom rate limiting
   */
  createCustomLimiter(options) {
    const defaultOptions = {
      windowMs: 15 * 60 * 1000, // 15 minutes by default
      max: 50, // 50 requests per window by default
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: 'Rate limit exceeded',
        status: 429
      },
      handler: (req, res, next, options) => {
        Logger.warn(`Custom rate limit exceeded for IP: ${req.ip}`, { 
          path: req.path,
          method: req.method 
        });
        res.status(options.statusCode).json(options.message);
      }
    };

    // Merge default options with custom options
    const mergedOptions = { ...defaultOptions, ...options };
    return rateLimit(mergedOptions);
  }
}

// Create a singleton instance
const rateLimiter = new RateLimiter();

module.exports = rateLimiter; 