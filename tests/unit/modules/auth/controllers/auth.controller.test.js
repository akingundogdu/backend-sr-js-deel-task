const AuthController = require('../../../../../src/modules/auth/controllers/auth.controller');
const AuthService = require('../../../../../src/modules/auth/services/auth.service');
const authValidations = require('../../../../../src/modules/auth/validations/auth.validations');
const Logger = require('../../../../../src/core/logger');

// Mock dependencies
jest.mock('../../../../../src/modules/auth/services/auth.service');
jest.mock('../../../../../src/modules/auth/validations/auth.validations');
jest.mock('../../../../../src/core/logger');

describe('AuthController', () => {
  let authController;
  let mockModels;
  let mockReq;
  let mockRes;
  
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create mock models
    mockModels = {
      Profile: {}
    };
    
    // Create mock request and response
    mockReq = {
      body: {},
      user: { id: 1 }
    };
    
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    
    // Mock AuthService constructor and methods
    AuthService.mockImplementation(() => {
      return {
        login: jest.fn(),
        refreshToken: jest.fn(),
        invalidateTokens: jest.fn()
      };
    });
    
    // Mock validation schemas
    authValidations.loginSchema = {
      parse: jest.fn().mockImplementation(data => data)
    };
    
    authValidations.refreshTokenSchema = {
      parse: jest.fn().mockImplementation(data => data)
    };
    
    // Create controller instance
    authController = new AuthController(mockModels);
  });
  
  describe('constructor', () => {
    it('should initialize with AuthService and models', () => {
      // Assert
      expect(AuthService).toHaveBeenCalledWith(mockModels);
      expect(authController.service).toBeDefined();
      expect(authController.models).toBe(mockModels);
    });
  });
  
  describe('validate', () => {
    it('should use loginSchema for login method', () => {
      // Arrange
      const data = { email: 'test@example.com', password: 'password123' };
      
      // Act
      const result = authController.validate('login', data);
      
      // Assert
      expect(authValidations.loginSchema.parse).toHaveBeenCalledWith(data);
      expect(result).toEqual({ success: true, data });
    });
    
    it('should use refreshTokenSchema for refreshToken method', () => {
      // Arrange
      const data = { refreshToken: 'valid-refresh-token' };
      
      // Act
      const result = authController.validate('refreshToken', data);
      
      // Assert
      expect(authValidations.refreshTokenSchema.parse).toHaveBeenCalledWith(data);
      expect(result).toEqual({ success: true, data });
    });
    
    it('should use parent validate for other methods', () => {
      // Arrange
      const data = { foo: 'bar' };
      
      // Act
      const result = authController.validate('someOtherMethod', data);
      
      // Assert
      expect(result).toEqual({ success: true, data });
    });
  });
  
  describe('login', () => {
    it('should return token and user data on successful login', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'password123';
      const loginResult = {
        success: true,
        user: { id: 1, email, name: 'Test User' },
        token: 'fake-token',
        expiresAt: new Date(),
        refreshToken: 'fake-refresh-token'
      };
      
      mockReq.body = { email, password };
      authController.service.login.mockResolvedValue(loginResult);
      
      // Mock sendSuccess to inspect what it would send
      authController.sendSuccess = jest.fn();
      
      // Act
      await authController.login(mockReq, mockRes);
      
      // Assert
      expect(authController.service.login).toHaveBeenCalledWith(email, password);
      expect(authController.sendSuccess).toHaveBeenCalledWith(
        mockRes,
        {
          user: loginResult.user,
          token: loginResult.token,
          expiresAt: loginResult.expiresAt,
          refreshToken: loginResult.refreshToken
        }
      );
    });
    
    it('should return error response on failed login', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'wrong-password';
      const loginResult = {
        success: false,
        message: 'Invalid email or password'
      };
      
      mockReq.body = { email, password };
      authController.service.login.mockResolvedValue(loginResult);
      
      // Mock sendError to inspect what it would send
      authController.sendError = jest.fn();
      
      // Act
      await authController.login(mockReq, mockRes);
      
      // Assert
      expect(authController.service.login).toHaveBeenCalledWith(email, password);
      expect(authController.sendError).toHaveBeenCalledWith(
        mockRes,
        loginResult.message,
        401
      );
    });
    
    it('should handle unexpected errors', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'password123';
      const error = new Error('Database error');
      
      mockReq.body = { email, password };
      authController.service.login.mockRejectedValue(error);
      
      // Mock handleError to inspect what it would send
      authController.handleError = jest.fn();
      
      // Act
      await authController.login(mockReq, mockRes);
      
      // Assert
      expect(authController.service.login).toHaveBeenCalledWith(email, password);
      expect(Logger.error).toHaveBeenCalled();
      expect(authController.handleError).toHaveBeenCalledWith(error, mockRes);
    });
  });
  
  describe('refreshToken', () => {
    it('should return new token on successful refresh', async () => {
      // Arrange
      const refreshTokenValue = 'valid-refresh-token';
      const refreshResult = {
        success: true,
        token: 'new-token',
        expiresAt: new Date()
      };
      
      mockReq.body = { refreshToken: refreshTokenValue };
      authController.service.refreshToken.mockResolvedValue(refreshResult);
      
      // Mock sendSuccess to inspect what it would send
      authController.sendSuccess = jest.fn();
      
      // Act
      await authController.refreshToken(mockReq, mockRes);
      
      // Assert
      expect(authController.service.refreshToken).toHaveBeenCalledWith(refreshTokenValue);
      expect(authController.sendSuccess).toHaveBeenCalledWith(
        mockRes,
        {
          token: refreshResult.token,
          expiresAt: refreshResult.expiresAt
        }
      );
    });
    
    it('should return error response on failed token refresh', async () => {
      // Arrange
      const refreshTokenValue = 'invalid-refresh-token';
      const refreshResult = {
        success: false,
        message: 'Invalid refresh token'
      };
      
      mockReq.body = { refreshToken: refreshTokenValue };
      authController.service.refreshToken.mockResolvedValue(refreshResult);
      
      // Mock sendError to inspect what it would send
      authController.sendError = jest.fn();
      
      // Act
      await authController.refreshToken(mockReq, mockRes);
      
      // Assert
      expect(authController.service.refreshToken).toHaveBeenCalledWith(refreshTokenValue);
      expect(authController.sendError).toHaveBeenCalledWith(
        mockRes,
        refreshResult.message,
        401
      );
    });
    
    it('should handle unexpected errors', async () => {
      // Arrange
      const refreshTokenValue = 'valid-refresh-token';
      const error = new Error('Token verification error');
      
      mockReq.body = { refreshToken: refreshTokenValue };
      authController.service.refreshToken.mockRejectedValue(error);
      
      // Mock handleError to inspect what it would send
      authController.handleError = jest.fn();
      
      // Act
      await authController.refreshToken(mockReq, mockRes);
      
      // Assert
      expect(authController.service.refreshToken).toHaveBeenCalledWith(refreshTokenValue);
      expect(Logger.error).toHaveBeenCalled();
      expect(authController.handleError).toHaveBeenCalledWith(error, mockRes);
    });
  });
  
  describe('logout', () => {
    it('should invalidate tokens and return success message', async () => {
      // Arrange
      const userId = 1;
      mockReq.user = { id: userId };
      
      authController.service.invalidateTokens.mockResolvedValue(true);
      
      // Mock sendSuccess to inspect what it would send
      authController.sendSuccess = jest.fn();
      
      // Act
      await authController.logout(mockReq, mockRes);
      
      // Assert
      expect(authController.service.invalidateTokens).toHaveBeenCalledWith(userId);
      expect(Logger.info).toHaveBeenCalled();
      expect(authController.sendSuccess).toHaveBeenCalledWith(
        mockRes,
        { message: 'Logged out successfully' }
      );
    });
    
    it('should handle unexpected errors', async () => {
      // Arrange
      const userId = 1;
      mockReq.user = { id: userId };
      
      const error = new Error('Database error');
      authController.service.invalidateTokens.mockRejectedValue(error);
      
      // Mock handleError to inspect what it would send
      authController.handleError = jest.fn();
      
      // Act
      await authController.logout(mockReq, mockRes);
      
      // Assert
      expect(authController.service.invalidateTokens).toHaveBeenCalledWith(userId);
      expect(Logger.error).toHaveBeenCalled();
      expect(authController.handleError).toHaveBeenCalledWith(error, mockRes);
    });
  });
}); 