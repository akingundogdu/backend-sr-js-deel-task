const BaseService = require('../../../../src/core/services/BaseService');

describe('BaseService', () => {
  let service;
  let mockRepository;
  
  beforeEach(() => {
    // Create a mock repository
    mockRepository = { 
      findById: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      beginTransaction: jest.fn()
    };
    
    // Initialize service with mock repository
    service = new BaseService(mockRepository);
  });
  
  describe('constructor', () => {
    it('should initialize with repository', () => {
      expect(service.repository).toBe(mockRepository);
    });
  });
  
  describe('createNotFoundError', () => {
    it('should create an error with NotFoundError name', () => {
      const message = 'Entity not found';
      const error = service.createNotFoundError(message);
      
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe(message);
      expect(error.name).toBe('NotFoundError');
    });
  });
  
  describe('createValidationError', () => {
    it('should create an error with ValidationError name', () => {
      const message = 'Invalid data provided';
      const error = service.createValidationError(message);
      
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe(message);
      expect(error.name).toBe('ValidationError');
    });
  });
  
  describe('createAuthorizationError', () => {
    it('should create an error with AuthorizationError name', () => {
      const message = 'Unauthorized access';
      const error = service.createAuthorizationError(message);
      
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe(message);
      expect(error.name).toBe('AuthorizationError');
    });
  });
  
  describe('error usage in extended classes', () => {
    it('should allow proper error throwing and catching', () => {
      // Create a mock service method that throws an error
      class MockService extends BaseService {
        findEntityOrFail(id) {
          if (!id) {
            throw this.createValidationError('ID is required');
          }
          
          const entity = { id: 1, name: 'Test' };
          if (id !== entity.id) {
            throw this.createNotFoundError(`Entity with ID ${id} not found`);
          }
          
          return entity;
        }
        
        performActionWithAuth(userId, entityId) {
          const entity = this.findEntityOrFail(entityId);
          
          if (userId !== 1) {
            throw this.createAuthorizationError('Not authorized to access this entity');
          }
          
          return true;
        }
      }
      
      const mockService = new MockService(mockRepository);
      
      // Test validation error
      expect(() => {
        mockService.findEntityOrFail(null);
      }).toThrow('ID is required');
      
      try {
        mockService.findEntityOrFail(null);
      } catch (error) {
        expect(error.name).toBe('ValidationError');
      }
      
      // Test not found error
      expect(() => {
        mockService.findEntityOrFail(999);
      }).toThrow('Entity with ID 999 not found');
      
      try {
        mockService.findEntityOrFail(999);
      } catch (error) {
        expect(error.name).toBe('NotFoundError');
      }
      
      // Test authorization error
      expect(() => {
        mockService.performActionWithAuth(2, 1);
      }).toThrow('Not authorized to access this entity');
      
      try {
        mockService.performActionWithAuth(2, 1);
      } catch (error) {
        expect(error.name).toBe('AuthorizationError');
      }
      
      // Test successful case
      expect(mockService.performActionWithAuth(1, 1)).toBe(true);
    });
  });
}); 