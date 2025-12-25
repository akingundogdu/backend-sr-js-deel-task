const AuthService = require('../../../../../src/modules/auth/services/auth.service');
const jwtService = require('../../../../../src/core/auth/jwt.service');
const Logger = require('../../../../../src/core/logger');
const { AuthorizationError, NotFoundError } = require('../../../../../src/core/errors');

jest.mock('../../../../../src/core/auth/jwt.service');
jest.mock('../../../../../src/core/logger');

describe('AuthService', () => {
  let authService;
  let mockModels;
  let mockProfile;
  
  beforeEach(() => {
    // Create mock Profile model
    mockProfile = {
      findOne: jest.fn(),
      findByPk: jest.fn()
    };
    
    // Create mock models object
    mockModels = {
      Profile: mockProfile
    };
    
    // Create AuthService instance with mocked dependencies
    authService = new AuthService(mockModels);
    
    // Reset all mocks
    jest.clearAllMocks();
  });
  
  describe('login', () => {
    it('should successfully authenticate a user with valid credentials', async () => {
      // Arrange
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        type: 'client',
        firstName: 'Test',
        lastName: 'User'
      };
      
      mockProfile.findOne.mockResolvedValue(mockUser);
      
      jwtService.generateToken.mockReturnValue({
        token: 'fake-token',
        expiresAt: new Date(Date.now() + 3600000)
      });
      
      jwtService.generateRefreshToken.mockReturnValue({
        refreshToken: 'fake-refresh-token',
        expiresAt: new Date(Date.now() + 86400000)
      });
      
      // Act
      const result = await authService.login('test@example.com', 'password123');
      
      // Assert
      expect(result).toBeInstanceOf(Object);
      expect(result.success).toBe(true);
      expect(result.user).toMatchObject({
        id: mockUser.id,
        email: mockUser.email,
        type: mockUser.type,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName
      });
      expect(result.token).toBe('fake-token');
      expect(result.refreshToken).toBe('fake-refresh-token');
      
      // Verify Logger was called
      expect(Logger.info).toHaveBeenCalledTimes(1);
    });
    
    it('should return error response when user is not found', async () => {
      // Arrange
      mockProfile.findOne.mockResolvedValue(null);
      
      // Act
      const result = await authService.login('nonexistent@example.com', 'password123');
      
      // Assert
      expect(result).toBeInstanceOf(Object);
      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid email or password');
      
      // Verify Logger was called
      expect(Logger.warn).toHaveBeenCalledTimes(1);
    });
    
    it('should return error response when password is incorrect', async () => {
      // Arrange
      const mockUser = {
        id: 1,
        email: 'test@example.com'
      };
      
      mockProfile.findOne.mockResolvedValue(mockUser);
      
      // Act
      const result = await authService.login('test@example.com', 'wrong-password');
      
      // Assert
      expect(result).toBeInstanceOf(Object);
      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid email or password');
      
      // Verify Logger was called
      expect(Logger.warn).toHaveBeenCalledTimes(1);
    });
    
    it('should rethrow unexpected errors', async () => {
      // Arrange
      const expectedError = new Error('Database connection error');
      mockProfile.findOne.mockRejectedValue(expectedError);
      
      // Act & Assert
      await expect(authService.login('test@example.com', 'password123')).rejects.toThrow(expectedError);
      expect(Logger.error).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('refreshToken', () => {
    it('should successfully refresh a token with valid refresh token', async () => {
      // Arrange
      const userId = 1;
      const tokenVersion = 1;
      
      const mockUser = {
        id: userId,
        tokenVersion: tokenVersion
      };
      
      jwtService.verifyRefreshToken.mockReturnValue({
        id: userId,
        version: tokenVersion
      });
      
      mockProfile.findByPk.mockResolvedValue(mockUser);
      
      jwtService.generateToken.mockReturnValue({
        token: 'new-fake-token',
        expiresAt: new Date(Date.now() + 3600000)
      });
      
      // Act
      const result = await authService.refreshToken('valid-refresh-token');
      
      // Assert
      expect(result).toBeInstanceOf(Object);
      expect(result.success).toBe(true);
      expect(result.token).toBe('new-fake-token');
      expect(result).toHaveProperty('expiresAt');
      
      // Verify Logger was called
      expect(Logger.info).toHaveBeenCalledTimes(1);
    });
    
    it('should return error response when refresh token is invalid', async () => {
      // Arrange
      jwtService.verifyRefreshToken.mockReturnValue(null);
      
      // Act
      const result = await authService.refreshToken('invalid-refresh-token');
      
      // Assert
      expect(result).toBeInstanceOf(Object);
      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid refresh token');
      
      // Verify Logger was called
      expect(Logger.warn).toHaveBeenCalledTimes(1);
    });
    
    it('should return error response when user is not found', async () => {
      // Arrange
      jwtService.verifyRefreshToken.mockReturnValue({
        id: 999,
        version: 1
      });
      
      mockProfile.findByPk.mockResolvedValue(null);
      
      // Act
      const result = await authService.refreshToken('valid-refresh-token');
      
      // Assert
      expect(result).toBeInstanceOf(Object);
      expect(result.success).toBe(false);
      expect(result.message).toBe('User not found');
      
      // Verify Logger was called
      expect(Logger.warn).toHaveBeenCalledTimes(1);
    });
    
    it('should return error response when token version is invalid', async () => {
      // Arrange
      const userId = 1;
      
      jwtService.verifyRefreshToken.mockReturnValue({
        id: userId,
        version: 1
      });
      
      const mockUser = {
        id: userId,
        tokenVersion: 2 // Different version
      };
      
      mockProfile.findByPk.mockResolvedValue(mockUser);
      
      // Act
      const result = await authService.refreshToken('outdated-refresh-token');
      
      // Assert
      expect(result).toBeInstanceOf(Object);
      expect(result.success).toBe(false);
      expect(result.message).toBe('Token has been invalidated');
      
      // Verify Logger was called
      expect(Logger.warn).toHaveBeenCalledTimes(1);
    });
    
    it('should rethrow unexpected errors', async () => {
      // Arrange
      const expectedError = new Error('Database connection error');
      
      jwtService.verifyRefreshToken.mockReturnValue({
        id: 1,
        version: 1
      });
      
      mockProfile.findByPk.mockRejectedValue(expectedError);
      
      // Act & Assert
      await expect(authService.refreshToken('valid-refresh-token')).rejects.toThrow(expectedError);
      expect(Logger.error).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('invalidateTokens', () => {
    it('should successfully invalidate tokens for a user', async () => {
      // Arrange
      const userId = 1;
      const mockUser = {
        id: userId,
        save: jest.fn().mockResolvedValue()
      };
      
      mockProfile.findByPk.mockResolvedValue(mockUser);
      
      // Act
      const result = await authService.invalidateTokens(userId);
      
      // Assert
      expect(result).toBe(true);
      
      // Verify Logger was called
      expect(Logger.info).toHaveBeenCalledTimes(1);
    });
    
    it('should throw NotFoundError when user does not exist', async () => {
      // Arrange
      mockProfile.findByPk.mockResolvedValue(null);
      
      // Act & Assert
      await expect(authService.invalidateTokens(999)).rejects.toThrow(NotFoundError);
      expect(Logger.warn).toHaveBeenCalledTimes(1);
    });
    
    it('should rethrow unexpected errors', async () => {
      // Arrange
      const expectedError = new Error('Database connection error');
      mockProfile.findByPk.mockRejectedValue(expectedError);
      
      // Act & Assert
      await expect(authService.invalidateTokens(1)).rejects.toThrow(expectedError);
      expect(Logger.error).toHaveBeenCalledTimes(1);
    });
  });
}); 