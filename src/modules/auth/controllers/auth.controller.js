const BaseController = require('../../../core/controllers/BaseController');
const AuthService = require('../services/auth.service');
const authValidations = require('../validations/auth.validations');
const Logger = require('../../../core/logger');

/**
 * AuthController for handling authentication endpoints
 */
class AuthController extends BaseController {
  /**
   * Create a new AuthController instance
   * @param {Object} models - Database models
   */
  constructor(models) {
    const authService = new AuthService(models);
    super(authService);
    this.models = models;
  }

  /**
   * Override validate method to provide method-specific validation
   * @param {String} methodName - The controller method name
   * @param {Object} data - The data to validate
   * @returns {Object} Validation result
   */
  validate(methodName, data) {
    switch (methodName) {
      case this.login.name:
        return { 
          success: true, 
          data: authValidations.loginSchema.parse(data) 
        };
        
      case this.refreshToken.name:
        return { 
          success: true, 
          data: authValidations.refreshTokenSchema.parse(data) 
        };
        
      default:
        return super.validate(methodName, data);
    }
  }

  /**
   * Login endpoint
   * @param {Request} req - Express request object
   * @param {Response} res - Express response object
   */
  async login(req, res) {
    try {
      const { email, password } = req.body;
      
      const result = await this.service.login(email, password);
      
      if (!result.success) {
        return this.sendError(res, result.message, 401);
      }
      
      // Format successful response
      return this.sendSuccess(res, {
        user: result.user,
        token: result.token,
        expiresAt: result.expiresAt,
        refreshToken: result.refreshToken
      });
    } catch (error) {
      Logger.error('Login controller error', { error: error.message, stack: error.stack });
      return this.handleError(error, res);
    }
  }

  /**
   * Refresh token endpoint
   * @param {Request} req - Express request object
   * @param {Response} res - Express response object
   */
  async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;
      
      const result = await this.service.refreshToken(refreshToken);
      
      if (!result.success) {
        return this.sendError(res, result.message, 401);
      }
      
      // Return new token
      return this.sendSuccess(res, {
        token: result.token,
        expiresAt: result.expiresAt
      });
    } catch (error) {
      Logger.error('Refresh token controller error', { error: error.message, stack: error.stack });
      return this.handleError(error, res);
    }
  }

  /**
   * Logout endpoint (optional)
   * @param {Request} req - Express request object
   * @param {Response} res - Express response object
   */
  async logout(req, res) {
    try {
      // Get user ID from token
      const userId = req.user.id;
      
      // Invalidate tokens (in a full implementation)
      await this.service.invalidateTokens(userId);
      
      Logger.info('User logged out', { userId });
      
      return this.sendSuccess(res, { message: 'Logged out successfully' });
    } catch (error) {
      Logger.error('Logout controller error', { error: error.message, stack: error.stack });
      return this.handleError(error, res);
    }
  }
}

module.exports = AuthController; 