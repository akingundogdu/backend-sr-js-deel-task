const AdminController = require('../../../../../src/modules/admin/controllers/admin.controller');
const adminValidations = require('../../../../../src/modules/admin/validations/admin.validations');

// Mock the validations module
jest.mock('../../../../../src/modules/admin/validations/admin.validations');

describe('AdminController', () => {
  let adminController;
  let mockService;
  
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create mock service
    mockService = {
      getBestProfession: jest.fn(),
      getBestClients: jest.fn()
    };
    
    // Create controller with mock service
    adminController = new AdminController(mockService);
  });
  
  describe('validate', () => {
    it('should use validateBestProfessionQuery for getBestProfession method', () => {
      // Arrange
      const methodName = adminController.getBestProfession.name;
      const data = { start: '2020-01-01', end: '2020-12-31' };
      const mockResult = { success: true, data };
      
      // Set up mock return value
      adminValidations.validateBestProfessionQuery.mockReturnValue(mockResult);
      
      // Act
      const result = adminController.validate(methodName, data);
      
      // Assert
      expect(adminValidations.validateBestProfessionQuery).toHaveBeenCalledWith(data);
      expect(result).toBe(mockResult);
    });
    
    it('should use validateBestClientsQuery for getBestClients method', () => {
      // Arrange
      const methodName = adminController.getBestClients.name;
      const data = { start: '2020-01-01', end: '2020-12-31', limit: '5' };
      const mockResult = { success: true, data };
      
      // Set up mock return value
      adminValidations.validateBestClientsQuery.mockReturnValue(mockResult);
      
      // Act
      const result = adminController.validate(methodName, data);
      
      // Assert
      expect(adminValidations.validateBestClientsQuery).toHaveBeenCalledWith(data);
      expect(result).toBe(mockResult);
    });
    
    it('should use default validation for unknown methods', () => {
      // Arrange
      const methodName = 'unknownMethod';
      const data = { someData: 'value' };
      
      // Act
      const result = adminController.validate(methodName, data);
      
      // Assert
      expect(adminValidations.validateBestProfessionQuery).not.toHaveBeenCalled();
      expect(adminValidations.validateBestClientsQuery).not.toHaveBeenCalled();
      expect(result).toEqual({ success: true, data });
    });
  });
  
  describe('getBestProfession', () => {
    it('should call service with validated data', async () => {
      // Arrange
      const req = {
        validated: {
          query: { 
            start: '2020-01-01', 
            end: '2020-12-31' 
          }
        }
      };
      
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      mockService.getBestProfession.mockResolvedValue({ profession: 'Developer' });
      
      // Act
      await adminController.getBestProfession(req, res);
      
      // Assert
      expect(mockService.getBestProfession).toHaveBeenCalledWith(
        new Date('2020-01-01'),
        new Date('2020-12-31')
      );
    });
  });
  
  describe('getBestClients', () => {
    it('should call service with validated data including limit', async () => {
      // Arrange
      const req = {
        validated: {
          query: { 
            start: '2020-01-01', 
            end: '2020-12-31',
            limit: 5
          }
        }
      };
      
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      mockService.getBestClients.mockResolvedValue([]);
      
      // Act
      await adminController.getBestClients(req, res);
      
      // Assert
      expect(mockService.getBestClients).toHaveBeenCalledWith(
        new Date('2020-01-01'),
        new Date('2020-12-31'),
        5
      );
    });
  });
}); 