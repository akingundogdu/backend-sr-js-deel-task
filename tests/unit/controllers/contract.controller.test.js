const ContractController = require('../../../src/modules/contract/controllers/contract.controller');
const { NotFoundError } = require('../../../src/core/errors');

describe('ContractController', () => {
  let contractController;
  let mockContractService;
  let mockReq;
  let mockRes;

  beforeEach(() => {
    // Create mock service
    mockContractService = {
      getContractById: jest.fn(),
      getContracts: jest.fn()
    };

    // Create controller with mock service
    contractController = new ContractController(mockContractService);

    // Create mock req and res objects
    mockReq = {
      params: {},
      profile: { id: 1 }
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
      json: jest.fn()
    };
  });

  describe('getContractById', () => {
    it('should return contract if user is authorized', async () => {
      // Arrange
      const contractId = '1';
      const profileId = 1;
      const mockContract = { id: contractId, ClientId: profileId };
      
      mockReq.params.id = contractId;
      mockReq.profile.id = profileId;
      
      mockContractService.getContractById.mockResolvedValue(mockContract);

      // Act
      await contractController.getContractById(mockReq, mockRes);

      // Assert
      expect(mockContractService.getContractById).toHaveBeenCalledWith(contractId, profileId);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockContract
      }));
    });

    it('should handle not found error', async () => {
      // Arrange
      const contractId = '999';
      const profileId = 1;
      const error = new NotFoundError('Contract not found');
      
      mockReq.params.id = contractId;
      mockReq.profile.id = profileId;
      
      mockContractService.getContractById.mockRejectedValue(error);

      // Act
      await contractController.getContractById(mockReq, mockRes);

      // Assert
      expect(mockContractService.getContractById).toHaveBeenCalledWith(contractId, profileId);
      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.stringContaining('not found')
      }));
    });

    it('should handle unexpected errors', async () => {
      // Arrange
      const contractId = '1';
      const profileId = 1;
      const error = new Error('Unexpected error');
      
      mockReq.params.id = contractId;
      mockReq.profile.id = profileId;
      
      mockContractService.getContractById.mockRejectedValue(error);

      // Act
      await contractController.getContractById(mockReq, mockRes);

      // Assert
      expect(mockContractService.getContractById).toHaveBeenCalledWith(contractId, profileId);
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.any(String)
      }));
    });
  });

  describe('getContracts', () => {
    it('should return list of active contracts', async () => {
      // Arrange
      const profileId = 1;
      const mockContracts = [
        { id: 1, ClientId: profileId },
        { id: 2, ClientId: profileId }
      ];
      
      mockReq.profile.id = profileId;
      
      mockContractService.getContracts.mockResolvedValue(mockContracts);

      // Act
      await contractController.getContracts(mockReq, mockRes);

      // Assert
      expect(mockContractService.getContracts).toHaveBeenCalledWith(profileId);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockContracts
      }));
    });

    it('should return empty array if no active contracts', async () => {
      // Arrange
      const profileId = 1;
      
      mockReq.profile.id = profileId;
      
      mockContractService.getContracts.mockResolvedValue([]);

      // Act
      await contractController.getContracts(mockReq, mockRes);

      // Assert
      expect(mockContractService.getContracts).toHaveBeenCalledWith(profileId);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: []
      }));
    });

    it('should handle unexpected errors', async () => {
      // Arrange
      const profileId = 1;
      const error = new Error('Unexpected error');
      
      mockReq.profile.id = profileId;
      
      mockContractService.getContracts.mockRejectedValue(error);

      // Act
      await contractController.getContracts(mockReq, mockRes);

      // Assert
      expect(mockContractService.getContracts).toHaveBeenCalledWith(profileId);
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.any(String)
      }));
    });
  });
}); 