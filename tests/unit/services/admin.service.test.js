const AdminService = require('../../../src/modules/admin/services/admin.service');

describe('AdminService', () => {
  let adminService;
  let mockRepository;

  beforeEach(() => {
    // Create a mock repository with jest.fn() for each method
    mockRepository = {
      findBestProfession: jest.fn(),
      findBestClients: jest.fn()
    };

    // Create a new instance of the service with the mock repository
    adminService = new AdminService(mockRepository);
  });

  describe('getBestProfession', () => {
    it('should return the best profession within date range', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const expectedResult = {
        profession: 'Software Developer',
        earned: 5000
      };

      mockRepository.findBestProfession.mockResolvedValue(expectedResult);

      // Act
      const result = await adminService.getBestProfession(startDate, endDate);

      // Assert
      expect(mockRepository.findBestProfession).toHaveBeenCalledWith(startDate, endDate);
      expect(result).toEqual(expectedResult);
    });

    it('should return a message if no profession is found', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      mockRepository.findBestProfession.mockResolvedValue(null);

      // Act
      const result = await adminService.getBestProfession(startDate, endDate);

      // Assert
      expect(mockRepository.findBestProfession).toHaveBeenCalledWith(startDate, endDate);
      expect(result).toEqual({ message: 'No professions found with paid jobs in the specified date range' });
    });

    it('should throw error if start date is missing', async () => {
      // Arrange
      const startDate = null;
      const endDate = new Date('2023-12-31');

      // Act & Assert
      await expect(adminService.getBestProfession(startDate, endDate))
        .rejects
        .toThrow('Start and end dates are required');
      expect(mockRepository.findBestProfession).not.toHaveBeenCalled();
    });

    it('should throw error if end date is missing', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = null;

      // Act & Assert
      await expect(adminService.getBestProfession(startDate, endDate))
        .rejects
        .toThrow('Start and end dates are required');
      expect(mockRepository.findBestProfession).not.toHaveBeenCalled();
    });

    it('should throw error if start date is after end date', async () => {
      // Arrange
      const startDate = new Date('2023-12-31');
      const endDate = new Date('2023-01-01');

      // Act & Assert
      await expect(adminService.getBestProfession(startDate, endDate))
        .rejects
        .toThrow('Start date must be before end date');
      expect(mockRepository.findBestProfession).not.toHaveBeenCalled();
    });
  });

  describe('getBestClients', () => {
    it('should return the best clients within date range with default limit', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const expectedResults = [
        { id: 1, fullName: 'John Doe', paid: 3000 },
        { id: 2, fullName: 'Jane Smith', paid: 2000 }
      ];

      mockRepository.findBestClients.mockResolvedValue(expectedResults);

      // Act
      const result = await adminService.getBestClients(startDate, endDate);

      // Assert
      expect(mockRepository.findBestClients).toHaveBeenCalledWith(startDate, endDate, 2);
      expect(result).toEqual(expectedResults);
    });

    it('should return the best clients with custom limit', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const limit = 5;
      const expectedResults = [
        { id: 1, fullName: 'John Doe', paid: 3000 },
        { id: 2, fullName: 'Jane Smith', paid: 2000 },
        { id: 3, fullName: 'Bob Johnson', paid: 1500 },
        { id: 4, fullName: 'Alice Brown', paid: 1200 },
        { id: 5, fullName: 'Charlie Wilson', paid: 1000 }
      ];

      mockRepository.findBestClients.mockResolvedValue(expectedResults);

      // Act
      const result = await adminService.getBestClients(startDate, endDate, limit);

      // Assert
      expect(mockRepository.findBestClients).toHaveBeenCalledWith(startDate, endDate, limit);
      expect(result).toEqual(expectedResults);
    });

    it('should return a message if no clients are found', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      mockRepository.findBestClients.mockResolvedValue([]);

      // Act
      const result = await adminService.getBestClients(startDate, endDate);

      // Assert
      expect(mockRepository.findBestClients).toHaveBeenCalledWith(startDate, endDate, 2);
      expect(result).toEqual({ message: 'No clients found with paid jobs in the specified date range' });
    });

    it('should throw error if start date is missing', async () => {
      // Arrange
      const startDate = null;
      const endDate = new Date('2023-12-31');

      // Act & Assert
      await expect(adminService.getBestClients(startDate, endDate))
        .rejects
        .toThrow('Start and end dates are required');
      expect(mockRepository.findBestClients).not.toHaveBeenCalled();
    });

    it('should throw error if end date is missing', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = null;

      // Act & Assert
      await expect(adminService.getBestClients(startDate, endDate))
        .rejects
        .toThrow('Start and end dates are required');
      expect(mockRepository.findBestClients).not.toHaveBeenCalled();
    });

    it('should throw error if start date is after end date', async () => {
      // Arrange
      const startDate = new Date('2023-12-31');
      const endDate = new Date('2023-01-01');

      // Act & Assert
      await expect(adminService.getBestClients(startDate, endDate))
        .rejects
        .toThrow('Start date must be before end date');
      expect(mockRepository.findBestClients).not.toHaveBeenCalled();
    });

    it('should throw error if limit is not a positive number', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const limit = -1;

      // Act & Assert
      await expect(adminService.getBestClients(startDate, endDate, limit))
        .rejects
        .toThrow('Limit must be a positive number');
      expect(mockRepository.findBestClients).not.toHaveBeenCalled();
    });

    it('should convert string limit to a number', async () => {
      // Arrange
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');
      const limit = '5';
      const expectedResults = [
        { id: 1, fullName: 'John Doe', paid: 3000 },
        { id: 2, fullName: 'Jane Smith', paid: 2000 },
        { id: 3, fullName: 'Bob Johnson', paid: 1500 },
        { id: 4, fullName: 'Alice Brown', paid: 1200 },
        { id: 5, fullName: 'Charlie Wilson', paid: 1000 }
      ];

      mockRepository.findBestClients.mockResolvedValue(expectedResults);

      // Act
      const result = await adminService.getBestClients(startDate, endDate, limit);

      // Assert
      expect(mockRepository.findBestClients).toHaveBeenCalledWith(startDate, endDate, 5);
      expect(result).toEqual(expectedResults);
    });
  });
}); 