const BaseController = require('../../../core/controllers/BaseController');
const adminValidations = require('../validations/admin.validations');

/**
 * Controller for handling admin-related HTTP requests
 */
class AdminController extends BaseController {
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
      case this.getBestProfession.name:
        return adminValidations.validateBestProfessionQuery(data);
        
      case this.getBestClients.name:
        return adminValidations.validateBestClientsQuery(data);
        
      default:
        // If no validation is defined for this method, use default
        return super.validate(methodName, data);
    }
  }

  /**
   * Get the profession that earned the most money within a date range
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getBestProfession(req, res) {
    try {
      // First validate the data if it hasn't been done by middleware
      if (!req.validated || !req.validated.query) {
        const validationResult = this.validate(this.getBestProfession.name, req.query);
        if (!validationResult.success) {
          return this.sendBadRequest(res, validationResult.error);
        }
        req.validated = { query: validationResult.data };
      }
      
      // Get validated data from the request
      const { start, end } = req.validated.query;
      
      const result = await this.service.getBestProfession(
        new Date(start),
        new Date(end)
      );
      
      return this.sendSuccess(res, result);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Get the clients who paid the most within a date range
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getBestClients(req, res) {
    try {
      // First validate the data if it hasn't been done by middleware
      if (!req.validated || !req.validated.query) {
        const validationResult = this.validate(this.getBestClients.name, req.query);
        if (!validationResult.success) {
          return this.sendBadRequest(res, validationResult.error);
        }
        req.validated = { query: validationResult.data };
      }
      
      // Get validated data from the request
      const { start, end, limit } = req.validated.query;
      
      const result = await this.service.getBestClients(
        new Date(start),
        new Date(end),
        limit
      );
      
      return this.sendSuccess(res, result);
    } catch (error) {
      return this.handleError(error, res);
    }
  }
}

module.exports = AdminController; 