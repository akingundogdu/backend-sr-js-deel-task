const BaseController = require('../../../../src/core/controllers/BaseController');
const ResponseContract = require('../../../../src/core/common/ResponseContract');
const { ValidationError, NotFoundError, AuthorizationError } = require('../../../../src/core/errors');
const Logger = require('../../../../src/core/logger');

// Mock ResponseContract to check if it's used properly
jest.mock('../../../../src/core/common/ResponseContract', () => {
  return {
    success: jest.fn().mockReturnValue({ status: 200, success: true, data: {}, message: '' }),
    error: jest.fn().mockReturnValue({ status: 500, success: false, message: '', errors: null }),
    notFound: jest.fn().mockReturnValue({ status: 404, success: false, message: '', errors: null }),
    badRequest: jest.fn().mockReturnValue({ status: 400, success: false, message: '', errors: null }),
    validationError: jest.fn().mockReturnValue({ status: 400, success: false, message: '', errors: null }),
    forbidden: jest.fn().mockReturnValue({ status: 403, success: false, message: '', errors: null }),
    unauthorized: jest.fn().mockReturnValue({ status: 401, success: false, message: '', errors: null }),
    send: jest.fn().mockReturnValue({ status: 200, json: {} })
  };
});

// Mock Logger
jest.mock('../../../../src/core/logger', () => {
  return {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
  };
});

