const ProfileController = require('../../../src/modules/profile/controllers/profile.controller');
const { ValidationError, NotFoundError, AuthorizationError } = require('../../../src/core/errors');

describe('ProfileController', () => {
  let profileController;
  let mockProfileService;
  let mockReq;
  let mockRes;

  beforeEach(() => {
    // Mock console.error to avoid noise in tests
    jest.spyOn(console, 'error').mockImplementation(() => {});
    
    // Create mock service
    mockProfileService = {
      depositMoney: jest.fn()
    };

    // Create controller with mock service
    profileController = new ProfileController(mockProfileService);

    // Create mock req and res objects
    mockReq = {
      params: {},
      body: {},
      profile: { id: 1 }
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
      json: jest.fn()
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('depositMoney', () => {
    it('should deposit money and return updated profile', async () => {
      // Arrange
      const userId = '1';
      const clientId = 1;
      const amount = 100;
      
      const mockUpdatedProfile = {
        id: 1,
        balance: 600
      };
      
      mockReq.params.userId = userId;
      mockReq.body.amount = amount;
      mockReq.profile.id = clientId;
      
      mockProfileService.depositMoney.mockResolvedValue(mockUpdatedProfile);

      // Act
      await profileController.depositMoney(mockReq, mockRes);

      // Assert
      expect(mockProfileService.depositMoney).toHaveBeenCalledWith(userId, amount, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockUpdatedProfile,
        message: 'Deposit successful'
      }));
    });

    it('should handle validation errors', async () => {
      // Arrange
      const userId = '1';
      const clientId = 1;
      const amount = -50; // Negative amount - invalid
      
      mockReq.params.userId = userId;
      mockReq.body.amount = amount;
      mockReq.profile.id = clientId;
      
      const validationError = new ValidationError('Amount must be greater than 0');
      mockProfileService.depositMoney.mockRejectedValue(validationError);

      // Act
      await profileController.depositMoney(mockReq, mockRes);

      // Assert
      expect(mockProfileService.depositMoney).toHaveBeenCalledWith(userId, amount, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: validationError.message
      }));
    });

    it('should handle not found errors', async () => {
      // Arrange
      const userId = '999'; // Non-existent ID
      const clientId = 1;
      const amount = 100;
      
      mockReq.params.userId = userId;
      mockReq.body.amount = amount;
      mockReq.profile.id = clientId;
      
      const notFoundError = new NotFoundError('Client not found');
      mockProfileService.depositMoney.mockRejectedValue(notFoundError);

      // Act
      await profileController.depositMoney(mockReq, mockRes);

      // Assert
      expect(mockProfileService.depositMoney).toHaveBeenCalledWith(userId, amount, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: notFoundError.message
      }));
    });

    it('should handle authorization errors', async () => {
      // Arrange
      const userId = '2'; // Different user ID
      const clientId = 1;
      const amount = 100;
      
      mockReq.params.userId = userId;
      mockReq.body.amount = amount;
      mockReq.profile.id = clientId;
      
      const authError = new AuthorizationError('Cannot deposit to another user account');
      mockProfileService.depositMoney.mockRejectedValue(authError);

      // Act
      await profileController.depositMoney(mockReq, mockRes);

      // Assert
      expect(mockProfileService.depositMoney).toHaveBeenCalledWith(userId, amount, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: authError.message
      }));
    });

    it('should handle unexpected errors', async () => {
      // Arrange
      const userId = '1';
      const clientId = 1;
      const amount = 100;
      
      mockReq.params.userId = userId;
      mockReq.body.amount = amount;
      mockReq.profile.id = clientId;
      
      const unexpectedError = new Error('Database connection error');
      mockProfileService.depositMoney.mockRejectedValue(unexpectedError);

      // Act
      await profileController.depositMoney(mockReq, mockRes);

      // Assert
      expect(mockProfileService.depositMoney).toHaveBeenCalledWith(userId, amount, clientId);
      expect(console.error).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Internal server error'
      }));
    });
  });
}); 