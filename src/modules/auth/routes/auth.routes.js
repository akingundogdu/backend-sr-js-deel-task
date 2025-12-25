const express = require('express');
const AuthController = require('../controllers/auth.controller');
const validateRequest = require('../../../middleware/validateRequest');
const authValidations = require('../validations/auth.validations');
const { jwtAuth } = require('../../../middleware/jwtAuth');
const rateLimiter = require('../../../middleware/rateLimiter');

/**
 * Auth routes configuration
 * @param {Object} app - Express app instance
 */
const authRoutes = (app) => {
  const router = express.Router();
  const models = app.get('models') || require('../../../models');
  
  // Initialize controller
  const authController = new AuthController(models);
  
  // Store controller in app settings for middleware access
  app.set('controllers.auth', authController);
  
  // Apply auth rate limiter to prevent brute force attacks
  router.use(rateLimiter.getAuthLimiter());
  
  // Login endpoint - POST /auth/login
  router.post(
    '/login',
    validateRequest(authValidations.loginSchema, 'body'),
    (req, res) => authController.login(req, res)
  );
  
  // Refresh token endpoint - POST /auth/refresh-token
  router.post(
    '/refresh-token',
    validateRequest(authValidations.refreshTokenSchema, 'body'),
    (req, res) => authController.refreshToken(req, res)
  );
  
  // Logout endpoint - POST /auth/logout (protected)
  router.post(
    '/logout',
    jwtAuth,
    (req, res) => authController.logout(req, res)
  );
  
  return router;
};

module.exports = authRoutes; 