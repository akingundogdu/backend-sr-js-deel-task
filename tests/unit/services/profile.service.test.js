const ProfileService = require('../../../src/modules/profile/services/profile.service');
const { Profile } = require('../../../src/models');

describe('ProfileService', () => {
  let profileService;
  let mockProfileRepository;

  beforeEach(() => {
    // Mock the repository
    mockProfileRepository = {
      findById: jest.fn(),
      updateBalance: jest.fn(),
      getTotalUnpaidJobs: jest.fn()
    };

    // Initialize service with mock repository
    profileService = new ProfileService(mockProfileRepository);
  });

  describe('depositMoney', () => {
    it('should deposit money to client and return updated profile', async () => {
      // Arrange
      const userId = 1;
      const amount = 100;
      const requestingClientId = 1;
      
      const mockClient = {
        id: userId,
        balance: 500,
        type: Profile.TYPE.CLIENT,
        isClient: () => true
      };
      
      const expectedUpdatedProfile = {
        ...mockClient,
        balance: 600
      };
      
      mockProfileRepository.findById.mockResolvedValue(mockClient);
      mockProfileRepository.getTotalUnpaidJobs.mockResolvedValue(1000); // 25% of 1000 = 250
      mockProfileRepository.updateBalance.mockResolvedValue(expectedUpdatedProfile);
      
      // Act
      const result = await profileService.depositMoney(userId, amount, requestingClientId);
      
      // Assert
      expect(mockProfileRepository.findById).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.getTotalUnpaidJobs).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.updateBalance).toHaveBeenCalledWith(userId, amount);
      expect(result).toEqual(expectedUpdatedProfile);
    });

    it('should throw validation error for negative amount', async () => {
      // Arrange
      const userId = 1;
      const amount = -50;
      const requestingClientId = 1;
      
      // Act & Assert
      await expect(profileService.depositMoney(userId, amount, requestingClientId))
        .rejects.toMatchObject({
          name: 'ValidationError',
          message: 'Amount must be positive'
        });
      
      // Assert repository interactions
      expect(mockProfileRepository.findById).not.toHaveBeenCalled();
      expect(mockProfileRepository.getTotalUnpaidJobs).not.toHaveBeenCalled();
      expect(mockProfileRepository.updateBalance).not.toHaveBeenCalled();
    });

    it('should throw not found error for non-existent client', async () => {
      // Arrange
      const userId = 999;
      const amount = 100;
      const requestingClientId = 999;
      
      mockProfileRepository.findById.mockResolvedValue(null);
      
      // Act & Assert
      await expect(profileService.depositMoney(userId, amount, requestingClientId))
        .rejects.toMatchObject({
          name: 'NotFoundError',
          message: 'Client not found'
        });
      
      // Assert repository interactions
      expect(mockProfileRepository.findById).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.getTotalUnpaidJobs).not.toHaveBeenCalled();
      expect(mockProfileRepository.updateBalance).not.toHaveBeenCalled();
    });

    it('should throw validation error for non-client profile', async () => {
      // Arrange
      const userId = 3;
      const amount = 100;
      const requestingClientId = 3;
      
      const mockContractor = {
        id: userId,
        type: Profile.TYPE.CONTRACTOR,
        isClient: () => false
      };
      
      mockProfileRepository.findById.mockResolvedValue(mockContractor);
      
      // Act & Assert
      await expect(profileService.depositMoney(userId, amount, requestingClientId))
        .rejects.toMatchObject({
          name: 'ValidationError',
          message: 'User is not a client'
        });
      
      // Assert repository interactions
      expect(mockProfileRepository.findById).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.getTotalUnpaidJobs).not.toHaveBeenCalled();
      expect(mockProfileRepository.updateBalance).not.toHaveBeenCalled();
    });

    it('should throw authorization error when depositing to another client', async () => {
      // Arrange
      const userId = 2;
      const amount = 100;
      const requestingClientId = 1; // Different from userId
      
      const mockClient = {
        id: userId,
        type: Profile.TYPE.CLIENT,
        isClient: () => true
      };
      
      mockProfileRepository.findById.mockResolvedValue(mockClient);
      
      // Act & Assert
      await expect(profileService.depositMoney(userId, amount, requestingClientId))
        .rejects.toMatchObject({
          name: 'AuthorizationError',
          message: 'You can only deposit to your own account'
        });
      
      // Assert repository interactions
      expect(mockProfileRepository.findById).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.getTotalUnpaidJobs).not.toHaveBeenCalled();
      expect(mockProfileRepository.updateBalance).not.toHaveBeenCalled();
    });

    it('should throw validation error when amount exceeds 25% of unpaid jobs', async () => {
      // Arrange
      const userId = 1;
      const amount = 300; // 300 > 25% of 1000
      const requestingClientId = 1;
      
      const mockClient = {
        id: userId,
        type: Profile.TYPE.CLIENT,
        isClient: () => true
      };
      
      mockProfileRepository.findById.mockResolvedValue(mockClient);
      mockProfileRepository.getTotalUnpaidJobs.mockResolvedValue(1000); // 25% of 1000 = 250
      
      // Act & Assert
      await expect(profileService.depositMoney(userId, amount, requestingClientId))
        .rejects.toMatchObject({
          name: 'ValidationError',
          message: expect.stringContaining('Cannot deposit more than 25% of unpaid jobs total')
        });
      
      // Assert repository interactions
      expect(mockProfileRepository.findById).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.getTotalUnpaidJobs).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.updateBalance).not.toHaveBeenCalled();
    });

    it('should successfully deposit when amount equals 25% of unpaid jobs', async () => {
      // Arrange
      const userId = 1;
      const amount = 250; // Exactly 25% of 1000
      const requestingClientId = 1;
      
      const mockClient = {
        id: userId,
        balance: 500,
        type: Profile.TYPE.CLIENT,
        isClient: () => true
      };
      
      const expectedUpdatedProfile = {
        ...mockClient,
        balance: 750
      };
      
      mockProfileRepository.findById.mockResolvedValue(mockClient);
      mockProfileRepository.getTotalUnpaidJobs.mockResolvedValue(1000); // 25% of 1000 = 250
      mockProfileRepository.updateBalance.mockResolvedValue(expectedUpdatedProfile);
      
      // Act
      const result = await profileService.depositMoney(userId, amount, requestingClientId);
      
      // Assert
      expect(mockProfileRepository.findById).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.getTotalUnpaidJobs).toHaveBeenCalledWith(userId);
      expect(mockProfileRepository.updateBalance).toHaveBeenCalledWith(userId, amount);
      expect(result).toEqual(expectedUpdatedProfile);
    });
  });
}); 