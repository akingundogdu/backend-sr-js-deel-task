const ResponseContract = require('../common/ResponseContract');
const { 
  ValidationError, 
  NotFoundError, 
  AuthorizationError 
} = require('../errors');
const { DEFAULT_CONTROLLER_OPTIONS } = require('./BaseControllerOptions');
const Logger = require('../logger');

/**
 * Base controller class that all controllers should extend
 * Provides common functionality for HTTP request handling with operation security
 */
class BaseController {
  /**
   * Create a new BaseController
   * @param {Object} service - Service to handle business logic
   * @param {Object} [options] - Controller operation options
   */
  constructor(service, options = DEFAULT_CONTROLLER_OPTIONS) {
    this.service = service;
    // Store schemas for validation
    this.schemas = {};
    // Store operation options
    this.options = { ...DEFAULT_CONTROLLER_OPTIONS, ...options };
    
    // Operation names for logging and security checks
    this.operations = {
      FIND_ALL: 'Find all',
      FIND_BY_ID: 'Find by ID',
      CREATE: 'Create',
      UPDATE: 'Update',
      DELETE: 'Delete',
    };
  }

  /**
   * Base validation method to be overridden by child controllers
   * @param {String} methodName - The controller method name to validate for
   * @param {Object} data - The data to validate (req.body, req.query, req.params)
   * @returns {Object} - Returns validation result
   */
  validate(methodName, data) {
    // Default implementation - no validation
    return { success: true, data };
  }

  /**
   * Check if an operation is allowed based on configuration and user role
   * @param {String} operation - The operation type (findAll, findById, etc.)
   * @param {Object} req - Express request object
   * @returns {boolean} - Whether the operation is allowed
   * @throws {AuthorizationError} If the operation is disabled or user lacks permission
   */
  _checkOperationAllowed(operation, req) {
    // Check if operation is enabled
    const enableFlag = `enable${operation.charAt(0).toUpperCase() + operation.slice(1)}`;
    const operationEnabled = this.options[enableFlag];
    
    if (!operationEnabled) {
      Logger.warn(`Operation '${operation}' is disabled for ${this.constructor.name}`, {
        userId: req.user?.id,
        path: req.path,
        method: req.method
      });
      throw new AuthorizationError(`Operation '${operation}' is not available`, 'OPERATION_DISABLED');
    }
    
    // Check role-based access (if defined)
    const rolesFlag = `rolesFor${operation.charAt(0).toUpperCase() + operation.slice(1)}`;
    const allowedRoles = this.options[rolesFlag];
    
    // If allowedRoles is defined, check if user has one of the required roles
    if (allowedRoles && allowedRoles.length) {
      const userRole = req.user?.role;
      
      if (!userRole || !allowedRoles.includes(userRole)) {
        Logger.warn(`User role '${userRole}' lacks permission for ${operation}`, {
          userId: req.user?.id,
          path: req.path,
          method: req.method,
          userRole,
          allowedRoles
        });
        throw new AuthorizationError('You do not have permission to perform this operation', 'INSUFFICIENT_PERMISSIONS');
      }
    }
    
    return true;
  }

