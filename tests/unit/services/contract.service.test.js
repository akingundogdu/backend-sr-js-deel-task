const ContractService = require('../../../src/modules/contract/services/contract.service');

describe('ContractService', () => {
  let contractService;
  let mockContractRepository;

  beforeEach(() => {
    // Create mock repository
    mockContractRepository = {
      findById: jest.fn(),
      findByIdAndProfile: jest.fn(),
      findActiveContractsByProfile: jest.fn()
    };

    // Create service with mock repository
    contractService = new ContractService(mockContractRepository);
  });

  describe('getContractById', () => {
    it('should return contract if it belongs to profile', async () => {
      // Arrange
      const contractId = 1;
      const profileId = 2;
      const mockContract = { id: contractId, ClientId: profileId };
      
      mockContractRepository.findById.mockResolvedValue(mockContract);
      mockContractRepository.findByIdAndProfile.mockResolvedValue(mockContract);

      // Act
      const result = await contractService.getContractById(contractId, profileId);

      // Assert
      expect(result).toBe(mockContract);
      expect(mockContractRepository.findById).toHaveBeenCalledWith(contractId);
      expect(mockContractRepository.findByIdAndProfile).toHaveBeenCalledWith(contractId, profileId);
    });

    it('should throw not found error if contract does not exist', async () => {
      // Arrange
      const contractId = 1;
      const profileId = 2;
      
      mockContractRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(contractService.getContractById(contractId, profileId))
        .rejects.toThrow('Contract not found');
      
      expect(mockContractRepository.findById).toHaveBeenCalledWith(contractId);
      expect(mockContractRepository.findByIdAndProfile).not.toHaveBeenCalled();
    });

    it('should throw authorization error if contract does not belong to profile', async () => {
      // Arrange
      const contractId = 1;
      const profileId = 2;
      const mockContract = { id: contractId, ClientId: 999 }; // Different profile
      
      mockContractRepository.findById.mockResolvedValue(mockContract);
      mockContractRepository.findByIdAndProfile.mockResolvedValue(null);

      // Act & Assert
      await expect(contractService.getContractById(contractId, profileId))
        .rejects.toThrow('Unauthorized: Contract does not belong to this user');
      
      expect(mockContractRepository.findById).toHaveBeenCalledWith(contractId);
      expect(mockContractRepository.findByIdAndProfile).toHaveBeenCalledWith(contractId, profileId);
    });
  });

  describe('getContracts', () => {
    it('should return active contracts for profile', async () => {
      // Arrange
      const profileId = 1;
      const mockContracts = [
        { id: 1, ClientId: profileId, status: 'in_progress' },
        { id: 2, ClientId: profileId, status: 'new' }
      ];
      
      mockContractRepository.findActiveContractsByProfile.mockResolvedValue(mockContracts);

      // Act
      const result = await contractService.getContracts(profileId);

      // Assert
      expect(result).toBe(mockContracts);
      expect(mockContractRepository.findActiveContractsByProfile).toHaveBeenCalledWith(profileId);
    });

    it('should return empty array if no active contracts exist', async () => {
      // Arrange
      const profileId = 1;
      
      mockContractRepository.findActiveContractsByProfile.mockResolvedValue([]);

      // Act
      const result = await contractService.getContracts(profileId);

      // Assert
      expect(result).toEqual([]);
      expect(mockContractRepository.findActiveContractsByProfile).toHaveBeenCalledWith(profileId);
    });
  });
}); 