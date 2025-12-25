const BaseController = require('../../../core/controllers/BaseController');
const { READ_ONLY_CONTROLLER_OPTIONS } = require('../../../core/controllers/BaseControllerOptions');
const Logger = require('../../../core/logger');

/**
 * Example controller demonstrating restricted access (read-only)
 * Only findAll and findById operations are enabled
 */
class RestrictedResourceController extends BaseController {
  /**
   * Create a new RestrictedResourceController
   * @param {Object} service - Service to handle business logic
   */
  constructor(service) {
    // Use read-only controller options to restrict available operations
    super(service, READ_ONLY_CONTROLLER_OPTIONS);
    
    Logger.info('RestrictedResourceController initialized with read-only access');
  }

  /**
   * Enhanced findAll with custom metadata
   * This shows how you can extend base operations while keeping security controls
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async findAll(req, res) {
    try {
      // Security check inherited from BaseController
      this._checkOperationAllowed('findAll', req);
      
      // Custom implementation of findAll
      const results = await this.service.findAll();
      
      // Add metadata to the response
      return this.sendSuccess(res, {
        data: results,
        metadata: {
          readOnly: true,
          timestamp: new Date().toISOString(),
          source: 'RestrictedResourceController'
        }
      });
    } catch (error) {
      return this.handleError(error, res);
    }
  }
  
  /**
   * Attempting to call this method will result in an error
   * since it's disabled in READ_ONLY_CONTROLLER_OPTIONS
   */
  async create(req, res) {
    // This will never execute because the _checkOperationAllowed will throw an error
    return super.create(req, res);
  }
}

module.exports = RestrictedResourceController; 