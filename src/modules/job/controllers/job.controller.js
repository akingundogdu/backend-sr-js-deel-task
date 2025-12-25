const BaseController = require('../../../core/controllers/BaseController');
const jobValidations = require('../validations/job.validations');

/**
 * Controller for handling job-related HTTP requests
 */
class JobController extends BaseController {
  constructor(service) {
    super(service);
  }

  /**
   * Override validate method to provide method-specific validation
   * @param {String} methodName - The controller method name
   * @param {Object} data - The data to validate
   * @returns {Object} Validation result
   */
  validate(methodName, data) {
    // Use switch-case for better readability when checking method names
    switch (methodName) {
      case this.payForJob.name:
        return jobValidations.validatePayForJob(data);
        
      default:
        // If no validation is defined for this method, use default
        return super.validate(methodName, data);
    }
  }

  /**
   * Get all unpaid jobs for active contracts
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getUnpaidJobs(req, res) {
    try {
      const profileId = req.profile.id;
      
      const jobs = await this.service.getUnpaidJobs(profileId);
      
      return this.sendSuccess(res, jobs);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Pay for a job
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async payForJob(req, res) {
    try {
      // Use validated params if available, otherwise fallback to req.params
      const { job_id } = req.validated?.params || req.params;
      const clientId = req.profile.id;
      
      const result = await this.service.payForJob(job_id, clientId);
      
      return this.sendSuccess(res, result);
    } catch (error) {
      return this.handleError(error, res);
    }
  }
}

module.exports = JobController; 