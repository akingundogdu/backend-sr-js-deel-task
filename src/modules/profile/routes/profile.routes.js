const express = require('express');
const { getProfile } = require('../../../middleware/getProfile');
const validateRequest = require('../../../middleware/validateRequest');
const { profileController } = require('../../../di');

const router = express.Router();

// Store controller in app settings for middleware access
router.use((req, res, next) => {
  req.app.get('controllers')['/deposit/:userId'] = profileController;
  next();
});

/**
 * Deposit money into a client's balance
 */
router.post(
  '/deposit/:userId', 
  getProfile, 
  validateRequest(profileController.depositMoney, 'body'),
  profileController.depositMoney.bind(profileController)
);

module.exports = router; 