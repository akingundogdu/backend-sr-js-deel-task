const errorHandler = require('../../../src/middleware/errorHandler');
const Logger = require('../../../src/core/logger');
const ResponseContract = require('../../../src/core/common/ResponseContract');
const { 
  ApplicationError, 
  NotFoundError,
  BadRequestError,
  ValidationError
} = require('../../../src/core/errors');

jest.mock('../../../src/core/logger');
jest.mock('../../../src/core/common/ResponseContract');

describe('errorHandler middleware', () => {
  let mockReq;
  let mockRes;
  let mockNext;
  
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock Express request
    mockReq = {
      id: 'test-request-id',
      method: 'GET',
      originalUrl: '/api/test',
      ip: '127.0.0.1',
      user: { id: 123 }
    };
    
    // Mock Express response
    mockRes = {
      headersSent: false,
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    
    // Mock Express next function
    mockNext = jest.fn();
    
    // Mock ResponseContract.send
    ResponseContract.send.mockImplementation((res, data) => {
      return res;
    });
    
    // Mock ResponseContract.error
    ResponseContract.error.mockImplementation((message, statusCode, metadata) => {
      return { 
        success: false, 
        message, 
        statusCode, 
        metadata 
      };
    });
    
    // Mock ResponseContract.validationError
    ResponseContract.validationError.mockImplementation((message, errors) => {
      return { 
        success: false, 
        message, 
        statusCode: 400, 
        errors 
      };
    });
    
    // Mock ResponseContract.badRequest
    ResponseContract.badRequest.mockImplementation((message) => {
      return { 
        success: false, 
        message, 
        statusCode: 400 
      };
    });
  });
  
  it('should pass to next middleware if headers already sent', () => {
    // Arrange
    mockRes.headersSent = true;
    const error = new Error('Test error');
    
    // Act
    errorHandler(error, mockReq, mockRes, mockNext);
    
    // Assert
    expect(mockNext).toHaveBeenCalledWith(error);
    expect(ResponseContract.send).not.toHaveBeenCalled();
  });
  
  it('should log client error as warning for ApplicationError with status < 500', () => {
    // Arrange
    const error = new ApplicationError('Custom application error', 400);
    
    // Act
    errorHandler(error, mockReq, mockRes, mockNext);
    
    // Assert
    expect(Logger.warn).toHaveBeenCalledWith(error, expect.objectContaining({
      requestId: mockReq.id,
      userId: mockReq.user.id
    }));
    expect(Logger.error).not.toHaveBeenCalled();
  });
  
  it('should log server error as error for other errors', () => {
    // Arrange
    const error = new Error('Server error');
    
    // Act
    errorHandler(error, mockReq, mockRes, mockNext);
    
    // Assert
    expect(Logger.error).toHaveBeenCalledWith(error, expect.objectContaining({
      requestId: mockReq.id,
      userId: mockReq.user.id
    }));
    expect(Logger.warn).not.toHaveBeenCalled();
  });
  
  it('should handle ApplicationError with correct status code and metadata', () => {
    // Arrange
    const error = new NotFoundError('Resource not found', 'User', 123);
    error.metadata = { additionalInfo: 'test' };
    
    // Act
    errorHandler(error, mockReq, mockRes, mockNext);
    
    // Assert
    expect(ResponseContract.error).toHaveBeenCalledWith(
      error.message,
      error.statusCode,
      error.metadata
    );
    expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.any(Object));
  });
  
  it('should handle SequelizeValidationError properly', () => {
    // Arrange
    const sequelizeError = {
      name: 'SequelizeValidationError',
      errors: [
        { path: 'email', message: 'Email is required' },
        { path: 'password', message: 'Password is too short' }
      ]
    };
    
    // Act
    errorHandler(sequelizeError, mockReq, mockRes, mockNext);
    
    // Assert
    expect(ResponseContract.validationError).toHaveBeenCalledWith(
      'Database validation error',
      [
        { field: 'email', message: 'Email is required' },
        { field: 'password', message: 'Password is too short' }
      ]
    );
    expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.any(Object));
  });
  
  it('should handle SequelizeUniqueConstraintError properly', () => {
    // Arrange
    const sequelizeError = {
      name: 'SequelizeUniqueConstraintError',
      errors: [
        { path: 'email', message: 'Email must be unique' }
      ]
    };
    
    // Act
    errorHandler(sequelizeError, mockReq, mockRes, mockNext);
    
    // Assert
    expect(ResponseContract.validationError).toHaveBeenCalledWith(
      'Database validation error',
      [
        { field: 'email', message: 'Email must be unique' }
      ]
    );
    expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.any(Object));
  });
  
  it('should handle JSON syntax errors', () => {
    // Arrange
    const syntaxError = new SyntaxError('Invalid JSON');
    syntaxError.status = 400;
    syntaxError.body = '{invalid json}';
    
    // Act
    errorHandler(syntaxError, mockReq, mockRes, mockNext);
    
    // Assert
    expect(ResponseContract.badRequest).toHaveBeenCalledWith('Invalid JSON in request body');
    expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.any(Object));
  });
  
  it('should handle ZodError properly', () => {
    // Arrange
    const zodError = {
      name: 'ZodError',
      errors: [
        { path: ['email'], message: 'Invalid email' },
        { path: ['age'], message: 'Must be at least 18' }
      ]
    };
    
    // Act
    errorHandler(zodError, mockReq, mockRes, mockNext);
    
    // Assert
    expect(ResponseContract.validationError).toHaveBeenCalledWith(
      'Validation error',
      zodError.errors
    );
    expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.any(Object));
  });
  
  it('should handle generic errors in production with generic message', () => {
    // Arrange
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    
    const error = new Error('Detailed server error');
    error.stack = 'Error stack trace';
    
    // Act
    errorHandler(error, mockReq, mockRes, mockNext);
    
    // Assert
    expect(ResponseContract.error).toHaveBeenCalledWith(
      'Internal server error',
      500,
      null
    );
    expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.any(Object));
    
    // Restore env
    process.env.NODE_ENV = originalEnv;
  });
  
  it('should include error details in non-production environment', () => {
    // Arrange
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    
    const error = new Error('Detailed server error');
    error.stack = 'Error stack trace';
    
    // Act
    errorHandler(error, mockReq, mockRes, mockNext);
    
    // Assert
    expect(ResponseContract.error).toHaveBeenCalledWith(
      'Detailed server error',
      500,
      {
        name: 'Error',
        stack: 'Error stack trace'
      }
    );
    expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.any(Object));
    
    // Restore env
    process.env.NODE_ENV = originalEnv;
  });
}); 