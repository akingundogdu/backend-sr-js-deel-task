const express = require('express');
const { getProfile } = require('../../../middleware/getProfile');
const validateRequest = require('../../../middleware/validateRequest');
const { contractController } = require('../../../di');

const router = express.Router();

// Store controller in app settings for middleware access
router.use((req, res, next) => {
  req.app.get('controllers')['/:id'] = contractController;
  req.app.get('controllers')['/'] = contractController;
  next();
});

/**
 * Get a contract by ID
 */
router.get(
  '/:id', 
  getProfile, 
  validateRequest(contractController.getContractById, 'params'),
  contractController.getContractById.bind(contractController)
);

/**
 * Get all non-terminated contracts
 */
router.get(
  '/', 
  getProfile, 
  contractController.getContracts.bind(contractController)
);

module.exports = router; 