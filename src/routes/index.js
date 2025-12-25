const express = require('express');
const profileRoutes = require('../modules/profile/routes/profile.routes');
const contractRoutes = require('../modules/contract/routes/contract.routes');
const jobRoutes = require('../modules/job/routes/job.routes');
const adminRoutes = require('../modules/admin/routes/admin.routes');
const healthRoutes = require('./health/health.routes');
const authRoutes = require('../modules/auth/routes/auth.routes');
const ApiVersions = require('../core/api/ApiVersions');
const ApiRouterFactory = require('../core/api/ApiRouterFactory');
const configureUserRoutes = require('../routes/example/user.routes');

/**
 * Class to handle route registration and management
 */
class RouteManager {
  /**
   * Initialize all application routes
   * @param {Express} app - Express application instance
   */
  static init(app) {
    // Register legacy (non-versioned) routes
    this._initLegacyRoutes(app);
    
    // Register versioned API routes
    this._initVersionedRoutes(app);
  }

  /**
   * Initialize legacy (non-versioned) routes
   * @param {Express} app - Express application instance
   * @private
   */
  static _initLegacyRoutes(app) {
    // Auth routes (not versioned for backward compatibility)
    app.use('/auth', authRoutes(app));
    
    // API domain routes (legacy, non-versioned)
    app.use('/balances', profileRoutes);
    app.use('/contracts', contractRoutes);
    app.use('/jobs', jobRoutes);
    app.use('/admin', adminRoutes);
    
    // System routes (these are not versioned)
    app.use('/health', healthRoutes(app));
  }
  
  /**
   * Initialize versioned API routes
   * @param {Express} app - Express application instance
   * @private
   */
  static _initVersionedRoutes(app) {
    // Define base route handlers for each API version (API status, etc.)
    const baseRouteDefinitions = {
      [ApiVersions.V1]: (router) => {
        // Register API status endpoint
        router.get('/status', (req, res) => {
          res.json({ version: ApiVersions.V1, status: 'active' });
        });
      },
      [ApiVersions.V2]: (router) => {
        // Register API status endpoint
        router.get('/status', (req, res) => {
          res.json({ version: ApiVersions.V2, status: 'active' });
        });
      }
    };
    
    // Register base API routes
    ApiRouterFactory.registerVersionedRoutes(app, baseRouteDefinitions);
    
    // Register example user routes (showing how to add resource-specific routes)
    // In a real app, you would register more resource routes here
    const userRouteDefinitions = configureUserRoutes(app);
    ApiRouterFactory.registerVersionedRoutes(app, userRouteDefinitions, '/api');
    
    // Note: You can also register different resource routes with different base paths if needed
    // Example: ApiRouterFactory.registerVersionedRoutes(app, configurePostRoutes(app), '/api/blog');
  }

  /**
   * Get a router instance for creating new route groups
   * @returns {Router} Express router instance
   */
  static getRouter() {
    return express.Router();
  }
  
  /**
   * Create a versioned API router
   * @param {string} version - API version
   * @param {boolean} isDefaultVersion - Whether this is the default version
   * @returns {Router} Versioned router
   */
  static getVersionedRouter(version, isDefaultVersion = false) {
    return ApiRouterFactory.createVersionedRouter(version, isDefaultVersion);
  }
}

module.exports = RouteManager; 