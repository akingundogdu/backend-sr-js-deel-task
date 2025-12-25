const { jwtAuth, authorize } = require('../../../src/middleware/jwtAuth');
const jwtService = require('../../../src/core/auth/jwt.service');
const jwtConfig = require('../../../src/config/jwt.config');
const Logger = require('../../../src/core/logger');
const ResponseContract = require('../../../src/core/common/ResponseContract');

// Mock dependencies
jest.mock('../../../src/core/auth/jwt.service');
jest.mock('../../../src/config/jwt.config');
jest.mock('../../../src/core/logger');
jest.mock('../../../src/core/common/ResponseContract');

describe('JWT Authentication Middleware', () => {
  let mockReq;
  let mockRes;
  let mockNext;
  
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Mock request
    mockReq = {
      headers: {
        authorization: 'Bearer valid-token'
      },
      path: '/api/test',
      method: 'GET',
      ip: '127.0.0.1'
    };
    
    // Mock response
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    
    // Mock next function
    mockNext = jest.fn();
    
    // Mock JWT service
    jwtService.verifyToken = jest.fn().mockImplementation((token) => {
      if (token === 'valid-token') {
        return { id: 1, email: 'test@example.com', role: 'user' };
      }
      return null;
    });
    
    // Mock JWT config
    jwtConfig.bypassAuth = false;
    
    // Mock ResponseContract
    ResponseContract.unauthorized = jest.fn().mockReturnValue({ status: 401, message: 'Unauthorized' });
    ResponseContract.forbidden = jest.fn().mockReturnValue({ status: 403, message: 'Forbidden' });
    ResponseContract.error = jest.fn().mockReturnValue({ status: 500, message: 'Server Error' });
    ResponseContract.send = jest.fn();
  });
  
  describe('jwtAuth', () => {
    it('should set user on request when token is valid', async () => {
      // Arrange
      const decodedUser = { id: 1, email: 'test@example.com', role: 'user' };
      
      // Act
      await jwtAuth(mockReq, mockRes, mockNext);
      
      // Assert
      expect(jwtService.verifyToken).toHaveBeenCalledWith('valid-token');
      expect(mockReq.user).toEqual(decodedUser);
      expect(mockNext).toHaveBeenCalled();
      expect(ResponseContract.send).not.toHaveBeenCalled();
    });
    
    it('should respond with unauthorized when authorization header is missing', async () => {
      // Arrange
      mockReq.headers.authorization = undefined;
      
      // Act
      await jwtAuth(mockReq, mockRes, mockNext);
      
      // Assert
      expect(ResponseContract.unauthorized).toHaveBeenCalledWith(expect.stringContaining('Missing or invalid token'));
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
      expect(mockNext).not.toHaveBeenCalled();
    });
    
    it('should respond with unauthorized when authorization header format is invalid', async () => {
      // Arrange
      mockReq.headers.authorization = 'InvalidFormat';
      
      // Act
      await jwtAuth(mockReq, mockRes, mockNext);
      
      // Assert
      expect(ResponseContract.unauthorized).toHaveBeenCalledWith(expect.stringContaining('Missing or invalid token'));
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
      expect(mockNext).not.toHaveBeenCalled();
    });
    
    it('should respond with unauthorized when token is invalid', async () => {
      // Arrange
      mockReq.headers.authorization = 'Bearer invalid-token';
      
      // Act
      await jwtAuth(mockReq, mockRes, mockNext);
      
      // Assert
      expect(jwtService.verifyToken).toHaveBeenCalledWith('invalid-token');
      expect(ResponseContract.unauthorized).toHaveBeenCalledWith(expect.stringContaining('Invalid or expired token'));
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
      expect(mockNext).not.toHaveBeenCalled();
    });
    
    it('should bypass authentication when bypassAuth is true', async () => {
      // Arrange
      jwtConfig.bypassAuth = true;
      
      // Act
      await jwtAuth(mockReq, mockRes, mockNext);
      
      // Assert
      expect(Logger.warn).toHaveBeenCalled();
      expect(mockReq.user).toEqual({ id: 1, type: 'client', role: 'admin', bypass: true });
      expect(mockNext).toHaveBeenCalled();
      expect(jwtService.verifyToken).not.toHaveBeenCalled();
    });
    
    it('should handle unexpected errors', async () => {
      // Arrange
      const error = new Error('Unexpected error');
      jwtService.verifyToken.mockImplementationOnce(() => {
        throw error;
      });
      
      // Act
      await jwtAuth(mockReq, mockRes, mockNext);
      
      // Assert
      expect(Logger.error).toHaveBeenCalledWith(expect.stringContaining('JWT authentication error'), expect.anything());
      expect(ResponseContract.error).toHaveBeenCalledWith('Authentication error', 500);
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
  
  describe('authorize', () => {
    it('should allow access when user has required role', () => {
      // Arrange
      mockReq.user = { id: 1, role: 'admin' };
      const middleware = authorize(['admin', 'manager']);
      
      // Act
      middleware(mockReq, mockRes, mockNext);
      
      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(ResponseContract.send).not.toHaveBeenCalled();
    });
    
    it('should allow access when roles array is empty', () => {
      // Arrange
      mockReq.user = { id: 1, role: 'user' };
      const middleware = authorize([]);
      
      // Act
      middleware(mockReq, mockRes, mockNext);
      
      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(ResponseContract.send).not.toHaveBeenCalled();
    });
    
    it('should convert string role to array', () => {
      // Arrange
      mockReq.user = { id: 1, role: 'admin' };
      const middleware = authorize('admin');
      
      // Act
      middleware(mockReq, mockRes, mockNext);
      
      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(ResponseContract.send).not.toHaveBeenCalled();
    });
    
    it('should deny access when user does not have required role', () => {
      // Arrange
      mockReq.user = { id: 1, role: 'user' };
      const middleware = authorize(['admin', 'manager']);
      
      // Act
      middleware(mockReq, mockRes, mockNext);
      
      // Assert
      expect(Logger.warn).toHaveBeenCalled();
      expect(ResponseContract.forbidden).toHaveBeenCalledWith(expect.stringContaining('Access denied'));
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
      expect(mockNext).not.toHaveBeenCalled();
    });
    
    it('should deny access when user is not authenticated', () => {
      // Arrange
      mockReq.user = undefined;
      const middleware = authorize(['user']);
      
      // Act
      middleware(mockReq, mockRes, mockNext);
      
      // Assert
      expect(Logger.warn).toHaveBeenCalled();
      expect(ResponseContract.forbidden).toHaveBeenCalledWith(expect.stringContaining('Access denied'));
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
      expect(mockNext).not.toHaveBeenCalled();
    });
    
    it('should bypass authorization when user has bypass flag and bypassAuth is true', () => {
      // Arrange
      mockReq.user = { id: 1, role: 'user', bypass: true };
      jwtConfig.bypassAuth = true;
      const middleware = authorize(['admin']);
      
      // Act
      middleware(mockReq, mockRes, mockNext);
      
      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(ResponseContract.send).not.toHaveBeenCalled();
    });
  });
}); 