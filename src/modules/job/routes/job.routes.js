const express = require('express');
const { getProfile } = require('../../../middleware/getProfile');
const validateRequest = require('../../../middleware/validateRequest');
const { jobController } = require('../../../di');

const router = express.Router();

// Store controller in app settings for middleware access
router.use((req, res, next) => {
  req.app.get('controllers')['/unpaid'] = jobController;
  req.app.get('controllers')['/:job_id/pay'] = jobController;
  next();
});

/**
 * Get all unpaid jobs for active contracts
 */
router.get(
  '/unpaid', 
  getProfile, 
  jobController.getUnpaidJobs.bind(jobController)
);

/**
 * Pay for a job
 */
router.post(
  '/:job_id/pay', 
  getProfile, 
  validateRequest(jobController.payForJob, 'params'),
  jobController.payForJob.bind(jobController)
);

module.exports = router; 