describe('BaseController', () => {
  let controller;
  let mockService;
  let mockRes;
  
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create a mock service
    mockService = {
      findAll: jest.fn().mockResolvedValue([{ id: 1, name: 'Test' }]),
      findById: jest.fn().mockResolvedValue({ id: 1, name: 'Test' }),
      create: jest.fn().mockResolvedValue({ id: 1, name: 'New' }),
      update: jest.fn().mockResolvedValue({ id: 1, name: 'Updated' }),
      delete: jest.fn().mockResolvedValue(true)
    };
    
    // Create a mock response object
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn().mockReturnThis()
    };
    
    // Initialize controller with mock service
    controller = new BaseController(mockService);
  });
  
  describe('constructor', () => {
    it('should initialize with service and empty schemas', () => {
      expect(controller.service).toBe(mockService);
      expect(controller.schemas).toEqual({});
    });
    
    it('should merge options with defaults', () => {
      const customOptions = {
        enableFindAll: false,
        enableDelete: false
      };
      
      const customController = new BaseController(mockService, customOptions);
      
      expect(customController.options.enableFindAll).toBe(false);
      expect(customController.options.enableDelete).toBe(false);
      expect(customController.options.enableFindById).toBe(true); // Default value
    });
  });
  
  describe('validate', () => {
    it('should return success and data by default', () => {
      const data = { id: 1, name: 'Test' };
      const result = controller.validate('testMethod', data);
      
      expect(result).toEqual({ success: true, data });
    });
  });
  
  describe('_checkOperationAllowed', () => {
    it('should allow operations that are enabled', () => {
      const req = { user: { id: 1, role: 'admin' } };
      
      const result = controller._checkOperationAllowed('findAll', req);
      
      expect(result).toBe(true);
    });
    
    it('should throw AuthorizationError for disabled operations', () => {
      const req = { user: { id: 1 }, path: '/api/test', method: 'GET' };
      
      // Create controller with disabled findAll
      const disabledController = new BaseController(mockService, {
        enableFindAll: false
      });
      
      expect(() => {
        disabledController._checkOperationAllowed('findAll', req);
      }).toThrow(AuthorizationError);
      
      expect(Logger.warn).toHaveBeenCalled();
    });
    
    it('should check role-based access', () => {
      const req = { 
        user: { id: 1, role: 'user' },
        path: '/api/test',
        method: 'GET'
      };
      
      // Create controller with role restrictions
      const restrictedController = new BaseController(mockService, {
        rolesForFindAll: ['admin', 'manager']
      });
      
      expect(() => {
        restrictedController._checkOperationAllowed('findAll', req);
      }).toThrow(AuthorizationError);
      
      expect(Logger.warn).toHaveBeenCalled();
    });
    
    it('should allow access when user has required role', () => {
      const req = { 
        user: { id: 1, role: 'admin' },
        path: '/api/test',
        method: 'GET'
      };
      
      // Create controller with role restrictions
      const restrictedController = new BaseController(mockService, {
        rolesForFindAll: ['admin', 'manager']
      });
      
      const result = restrictedController._checkOperationAllowed('findAll', req);
      
      expect(result).toBe(true);
    });
  });
  
  describe('findAll', () => {
    it('should return all resources on success', async () => {
      const mockReq = { user: { id: 1 } };
      
      await controller.findAll(mockReq, mockRes);
      
      expect(mockService.findAll).toHaveBeenCalled();
      expect(ResponseContract.success).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle errors correctly', async () => {
      const mockReq = { user: { id: 1 } };
      const error = new Error('Database error');
      
      mockService.findAll.mockRejectedValueOnce(error);
      
      await controller.findAll(mockReq, mockRes);
      
      expect(ResponseContract.error).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('findById', () => {
    it('should return resource by ID on success', async () => {
      const mockReq = { user: { id: 1 }, params: { id: 1 } };
      
      await controller.findById(mockReq, mockRes);
      
      expect(mockService.findById).toHaveBeenCalledWith(1);
      expect(ResponseContract.success).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should return not found when resource does not exist', async () => {
      const mockReq = { user: { id: 1 }, params: { id: 999 } };
      
      mockService.findById.mockResolvedValueOnce(null);
      
      await controller.findById(mockReq, mockRes);
      
      expect(mockService.findById).toHaveBeenCalledWith(999);
      expect(ResponseContract.notFound).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle errors correctly', async () => {
      const mockReq = { user: { id: 1 }, params: { id: 1 } };
      const error = new Error('Database error');
      
      mockService.findById.mockRejectedValueOnce(error);
      
      await controller.findById(mockReq, mockRes);
      
      expect(ResponseContract.error).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('create', () => {
    it('should create a new resource on success', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        body: { name: 'New Entity' },
        validated: null
      };
      
      await controller.create(mockReq, mockRes);
      
      expect(mockService.create).toHaveBeenCalled();
      expect(ResponseContract.success).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should use pre-validated data when available', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        body: { name: 'New Entity' },
        validated: { body: { name: 'Validated Entity' } }
      };
      
      await controller.create(mockReq, mockRes);
      
      expect(mockService.create).toHaveBeenCalledWith({ name: 'Validated Entity' });
      expect(ResponseContract.success).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle validation errors', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        body: { name: '' },
        validated: null
      };
      
      // Override validate method to simulate validation failure
      jest.spyOn(controller, 'validate').mockReturnValueOnce({
        success: false,
        error: 'Name is required'
      });
      
      await controller.create(mockReq, mockRes);
      
      expect(mockService.create).not.toHaveBeenCalled();
      expect(ResponseContract.badRequest).toHaveBeenCalledWith('Name is required');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle errors correctly', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        body: { name: 'New Entity' },
        validated: null
      };
      
      const error = new Error('Database error');
      mockService.create.mockRejectedValueOnce(error);
      
      await controller.create(mockReq, mockRes);
      
      expect(ResponseContract.error).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('update', () => {
    it('should update a resource on success', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        params: { id: 1 },
        body: { name: 'Updated Entity' },
        validated: null
      };
      
      await controller.update(mockReq, mockRes);
      
      expect(mockService.update).toHaveBeenCalledWith(1, expect.any(Object));
      expect(ResponseContract.success).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should return not found when resource does not exist', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        params: { id: 999 },
        body: { name: 'Updated Entity' },
        validated: null
      };
      
      mockService.update.mockResolvedValueOnce(null);
      
      await controller.update(mockReq, mockRes);
      
      expect(mockService.update).toHaveBeenCalledWith(999, expect.any(Object));
      expect(ResponseContract.notFound).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle validation errors', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        params: { id: 1 },
        body: { name: '' },
        validated: null
      };
      
      // Override validate method to simulate validation failure
      jest.spyOn(controller, 'validate').mockReturnValueOnce({
        success: false,
        error: 'Name is required'
      });
      
      await controller.update(mockReq, mockRes);
      
      expect(mockService.update).not.toHaveBeenCalled();
      expect(ResponseContract.badRequest).toHaveBeenCalledWith('Name is required');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle errors correctly', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        params: { id: 1 },
        body: { name: 'Updated Entity' },
        validated: null
      };
      
      const error = new Error('Database error');
      mockService.update.mockRejectedValueOnce(error);
      
      await controller.update(mockReq, mockRes);
      
      expect(ResponseContract.error).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('delete', () => {
    it('should delete a resource on success', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        params: { id: 1 }
      };
      
      await controller.delete(mockReq, mockRes);
      
      expect(mockService.delete).toHaveBeenCalledWith(1);
      expect(mockRes.status).toHaveBeenCalledWith(204);
      expect(mockRes.end).toHaveBeenCalled();
    });
    
    it('should return not found when resource does not exist', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        params: { id: 999 }
      };
      
      mockService.delete.mockResolvedValueOnce(null);
      
      await controller.delete(mockReq, mockRes);
      
      expect(mockService.delete).toHaveBeenCalledWith(999);
      expect(ResponseContract.notFound).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle errors correctly', async () => {
      const mockReq = { 
        user: { id: 1 }, 
        params: { id: 1 }
      };
      
      const error = new Error('Database error');
      mockService.delete.mockRejectedValueOnce(error);
      
      await controller.delete(mockReq, mockRes);
      
      expect(ResponseContract.error).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('handleError', () => {
    it('should handle ValidationError with ResponseContract.validationError', () => {
      const error = new ValidationError('Validation failed');
      
      controller.handleError(error, mockRes);
      
      expect(ResponseContract.validationError).toHaveBeenCalledWith('Validation failed');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle NotFoundError with ResponseContract.notFound', () => {
      const error = new NotFoundError('Resource not found');
      
      controller.handleError(error, mockRes);
      
      expect(ResponseContract.notFound).toHaveBeenCalledWith('Resource not found');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should handle AuthorizationError with ResponseContract.forbidden', () => {
      const error = new AuthorizationError('Unauthorized access');
      
      controller.handleError(error, mockRes);
      
      expect(ResponseContract.forbidden).toHaveBeenCalledWith('Unauthorized access');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should default to ResponseContract.error for unknown errors', () => {
      const error = new Error('Unknown error');
      
      controller.handleError(error, mockRes);
      
      expect(ResponseContract.error).toHaveBeenCalledWith('Internal server error');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('sendSuccess', () => {
    it('should use ResponseContract.success with default status 200', () => {
      const data = { id: 1, name: 'Test' };
      
      controller.sendSuccess(mockRes, data);
      
      expect(ResponseContract.success).toHaveBeenCalledWith(data, '', 200);
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should use custom status if provided', () => {
      const data = { id: 1, name: 'Test' };
      
      controller.sendSuccess(mockRes, data, 201);
      
      expect(ResponseContract.success).toHaveBeenCalledWith(data, '', 201);
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('sendError', () => {
    it('should use ResponseContract.error with default status 500', () => {
      const error = new Error('Test error');
      
      controller.sendError(mockRes, error);
      
      expect(ResponseContract.error).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should use custom status if provided', () => {
      const error = new Error('Bad request');
      
      controller.sendError(mockRes, error, 400);
      
      expect(ResponseContract.error).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('sendNotFound', () => {
    it('should use ResponseContract.notFound with default message', () => {
      controller.sendNotFound(mockRes);
      
      expect(ResponseContract.notFound).toHaveBeenCalledWith('Not found');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should use custom message if provided', () => {
      controller.sendNotFound(mockRes, 'User not found');
      
      expect(ResponseContract.notFound).toHaveBeenCalledWith('User not found');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('sendForbidden', () => {
    it('should use ResponseContract.forbidden with default message', () => {
      controller.sendForbidden(mockRes);
      
      expect(ResponseContract.forbidden).toHaveBeenCalledWith('Forbidden');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should use custom message if provided', () => {
      controller.sendForbidden(mockRes, 'Access denied');
      
      expect(ResponseContract.forbidden).toHaveBeenCalledWith('Access denied');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('sendBadRequest', () => {
    it('should use ResponseContract.badRequest with default message', () => {
      controller.sendBadRequest(mockRes);
      
      expect(ResponseContract.badRequest).toHaveBeenCalledWith('Bad request');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
    
    it('should use custom message if provided', () => {
      controller.sendBadRequest(mockRes, 'Invalid parameters');
      
      expect(ResponseContract.badRequest).toHaveBeenCalledWith('Invalid parameters');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('sendCreated', () => {
    it('should use ResponseContract.success with status 201', () => {
      const data = { id: 1, name: 'New entity' };
      
      controller.sendCreated(mockRes, data);
      
      expect(ResponseContract.success).toHaveBeenCalledWith(data, 'Resource created successfully', 201);
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('sendNoContent', () => {
    it('should send 204 status and end response', () => {
      controller.sendNoContent(mockRes);
      
      expect(mockRes.status).toHaveBeenCalledWith(204);
      expect(mockRes.end).toHaveBeenCalled();
    });
  });
  
  describe('sendPartialContent', () => {
    it('should use ResponseContract.success with status 206', () => {
      const data = { results: [1, 2, 3], total: 100 };
      
      controller.sendPartialContent(mockRes, data);
      
      expect(ResponseContract.success).toHaveBeenCalledWith(data, 'Partial content', 206);
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
  
  describe('typical controller usage', () => {
    it('should handle typical controller flow', async () => {
      // Create a mock controller extending BaseController
      class MockController extends BaseController {
        async getEntity(req, res) {
          try {
            const id = req.params.id;
            if (!id) {
              return this.sendBadRequest(res, 'ID is required');
            }
            
            const entity = await this.service.findById(id);
            if (!entity) {
              return this.sendNotFound(res, 'Entity not found');
            }
            
            return this.sendSuccess(res, entity);
          } catch (error) {
            return this.handleError(error, res);
          }
        }
      }
      
      const mockController = new MockController(mockService);
      
      // Reset mocks for clean test
      jest.clearAllMocks();
      
      // Test success case
      const mockReq = { params: { id: 1 } };
      await mockController.getEntity(mockReq, mockRes);
      
      expect(mockService.findById).toHaveBeenCalledWith(1);
      expect(ResponseContract.success).toHaveBeenCalled();
      expect(ResponseContract.send).toHaveBeenCalled();
      
      // Reset mocks
      jest.clearAllMocks();
      mockService.findById.mockResolvedValueOnce(null);
      
      // Test not found case
      await mockController.getEntity(mockReq, mockRes);
      
      expect(ResponseContract.notFound).toHaveBeenCalledWith('Entity not found');
      expect(ResponseContract.send).toHaveBeenCalled();
      
      // Reset mocks
      jest.clearAllMocks();
      
      // Test validation error case
      const invalidReq = { params: {} };
      await mockController.getEntity(invalidReq, mockRes);
      
      expect(ResponseContract.badRequest).toHaveBeenCalledWith('ID is required');
      expect(ResponseContract.send).toHaveBeenCalled();
    });
  });
}); 