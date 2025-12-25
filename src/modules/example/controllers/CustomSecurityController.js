const BaseController = require('../../../core/controllers/BaseController');
const Logger = require('../../../core/logging/Logger');
const AuthorizationError = require('../../../core/errors/AuthorizationError');

/**
 * CustomSecurityController implements role-based security for operations
 * Shows how to restrict operations based on user roles and implement
 * custom security logic at the controller level
 */
class CustomSecurityController extends BaseController {
  /**
   * Create a new CustomSecurityController with security configurations
   */
  constructor() {
    super();
    
    // Define custom security configuration for this controller
    this.securityConfig = {
      // Operation level security configuration
      operations: {
        // findAll: available to all authenticated users
        findAll: {
          enabled: true,
          roles: ['user', 'editor', 'admin']
        },
        // create: restricted to editor and admin roles
        create: {
          enabled: true,
          roles: ['editor', 'admin']
        },
        // update: restricted to admin role only
        update: {
          enabled: true,
          roles: ['admin']
        },
        // delete: completely disabled
        delete: {
          enabled: false,
          roles: []
        },
        // custom operation with specific security
        specialOperation: {
          enabled: true,
          roles: ['admin'],
          additionalChecks: true
        }
      },
      
      // Field level security - restrict access to sensitive fields
      sensitiveFields: ['password', 'secret', 'apiKey'],

      // Audit logging configuration
      audit: {
        enabled: true,
        excludeOperations: ['findAll']
      }
    };
    
    this.logger = new Logger('CustomSecurityController');
  }

  /**
   * Check if the current user is authorized to perform an operation
   * @param {string} operation - The operation to check
   * @param {object} user - The user object from the request
   * @returns {boolean} - Whether the user is authorized
   * @throws {AuthorizationError} - If the operation is disabled or user doesn't have required role
   */
  checkOperationSecurity(operation, user) {
    const opConfig = this.securityConfig.operations[operation];
    
    // Check if operation exists and is enabled
    if (!opConfig || !opConfig.enabled) {
      throw new AuthorizationError(
        `Operation ${operation} is not available`,
        operation
      );
    }

    // Check if user has required role
    if (opConfig.roles && opConfig.roles.length > 0) {
      if (!user || !user.role || !opConfig.roles.includes(user.role)) {
        throw new AuthorizationError(
          `You don't have permission to perform ${operation}`,
          operation,
          opConfig.roles
        );
      }
    }
    
    return true;
  }

  /**
   * Log audit information for security-sensitive operations
   * @param {string} operation - The operation being performed
   * @param {object} user - The user performing the operation
   * @param {object} data - Any relevant operation data
   */
  auditLog(operation, user, data = {}) {
    if (
      this.securityConfig.audit.enabled && 
      !this.securityConfig.audit.excludeOperations.includes(operation)
    ) {
      this.logger.info(`AUDIT: ${operation} performed by ${user.id} (${user.role})`, {
        operation,
        userId: user.id,
        userRole: user.role,
        timestamp: new Date().toISOString(),
        data: this.sanitizeData(data)
      });
    }
  }

  /**
   * Remove sensitive information from data for logging
   * @param {object} data - The data to sanitize
   * @returns {object} - Sanitized data
   */
  sanitizeData(data) {
    if (!data || typeof data !== 'object') return data;
    
    const sanitized = { ...data };
    this.securityConfig.sensitiveFields.forEach(field => {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    });
    
    return sanitized;
  }

  /**
   * Find all items with security checks
   * @param {object} req - Express request object
   * @param {object} res - Express response object
   */
  async findAll(req, res) {
    try {
      // Audit logging
      this.auditLog('findAll', req.user);
      
      // Check if operation is allowed for this user
      this.checkOperationSecurity('findAll', req.user);
      
      // Example implementation
      const items = []; // This would be fetched from a data source
      return res.json({ success: true, data: items });
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Create an item with additional security validation
   * @param {object} req - Express request object
   * @param {object} res - Express response object
   */
  async create(req, res) {
    try {
      // Check if operation is allowed for this user
      this.checkOperationSecurity('create', req.user);
      
      // Additional security validation for specific fields
      this.validateSensitiveData(req.body);
      
      // Audit logging with sanitized data
      this.auditLog('create', req.user, req.body);
      
      // Example implementation
      return res.status(201).json({ 
        success: true, 
        message: 'Item created successfully' 
      });
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Validate if request contains sensitive data that should be restricted
   * @param {object} data - The data to validate
   * @throws {AuthorizationError} - If unauthorized sensitive data is found
   */
  validateSensitiveData(data) {
    // Example: Check for fields that only admins should set
    const adminOnlyFields = ['isVerified', 'adminNotes'];
    
    adminOnlyFields.forEach(field => {
      if (field in data && this.securityConfig.operations.create.roles[0] !== 'admin') {
        throw new AuthorizationError(
          `You don't have permission to set the ${field} field`,
          'field_access',
          ['admin']
        );
      }
    });
  }

  /**
   * Special operation with dynamic security check based on request data
   * @param {object} req - Express request object
   * @param {object} res - Express response object
   */
  async specialOperation(req, res) {
    try {
      const operationType = req.body.type || 'default';
      
      // Determine which operation security to validate based on the request
      let securityOperation = 'specialOperation';
      
      if (operationType === 'content-update') {
        securityOperation = 'update';
      } else if (operationType === 'content-creation') {
        securityOperation = 'create';
      }
      
      // Check if operation is allowed for this user
      this.checkOperationSecurity(securityOperation, req.user);
      
      // Audit logging
      this.auditLog('specialOperation', req.user, {
        operationType,
        targetId: req.params.id
      });
      
      return res.json({ 
        success: true, 
        message: `Special operation (${operationType}) completed successfully` 
      });
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Handle errors and return appropriate response
   * @param {Error} error - The error to handle
   * @param {object} res - Express response object
   */
  handleError(error, res) {
    this.logger.error('Operation failed', error);
    
    if (error instanceof AuthorizationError) {
      return res.status(403).json({
        success: false,
        error: error.message,
        operation: error.operation,
        requiredRoles: error.requiredRoles
      });
    }
    
    return res.status(500).json({
      success: false,
      error: 'An error occurred while processing your request'
    });
  }
}

module.exports = CustomSecurityController; 