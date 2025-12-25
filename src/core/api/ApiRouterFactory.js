const express = require('express');
const ApiVersions = require('./ApiVersions');
const Logger = require('../logger');

/**
 * Factory class for creating versioned API routers
 */
class ApiRouterFactory {
  /**
   * Create a versioned API router
   * @param {string} version - API version (e.g., 'v1', 'v2')
   * @param {boolean} isDefaultVersion - Whether this is the default version that should also be accessible without version prefix
   * @returns {express.Router} Express Router configured for the specified version
   */
  static createVersionedRouter(version, isDefaultVersion = false) {
    if (!ApiVersions.isValidVersion(version)) {
      Logger.warn(`Creating router for unknown API version: ${version}`);
    }
    
    return express.Router();
  }
  
  /**
   * Create a router for the latest API version
   * @param {boolean} isDefaultVersion - Whether this should also be accessible without version prefix
   * @returns {express.Router} Express Router for the latest version
   */
  static createLatestRouter(isDefaultVersion = true) {
    return this.createVersionedRouter(ApiVersions.LATEST, isDefaultVersion);
  }
  
  /**
   * Register versioned routes for different API versions
   * @param {express.Application} app - Express application instance
   * @param {Object} routeDefinitions - Map of version to route handler functions
   * @param {string} basePath - Base path for the API (default: '/api')
   * @param {string} defaultVersion - Version to use for unversioned requests (default: LATEST)
   */
  static registerVersionedRoutes(app, routeDefinitions, basePath = '/api', defaultVersion = ApiVersions.LATEST) {
    // Validate inputs
    if (!app || typeof app.use !== 'function') {
      throw new Error('Invalid Express application instance');
    }
    
    if (!routeDefinitions || typeof routeDefinitions !== 'object') {
      throw new Error('Route definitions must be an object mapping versions to router setup functions');
    }
    
    // Normalize base path
    basePath = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath;
    
    // Process each version in the route definitions
    Object.entries(routeDefinitions).forEach(([version, setupFn]) => {
      if (!ApiVersions.isValidVersion(version)) {
        Logger.warn(`Registering unknown API version: ${version}`);
      }
      
      if (typeof setupFn !== 'function') {
        Logger.error(`Invalid route setup function for version ${version}`);
        return;
      }
      
      // Create router for this version
      const router = express.Router();
      
      // Let the setup function configure the router
      setupFn(router);
      
      // Register the versioned router
      const versionedPath = `${basePath}/${version}`;
      app.use(versionedPath, router);
      Logger.info(`Registered API routes for ${versionedPath}`);
      
      // If this is the default version, also register it at the base path
      if (version === defaultVersion) {
        app.use(basePath, router);
        Logger.info(`Registered default API routes at ${basePath}`);
      }
    });
  }
}

module.exports = ApiRouterFactory; 