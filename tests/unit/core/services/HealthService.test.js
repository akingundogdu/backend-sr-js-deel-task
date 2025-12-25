const HealthService = require('../../../../src/core/services/HealthService');
const { createDebugger } = require('../../../../src/utils/debugger');
const debug = createDebugger('test:health-service');

describe('HealthService', () => {
  let healthService;
  let mockSequelize;
  let mockDependencies;
  
  beforeEach(() => {
    debug('Setting up test environment');
    // Mock Date to get consistent results for uptime
    jest.spyOn(Date, 'now').mockImplementation(() => 1609459200000); // 2021-01-01T00:00:00.000Z
    
    // Mock sequelize
    mockSequelize = {
      authenticate: jest.fn().mockResolvedValue(undefined)
    };
    
    // Mock dependencies
    mockDependencies = {
      redis: jest.fn().mockResolvedValue({ ping: 'PONG' }),
      externalApi: jest.fn().mockResolvedValue({ status: 200 })
    };
    
    // Create service instance
    healthService = new HealthService({ 
      sequelize: mockSequelize,
      dependencies: mockDependencies
    });
    
    // Set start time for consistent uptime calculations
    healthService.startTime = Date.now() - 5000; // 5 seconds ago
    debug('Test environment setup complete');
  });
  
  afterEach(() => {
    debug('Cleaning up test environment');
    jest.clearAllMocks();
  });
  
  describe('getBasicHealth', () => {
    it('should return basic health status', async () => {
      debug('Testing basic health status');
      const health = await healthService.getBasicHealth();
      
      expect(health).toMatchObject({
        status: 'ok',
        uptime: expect.any(String),
        timestamp: expect.any(String)
      });
      
      // Verify uptime format
      expect(health.uptime).toMatch(/\d+d \d+h \d+m \d+s/);
      debug('Basic health status test completed');
    });
  });
  
  describe('getDetailedHealth', () => {
    it('should return detailed health with all systems healthy', async () => {
      debug('Testing detailed health with all systems healthy');
      const health = await healthService.getDetailedHealth();
      
      expect(health).toMatchObject({
        status: 'ok',
        uptime: expect.any(String),
        timestamp: expect.any(String),
        database: { healthy: true },
        dependencies: {
          redis: { healthy: true },
          externalApi: { healthy: true }
        },
        version: expect.any(String)
      });
      
      // Verify DB was checked
      expect(mockSequelize.authenticate).toHaveBeenCalledTimes(1);
      
      // Verify dependencies were checked
      expect(mockDependencies.redis).toHaveBeenCalledTimes(1);
      expect(mockDependencies.externalApi).toHaveBeenCalledTimes(1);
      debug('Detailed health test completed');
    });
    
    it('should return degraded status when a dependency is unhealthy', async () => {
      debug('Testing degraded status with unhealthy dependency');
      // Make one dependency fail
      mockDependencies.redis.mockRejectedValue(new Error('Connection refused'));
      
      const health = await healthService.getDetailedHealth();
      
      expect(health.status).toBe('degraded');
      expect(health.dependencies.redis.healthy).toBe(false);
      expect(health.dependencies.redis.message).toContain('Connection refused');
      
      // Other dependency should still be healthy
      expect(health.dependencies.externalApi.healthy).toBe(true);
      debug('Degraded status test completed');
    });
    
    it('should return error status when database check fails', async () => {
      debug('Testing database error handling');
      // Make database check fail
      mockSequelize.authenticate.mockRejectedValue(new Error('Database connection error'));
      
      const health = await healthService.getDetailedHealth();
      
      expect(health.status).toBe('degraded');
      expect(health.database.healthy).toBe(false);
      expect(health.database.message).toContain('Database error: Database connection error');
      debug('Database error test completed');
    });
    
    it('should handle case when no database is configured', async () => {
      debug('Testing no database configuration');
      // Create service with no database
      healthService = new HealthService({ 
        dependencies: mockDependencies
      });
      
      const health = await healthService.getDetailedHealth();
      
      expect(health.status).toBe('degraded');
      expect(health.database.healthy).toBe(false);
      expect(health.database.message).toBe('Database not configured');
      debug('No database test completed');
    });
    
    it('should handle non-function dependencies gracefully', async () => {
      debug('Testing non-function dependencies');
      // Create service with non-function dependency
      healthService = new HealthService({ 
        dependencies: {
          staticDep: true
        }
      });
      
      const health = await healthService.getDetailedHealth();
      
      expect(health.dependencies.staticDep.healthy).toBe(true);
      expect(health.dependencies.staticDep.message).toBe('Dependency available');
      debug('Non-function dependency test completed');
    });
    
    it('should handle unexpected errors during health check', async () => {
      debug('Testing unexpected error handling');
      // Force an exception in the _checkDatabase method
      jest.spyOn(healthService, '_checkDatabase').mockImplementation(() => {
        throw new Error('Unexpected error');
      });
      
      const health = await healthService.getDetailedHealth();
      
      expect(health.status).toBe('error');
      expect(health.error).toBe('Unexpected error');
      debug('Unexpected error test completed');
    });
  });
  
  describe('_getUptime', () => {
    it('should format uptime correctly', () => {
      debug('Testing uptime formatting');
      // Test various uptime durations
      const cases = [
        { seconds: 5, expected: '0d 0h 0m 5s' },
        { seconds: 65, expected: '0d 0h 1m 5s' },
        { seconds: 3665, expected: '0d 1h 1m 5s' },
        { seconds: 90065, expected: '1d 1h 1m 5s' }
      ];
      
      for (const testCase of cases) {
        debug('Testing uptime case: %d seconds', testCase.seconds);
        // Set the startTime to be X seconds ago
        healthService.startTime = Date.now() - (testCase.seconds * 1000);
        
        const uptime = healthService._getUptime();
        expect(uptime).toBe(testCase.expected);
        debug('Uptime test case passed: %s', uptime);
      }
      debug('Uptime formatting test completed');
    });
  });
}); 