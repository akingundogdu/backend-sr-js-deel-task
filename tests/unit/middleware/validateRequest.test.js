const validateRequest = require('../../../src/middleware/validateRequest');
const { z } = require('zod');

// Mock ResponseContract
jest.mock('../../../src/core/common/ResponseContract', () => {
  return {
    badRequest: jest.fn().mockImplementation((message) => ({ 
      status: 400, 
      success: false, 
      message 
    })),
    send: jest.fn((res, responseObject) => {
      res.status(responseObject.status).json({
        success: responseObject.success,
        message: responseObject.message
      });
      return res;
    })
  };
});

describe('validateRequest middleware', () => {
  let mockReq;
  let mockRes;
  let mockNext;
  let mockController;
  let mockControllerMethod;
  
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock request object
    mockReq = {
      query: {},
      app: {
        get: jest.fn().mockReturnValue({})
      },
      route: {
        path: '/test'
      }
    };
    
    // Mock response object
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    
    // Mock next function
    mockNext = jest.fn();
    
    // Create mock controller method with name property
    mockControllerMethod = function testMethod() {};
    
    // Mock controller with validate method
    mockController = {
      validate: jest.fn()
    };
    
    // Set up controller in app settings
    mockReq.app.get.mockReturnValue({ '/test': mockController });
  });
  
  it('should call next() if validation succeeds', () => {
    // Arrange
    mockReq.query = { name: 'John' };
    mockController.validate.mockReturnValue({ success: true, data: { name: 'John' } });
    
    // Act
    const middleware = validateRequest(mockControllerMethod);
    middleware(mockReq, mockRes, mockNext);
    
    // Assert
    expect(mockController.validate).toHaveBeenCalledWith('testMethod', mockReq.query);
    expect(mockReq.validated).toBeDefined();
    expect(mockReq.validated.query).toEqual({ name: 'John' });
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });
  
  it('should return 400 if validation fails', () => {
    // Arrange
    const errorMessage = 'Name is required';
    mockReq.query = { name: '' };
    mockController.validate.mockReturnValue({ success: false, error: errorMessage });
    
    // Get ResponseContract mock to test integration
    const ResponseContract = require('../../../src/core/common/ResponseContract');
    
    // Act
    const middleware = validateRequest(mockControllerMethod);
    middleware(mockReq, mockRes, mockNext);
    
    // Assert
    expect(mockController.validate).toHaveBeenCalledWith('testMethod', mockReq.query);
    expect(ResponseContract.badRequest).toHaveBeenCalledWith(errorMessage);
    expect(ResponseContract.send).toHaveBeenCalled();
    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({
      success: false,
      message: errorMessage
    });
    expect(mockNext).not.toHaveBeenCalled();
  });
  
  it('should call next() if controller is not found', () => {
    // Arrange
    mockReq.app.get.mockReturnValue({});
    
    // Act
    const middleware = validateRequest(mockControllerMethod);
    middleware(mockReq, mockRes, mockNext);
    
    // Assert
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });
  
  it('should call next() if controller has no validate method', () => {
    // Arrange
    mockReq.app.get.mockReturnValue({ '/test': {} });
    
    // Act
    const middleware = validateRequest(mockControllerMethod);
    middleware(mockReq, mockRes, mockNext);
    
    // Assert
    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });
  
  it('should validate request body when source is "body"', () => {
    // Arrange
    mockReq.body = { email: 'test@example.com' };
    mockController.validate.mockReturnValue({ success: true, data: { email: 'test@example.com' } });
    
    // Act
    const middleware = validateRequest(mockControllerMethod, 'body');
    middleware(mockReq, mockRes, mockNext);
    
    // Assert
    expect(mockController.validate).toHaveBeenCalledWith('testMethod', mockReq.body);
    expect(mockReq.validated).toBeDefined();
    expect(mockReq.validated.body).toEqual({ email: 'test@example.com' });
    expect(mockNext).toHaveBeenCalled();
  });
}); 