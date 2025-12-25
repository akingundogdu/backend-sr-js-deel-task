const express = require('express');
const { getProfile } = require('../../../middleware/getProfile');
const validateRequest = require('../../../middleware/validateRequest');
const { adminController } = require('../../../di');
const rateLimiter = require('../../../middleware/rateLimiter');

const router = express.Router();

// Apply admin rate limiter to all admin routes
router.use(rateLimiter.getAdminLimiter());

// Store controller in app settings for middleware access
router.use((req, res, next) => {
  req.app.get('controllers')['/admin/best-profession'] = adminController;
  req.app.get('controllers')['/admin/best-clients'] = adminController;
  next();
});

/**
 * Get the profession that earned the most
 */
router.get(
  '/best-profession', 
  getProfile, 
  validateRequest(adminController.getBestProfession),
  adminController.getBestProfession.bind(adminController)
);

/**
 * Get the clients who paid the most
 */
router.get(
  '/best-clients', 
  getProfile, 
  validateRequest(adminController.getBestClients),
  adminController.getBestClients.bind(adminController)
);

module.exports = router; 