const BaseController = require('../../../core/controllers/BaseController');
const { ADMIN_ONLY_CONTROLLER_OPTIONS } = require('../../../core/controllers/BaseControllerOptions');
const Logger = require('../../../core/logger');

/**
 * Example controller demonstrating admin-only access
 * All operations require 'admin' role
 */
class AdminResourceController extends BaseController {
  /**
   * Create a new AdminResourceController
   * @param {Object} service - Service to handle business logic
   */
  constructor(service) {
    // Use admin-only controller options to restrict operations to admin role
    super(service, ADMIN_ONLY_CONTROLLER_OPTIONS);
    
    Logger.info('AdminResourceController initialized with admin-only access');
  }

  /**
   * Custom validation for admin operations
   * @param {String} methodName - The controller method name
   * @param {Object} data - The data to validate
   * @returns {Object} Validation result
   */
  validate(methodName, data) {
    // Example validation logic specific to admin operations
    if (methodName === this.create.name) {
      // Validate creation data
      if (!data.name || data.name.trim() === '') {
        return { success: false, error: 'Name is required' };
      }
      
      if (!data.description || data.description.trim() === '') {
        return { success: false, error: 'Description is required' };
      }
      
      return { success: true, data };
    }
    
    // Default to parent validation
    return super.validate(methodName, data);
  }
  
  /**
   * Admin-only bulk operation example
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async bulkOperation(req, res) {
    try {
      // Custom security check for this specific operation
      this._checkOperationAllowed('update', req); // Reuse update permission check
      
      const { items } = req.body;
      
      if (!items || !Array.isArray(items) || items.length === 0) {
        return this.sendBadRequest(res, 'Invalid items array');
      }
      
      // Log the admin operation for audit purposes
      Logger.info('Admin performing bulk operation', {
        userId: req.user?.id,
        role: req.user?.role,
        itemCount: items.length
      });
      
      // Process the bulk operation (simulated)
      const results = {
        processed: items.length,
        successful: items.length,
        timestamp: new Date().toISOString()
      };
      
      return this.sendSuccess(res, results);
    } catch (error) {
      return this.handleError(error, res);
    }
  }
  
  /**
   * Admin-specific system operation
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async systemOperation(req, res) {
    try {
      // Force a custom role check - must be admin specifically
      const userRole = req.user?.role;
      
      if (userRole !== 'admin') {
        Logger.warn('Unauthorized system operation attempt', {
          userId: req.user?.id,
          role: userRole,
          path: req.path
        });
        return this.sendForbidden(res, 'Only admin users can perform system operations');
      }
      
      // Log sensitive admin operation
      Logger.info('Admin performing system operation', {
        userId: req.user?.id,
        operation: 'systemOperation',
        ip: req.ip
      });
      
      // Process the system operation (simulated)
      return this.sendSuccess(res, {
        status: 'success',
        message: 'System operation completed successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      return this.handleError(error, res);
    }
  }
}

module.exports = AdminResourceController; 