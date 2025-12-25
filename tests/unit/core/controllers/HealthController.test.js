const HealthController = require('../../../../src/core/controllers/HealthController');
const ResponseContract = require('../../../../src/core/common/ResponseContract');

describe('HealthController', () => {
  // Mock dependencies
  let mockHealthService;
  let healthController;
  let mockReq;
  let mockRes;
  
  beforeEach(() => {
    // Create a mock health service
    mockHealthService = {
      getBasicHealth: jest.fn(),
      getDetailedHealth: jest.fn()
    };
    
    // Create a mock response object
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    
    // Create a mock request object
    mockReq = {};
    
    // Create controller instance with the mock service
    healthController = new HealthController(mockHealthService);
    
    // Mock the ResponseContract.send method
    jest.spyOn(ResponseContract, 'send').mockImplementation((res, data) => res);
    
    // Mock the ResponseContract.success method
    jest.spyOn(ResponseContract, 'success').mockImplementation((data, message, status) => {
      return { status, success: true, data };
    });
  });
  
  afterEach(() => {
    // Restore mocks
    jest.clearAllMocks();
  });
  
  describe('getHealth', () => {
    it('should return basic health status', async () => {
      // Mock the health service response
      const mockHealth = {
        status: 'ok',
        uptime: '0d 0h 0m 5s',
        timestamp: '2023-01-01T00:00:00.000Z'
      };
      
      mockHealthService.getBasicHealth.mockResolvedValue(mockHealth);
      
      // Call the controller method
      await healthController.getHealth(mockReq, mockRes);
      
      // Verify the health service was called
      expect(mockHealthService.getBasicHealth).toHaveBeenCalledTimes(1);
      
      // Verify ResponseContract methods were called correctly
      expect(ResponseContract.success).toHaveBeenCalledWith(mockHealth, '', 200);
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
    });
  });
  
  describe('getDetailedHealth', () => {
    it('should return detailed health status with 200 for OK status', async () => {
      // Mock the health service response for a healthy system
      const mockHealth = {
        status: 'ok',
        uptime: '0d 0h 0m 5s',
        timestamp: '2023-01-01T00:00:00.000Z',
        database: { healthy: true },
        dependencies: {}
      };
      
      mockHealthService.getDetailedHealth.mockResolvedValue(mockHealth);
      
      // Call the controller method
      await healthController.getDetailedHealth(mockReq, mockRes);
      
      // Verify the health service was called
      expect(mockHealthService.getDetailedHealth).toHaveBeenCalledTimes(1);
      
      // Verify ResponseContract methods were called correctly
      expect(ResponseContract.success).toHaveBeenCalledWith(mockHealth, '', 200);
      expect(ResponseContract.send).toHaveBeenCalledWith(mockRes, expect.anything());
    });
    
    it('should return detailed health status with 200 for degraded status', async () => {
      // Mock the health service response for a degraded system
      const mockHealth = {
        status: 'degraded',
        uptime: '0d 0h 0m 5s',
        timestamp: '2023-01-01T00:00:00.000Z',
        database: { healthy: true },
        dependencies: { 
          someService: { healthy: false } 
        }
      };
      
      mockHealthService.getDetailedHealth.mockResolvedValue(mockHealth);
      
      // Call the controller method
      await healthController.getDetailedHealth(mockReq, mockRes);
      
      // Verify ResponseContract methods were called correctly
      expect(ResponseContract.success).toHaveBeenCalledWith(mockHealth, '', 200);
    });
    
    it('should return detailed health status with 500 for error status', async () => {
      // Mock the health service response for an error
      const mockHealth = {
        status: 'error',
        uptime: '0d 0h 0m 5s',
        timestamp: '2023-01-01T00:00:00.000Z',
        error: 'Database connection failed'
      };
      
      mockHealthService.getDetailedHealth.mockResolvedValue(mockHealth);
      
      // Call the controller method
      await healthController.getDetailedHealth(mockReq, mockRes);
      
      // Verify ResponseContract methods were called correctly
      expect(ResponseContract.success).toHaveBeenCalledWith(mockHealth, '', 500);
    });
  });
  
  describe('getReadiness', () => {
    it('should return ready: true with 200 status when system is OK', async () => {
      mockHealthService.getDetailedHealth.mockResolvedValue({ status: 'ok' });
      
      await healthController.getReadiness(mockReq, mockRes);
      
      expect(ResponseContract.success).toHaveBeenCalledWith({ ready: true }, '', 200);
    });
    
    it('should return ready: true with 200 status when system is degraded', async () => {
      mockHealthService.getDetailedHealth.mockResolvedValue({ status: 'degraded' });
      
      await healthController.getReadiness(mockReq, mockRes);
      
      expect(ResponseContract.success).toHaveBeenCalledWith({ ready: true }, '', 200);
    });
    
    it('should return ready: false with 503 status when system has error', async () => {
      mockHealthService.getDetailedHealth.mockResolvedValue({ status: 'error' });
      
      await healthController.getReadiness(mockReq, mockRes);
      
      expect(ResponseContract.success).toHaveBeenCalledWith({ ready: false }, '', 503);
    });
  });
  
  describe('getLiveness', () => {
    it('should always return alive: true with 200 status', async () => {
      await healthController.getLiveness(mockReq, mockRes);
      
      expect(ResponseContract.success).toHaveBeenCalledWith({ alive: true }, '', 200);
    });
  });
}); 