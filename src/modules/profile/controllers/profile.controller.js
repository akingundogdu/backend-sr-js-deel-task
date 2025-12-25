const BaseController = require('../../../core/controllers/BaseController');
const profileValidations = require('../validations/profile.validations');
const ResponseContract = require('../../../core/common/ResponseContract');

/**
 * Controller for handling profile-related HTTP requests
 */
class ProfileController extends BaseController {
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
      case this.depositMoney.name:
        return profileValidations.validateDepositMoney(data);
        
      default:
        // If no validation is defined for this method, use default
        return super.validate(methodName, data);
    }
  }

  /**
   * Deposit money into a client's balance
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async depositMoney(req, res) {
    try {
      const { userId } = req.params;
      // Use validated data if available, otherwise fallback to req.body
      const { amount } = req.validated?.body || req.body;
      const clientId = req.profile.id;
      
      const result = await this.service.depositMoney(userId, amount, clientId);
      
      // Return success response with updated balance
      return ResponseContract.send(res, ResponseContract.success(result, 'Deposit successful'));
    } catch (error) {
      return this.handleError(error, res);
    }
  }
}

module.exports = ProfileController; 