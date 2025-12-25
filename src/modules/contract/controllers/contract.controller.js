const BaseController = require('../../../core/controllers/BaseController');
const contractValidations = require('../validations/contract.validations');

/**
 * Controller for handling contract-related HTTP requests
 */
class ContractController extends BaseController {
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
      case this.getContractById.name:
        return contractValidations.validateGetContractById(data);
        
      default:
        // If no validation is defined for this method, use default
        return super.validate(methodName, data);
    }
  }

  /**
   * Get a contract by ID
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getContractById(req, res) {
    try {
      // Use validated params if available, otherwise fallback to req.params
      const { id } = req.validated?.params || req.params;
      const profileId = req.profile.id;
      
      const contract = await this.service.getContractById(id, profileId);
      
      return this.sendSuccess(res, contract);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Get all non-terminated contracts for a user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getContracts(req, res) {
    try {
      const profileId = req.profile.id;
      
      const contracts = await this.service.getContracts(profileId);
      
      return this.sendSuccess(res, contracts);
    } catch (error) {
      return this.handleError(error, res);
    }
  }
}

module.exports = ContractController; 