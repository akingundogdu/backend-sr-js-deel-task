const ResponseContract = require('../../../../src/core/common/ResponseContract');

describe('ResponseContract', () => {
  describe('success', () => {
    it('should generate a success response with default values', () => {
      const response = ResponseContract.success();
      
      expect(response).toEqual({
        status: 200,
        success: true,
        message: 'Operation completed successfully',
        data: null
      });
    });
    
    it('should generate a success response with custom values', () => {
      const data = { id: 1, name: 'Test' };
      const message = 'Custom success message';
      const statusCode = 201;
      
      const response = ResponseContract.success(data, message, statusCode);
      
      expect(response).toEqual({
        status: statusCode,
        success: true,
        message,
        data
      });
    });
  });
  
  describe('error', () => {
    it('should generate an error response with default values', () => {
      const message = 'Error message';
      const response = ResponseContract.error(message);
      
      expect(response).toEqual({
        status: 500,
        success: false,
        message,
        errors: null
      });
    });
    
    it('should generate an error response with custom values', () => {
      const message = 'Custom error message';
      const statusCode = 400;
      const errors = { field: 'Invalid field' };
      
      const response = ResponseContract.error(message, statusCode, errors);
      
      expect(response).toEqual({
        status: statusCode,
        success: false,
        message,
        errors
      });
    });
  });
  
  describe('notFound', () => {
    it('should generate a not found response with default message', () => {
      const response = ResponseContract.notFound();
      
      expect(response).toEqual({
        status: 404,
        success: false,
        message: 'Resource not found',
        errors: null
      });
    });
    
    it('should generate a not found response with custom message', () => {
      const message = 'Custom not found message';
      const response = ResponseContract.notFound(message);
      
      expect(response).toEqual({
        status: 404,
        success: false,
        message,
        errors: null
      });
    });
  });
  
  describe('badRequest', () => {
    it('should generate a bad request response', () => {
      const message = 'Custom bad request message';
      const response = ResponseContract.badRequest(message);
      
      expect(response).toEqual({
        status: 400,
        success: false,
        message,
        errors: null
      });
    });
  });
  
  describe('validationError', () => {
    it('should generate a validation error response', () => {
      const errors = { field: 'Field is required' };
      const response = ResponseContract.validationError('Validation failed', errors);
      
      expect(response).toEqual({
        status: 400,
        success: false,
        message: 'Validation failed',
        errors
      });
    });
  });
  
  describe('unauthorized', () => {
    it('should generate an unauthorized response', () => {
      const response = ResponseContract.unauthorized();
      
      expect(response).toEqual({
        status: 401,
        success: false,
        message: 'Authentication required',
        errors: null
      });
    });
  });
  
  describe('forbidden', () => {
    it('should generate a forbidden response', () => {
      const response = ResponseContract.forbidden();
      
      expect(response).toEqual({
        status: 403,
        success: false,
        message: 'Access forbidden',
        errors: null
      });
    });
  });
  
  describe('send', () => {
    it('should call res.status and res.json with correct parameters', () => {
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      const responseObject = ResponseContract.success({ id: 1 }, 'Success', 200);
      
      ResponseContract.send(res, responseObject);
      
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Success',
        data: { id: 1 }
      });
    });
    
    it('should not include data property when data is null', () => {
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      const responseObject = ResponseContract.error('Error', 400);
      
      ResponseContract.send(res, responseObject);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Error'
      });
    });
    
    it('should include errors property when errors is not null', () => {
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      const responseObject = ResponseContract.validationError('Validation error', { field: 'Field is required' });
      
      ResponseContract.send(res, responseObject);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Validation error',
        errors: { field: 'Field is required' }
      });
    });
  });
}); 