  /**
   * Find all resources
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async findAll(req, res) {
    try {
      // Check if operation is allowed
      this._checkOperationAllowed('findAll', req);
      
      const result = await this.service.findAll();
      return this.sendSuccess(res, result);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Find resource by ID
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async findById(req, res) {
    try {
      // Check if operation is allowed
      this._checkOperationAllowed('findById', req);
      
      const { id } = req.params;
      const result = await this.service.findById(id);
      
      if (!result) {
        return this.sendNotFound(res, 'Resource not found');
      }
      
      return this.sendSuccess(res, result);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Create a new resource
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async create(req, res) {
    try {
      // Check if operation is allowed
      this._checkOperationAllowed('create', req);
      
      // Validate the data if it hasn't been done by middleware
      if (!req.validated || !req.validated.body) {
        const validationResult = this.validate(this.create.name, req.body);
        if (!validationResult.success) {
          return this.sendBadRequest(res, validationResult.error);
        }
        req.validated = { body: validationResult.data };
      }
      
      const result = await this.service.create(req.validated.body);
      return this.sendCreated(res, result);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Update a resource
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async update(req, res) {
    try {
      // Check if operation is allowed
      this._checkOperationAllowed('update', req);
      
      // Validate the data if it hasn't been done by middleware
      if (!req.validated || !req.validated.body) {
        const validationResult = this.validate(this.update.name, req.body);
        if (!validationResult.success) {
          return this.sendBadRequest(res, validationResult.error);
        }
        req.validated = { body: validationResult.data };
      }
      
      const { id } = req.params;
      const result = await this.service.update(id, req.validated.body);
      
      if (!result) {
        return this.sendNotFound(res, 'Resource not found');
      }
      
      return this.sendSuccess(res, result);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Delete a resource
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async delete(req, res) {
    try {
      // Check if operation is allowed
      this._checkOperationAllowed('delete', req);
      
      const { id } = req.params;
      const result = await this.service.delete(id);
      
      if (!result) {
        return this.sendNotFound(res, 'Resource not found');
      }
      
      return this.sendNoContent(res);
    } catch (error) {
      return this.handleError(error, res);
    }
  }

  /**
   * Handle standard error responses
   * @param {Error} error - The error that occurred
   * @param {Object} res - Express response object
   */
  handleError(error, res) {
    console.error(error);
    
    if (error instanceof ValidationError) {
      return ResponseContract.send(res, ResponseContract.validationError(error.message));
    }
    
    if (error instanceof NotFoundError) {
      return ResponseContract.send(res, ResponseContract.notFound(error.message));
    }
    
    if (error instanceof AuthorizationError) {
      return ResponseContract.send(res, ResponseContract.forbidden(error.message));
    }
    
    // Default to 500 internal server error
    return ResponseContract.send(res, ResponseContract.error('Internal server error'));
  }

  /**
   * Send a success response
   * @param {Object} res - Express response object
   * @param {*} data - Data to send in response
   * @param {Number} status - HTTP status code (default: 200)
   */
  sendSuccess(res, data, status = 200) {
    return ResponseContract.send(res, ResponseContract.success(data, '', status));
  }

  /**
   * Send an error response
   * @param {Object} res - Express response object
   * @param {Error|String} error - The error that occurred or error message
   * @param {Number} status - HTTP status code (default: 500)
   */
  sendError(res, error, status = 500) {
    const message = error instanceof Error ? error.message : error;
    return ResponseContract.send(res, ResponseContract.error(message, status));
  }

  /**
   * Send a not found response
   * @param {Object} res - Express response object
   * @param {String} message - The message to send in response
   */
  sendNotFound(res, message = 'Not found') {
    return ResponseContract.send(res, ResponseContract.notFound(message));
  }

  /**
   * Send a forbidden response
   * @param {Object} res - Express response object
   * @param {String} message - The message to send in response
   */
  sendForbidden(res, message = 'Forbidden') { 
    return ResponseContract.send(res, ResponseContract.forbidden(message));
  }

  /**
   * Send a bad request response
   * @param {Object} res - Express response object
   * @param {String} message - The message to send in response
   */
  sendBadRequest(res, message = 'Bad request') {
    return ResponseContract.send(res, ResponseContract.badRequest(message));
  }

  /**
   * Send a created response
   * @param {Object} res - Express response object
   * @param {*} data - Data to send in response
   */
  sendCreated(res, data) {
    return ResponseContract.send(res, ResponseContract.success(data, 'Resource created successfully', 201));
  }

  /**
   * Send a no content response
   * @param {Object} res - Express response object
   */
  sendNoContent(res) {
    return res.status(204).end();
  }

  /**
   * Send a partial content response
   * @param {Object} res - Express response object
   * @param {*} data - Data to send in response
   */
  sendPartialContent(res, data) {
    return ResponseContract.send(res, ResponseContract.success(data, 'Partial content', 206));
  }
}

module.exports = BaseController; 
