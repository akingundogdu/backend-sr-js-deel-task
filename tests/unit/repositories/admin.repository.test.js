const AdminRepository = require('../../../src/modules/admin/repositories/admin.repository');
const { Op, QueryTypes } = require('sequelize');

describe('AdminRepository', () => {
  let adminRepository;
  let mockProfile;
  let mockContract;
  let mockJob;
  let mockSequelize;
  let mockQueryResult;

  beforeEach(() => {
    // Create mock models
    mockProfile = {
      findOne: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    };

    mockContract = {
      findOne: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn()
    };

    mockJob = {
      findOne: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      PAYMENT_STATUS: {
        PAID: true,
        UNPAID: null
      }
    };

    // Create mock sequelize with query function
    mockQueryResult = [];
    mockSequelize = {
      query: jest.fn().mockResolvedValue(mockQueryResult),
      transaction: jest.fn().mockImplementation((callback) => {
        return callback({ commit: jest.fn(), rollback: jest.fn() });
      })
    };

    // Create repository instance with mocks
    adminRepository = new AdminRepository(mockProfile, mockContract, mockJob, mockSequelize);
  });

  describe('findBestProfession', () => {
    it('should query for best profession with correct parameters', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const expectedResult = { profession: 'Developer', earned: 5000 };
      mockQueryResult[0] = expectedResult;

      // Act
      const result = await adminRepository.findBestProfession(startDate, endDate);

      // Assert
      expect(mockSequelize.query).toHaveBeenCalled();
      
      // Check that the query contains essential parts (can't check exact SQL string as it might change)
      const queryCall = mockSequelize.query.mock.calls[0];
      expect(queryCall[0]).toContain('SELECT');
      expect(queryCall[0]).toContain('profession');
      expect(queryCall[0]).toContain('earned');
      expect(queryCall[0]).toContain('FROM Jobs');
      expect(queryCall[0]).toContain('ORDER BY earned DESC');
      expect(queryCall[0]).toContain('LIMIT 1');
      
      // Check that parameters are correctly passed
      expect(queryCall[1].replacements.startDate).toBe(startDate.toISOString());
      expect(queryCall[1].replacements.endDate).toBe(endDate.toISOString());
      expect(queryCall[1].replacements.paid).toBe(mockJob.PAYMENT_STATUS.PAID);
      expect(queryCall[1].type).toBe(QueryTypes.SELECT);
      
      expect(result).toEqual(expectedResult);
    });

    it('should return null if no results are found', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      mockQueryResult[0] = undefined;

      // Act
      const result = await adminRepository.findBestProfession(startDate, endDate);

      // Assert
      expect(mockSequelize.query).toHaveBeenCalled();
      expect(result).toBeUndefined();
    });
  });

  describe('findBestClients', () => {
    it('should query for best clients with correct parameters', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const limit = 3;
      
      const expectedResults = [
        { id: 1, fullName: 'John Doe', paid: 3000 },
        { id: 2, fullName: 'Jane Smith', paid: 2000 },
        { id: 3, fullName: 'Bob Johnson', paid: 1000 }
      ];
      
      // Set mockQueryResult to match the expected results
      mockSequelize.query = jest.fn().mockResolvedValue(expectedResults);

      // Act
      const results = await adminRepository.findBestClients(startDate, endDate, limit);

      // Assert
      expect(mockSequelize.query).toHaveBeenCalled();
      
      // Check that the query contains essential parts (can't check exact SQL string as it might change)
      const queryCall = mockSequelize.query.mock.calls[0];
      expect(queryCall[0]).toContain('SELECT');
      expect(queryCall[0]).toContain('id');
      expect(queryCall[0]).toContain('fullName');
      expect(queryCall[0]).toContain('paid');
      expect(queryCall[0]).toContain('FROM Jobs');
      expect(queryCall[0]).toContain('ORDER BY paid DESC');
      expect(queryCall[0]).toContain('LIMIT :limit');
      
      // Check that parameters are correctly passed
      expect(queryCall[1].replacements.startDate).toBe(startDate.toISOString());
      expect(queryCall[1].replacements.endDate).toBe(endDate.toISOString());
      expect(queryCall[1].replacements.limit).toBe(limit);
      expect(queryCall[1].replacements.paid).toBe(mockJob.PAYMENT_STATUS.PAID);
      expect(queryCall[1].type).toBe(QueryTypes.SELECT);
      
      expect(results).toEqual(expectedResults);
    });

    it('should return empty array if no results are found', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const limit = 2;
      mockQueryResult = [];

      // Act
      const results = await adminRepository.findBestClients(startDate, endDate, limit);

      // Assert
      expect(mockSequelize.query).toHaveBeenCalled();
      expect(results).toEqual([]);
    });

    it('should use provided limit parameter', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const limit = 5;
      
      // Act
      await adminRepository.findBestClients(startDate, endDate, limit);

      // Assert
      expect(mockSequelize.query).toHaveBeenCalled();
      const queryCall = mockSequelize.query.mock.calls[0];
      expect(queryCall[1].replacements.limit).toBe(limit);
    });
  });
}); 