const JobService = require('../../../src/modules/job/services/job.service');
const Contract = require('../../../src/modules/contract/models/Contract');
const Job = require('../../../src/modules/job/models/Job');

describe('JobService', () => {
  let jobService;
  let mockJobRepository;
  let mockProfileRepository;

  beforeEach(() => {
    // Create mock repositories
    mockJobRepository = {
      findUnpaidJobsByProfile: jest.fn(),
      findJobWithDetails: jest.fn(),
      payForJob: jest.fn()
    };
    
    mockProfileRepository = {
      findById: jest.fn()
    };

    // Create service with mock repositories
    jobService = new JobService(mockJobRepository, mockProfileRepository);
  });

  describe('getUnpaidJobs', () => {
    it('should return unpaid jobs for a profile', async () => {
      // Arrange
      const profileId = 1;
      const mockJobs = [
        { id: 1, paid: null, Contract: { ClientId: profileId } },
        { id: 2, paid: null, Contract: { ClientId: profileId } }
      ];
      
      mockJobRepository.findUnpaidJobsByProfile.mockResolvedValue(mockJobs);

      // Act
      const result = await jobService.getUnpaidJobs(profileId);

      // Assert
      expect(result).toBe(mockJobs);
      expect(mockJobRepository.findUnpaidJobsByProfile).toHaveBeenCalledWith(profileId);
    });

    it('should return empty array if no unpaid jobs exist', async () => {
      // Arrange
      const profileId = 1;
      
      mockJobRepository.findUnpaidJobsByProfile.mockResolvedValue([]);

      // Act
      const result = await jobService.getUnpaidJobs(profileId);

      // Assert
      expect(result).toEqual([]);
      expect(mockJobRepository.findUnpaidJobsByProfile).toHaveBeenCalledWith(profileId);
    });
  });

  describe('payForJob', () => {
    it('should process payment successfully', async () => {
      // Arrange
      const jobId = 1;
      const clientId = 2;
      const contractorId = 3;
      const jobPrice = 100;
      
      const mockClient = { 
        id: clientId, 
        balance: 200 // Enough balance
      };
      
      const mockContract = {
        id: 1,
        status: Contract.STATUS.IN_PROGRESS,
        ClientId: clientId,
        ContractorId: contractorId,
        Client: mockClient
      };
      
      const mockJob = {
        id: jobId,
        price: jobPrice,
        paid: null,
        Contract: mockContract
      };
      
      const mockUpdatedJob = {
        ...mockJob,
        paid: true,
        paymentDate: new Date()
      };
      
      mockJobRepository.findJobWithDetails.mockResolvedValue(mockJob);
      mockJobRepository.payForJob.mockResolvedValue(mockUpdatedJob);

      // Act
      const result = await jobService.payForJob(jobId, clientId);

      // Assert
      expect(result).toBe(mockUpdatedJob);
      expect(mockJobRepository.findJobWithDetails).toHaveBeenCalledWith(jobId);
      expect(mockJobRepository.payForJob).toHaveBeenCalledWith(jobId, clientId, jobPrice);
    });

    it('should throw not found error if job does not exist', async () => {
      // Arrange
      const jobId = 999;
      const clientId = 1;
      
      mockJobRepository.findJobWithDetails.mockResolvedValue(null);

      // Act & Assert
      await expect(jobService.payForJob(jobId, clientId))
        .rejects.toThrow('Job not found');
      
      expect(mockJobRepository.findJobWithDetails).toHaveBeenCalledWith(jobId);
      expect(mockJobRepository.payForJob).not.toHaveBeenCalled();
    });

    it('should throw validation error if job is already paid', async () => {
      // Arrange
      const jobId = 1;
      const clientId = 2;
      
      const mockJob = {
        id: jobId,
        price: 100,
        paid: true, // Already paid
        Contract: {
          id: 1,
          status: Contract.STATUS.IN_PROGRESS,
          ClientId: clientId,
          Client: { id: clientId, balance: 200 }
        }
      };
      
      mockJobRepository.findJobWithDetails.mockResolvedValue(mockJob);

      // Act & Assert
      await expect(jobService.payForJob(jobId, clientId))
        .rejects.toThrow('Job has already been paid');
      
      expect(mockJobRepository.findJobWithDetails).toHaveBeenCalledWith(jobId);
      expect(mockJobRepository.payForJob).not.toHaveBeenCalled();
    });

    it('should throw validation error if contract is not active', async () => {
      // Arrange
      const jobId = 1;
      const clientId = 2;
      
      const mockJob = {
        id: jobId,
        price: 100,
        paid: null,
        Contract: {
          id: 1,
          status: Contract.STATUS.TERMINATED, // Not active
          ClientId: clientId,
          Client: { id: clientId, balance: 200 }
        }
      };
      
      mockJobRepository.findJobWithDetails.mockResolvedValue(mockJob);

      // Act & Assert
      await expect(jobService.payForJob(jobId, clientId))
        .rejects.toThrow('Cannot pay for a job that is not part of an active contract');
      
      expect(mockJobRepository.findJobWithDetails).toHaveBeenCalledWith(jobId);
      expect(mockJobRepository.payForJob).not.toHaveBeenCalled();
    });

    it('should throw authorization error if job does not belong to client', async () => {
      // Arrange
      const jobId = 1;
      const clientId = 2;
      const otherClientId = 3;
      
      const mockJob = {
        id: jobId,
        price: 100,
        paid: null,
        Contract: {
          id: 1,
          status: Contract.STATUS.IN_PROGRESS,
          ClientId: otherClientId, // Different client
          Client: { id: otherClientId, balance: 200 }
        }
      };
      
      mockJobRepository.findJobWithDetails.mockResolvedValue(mockJob);

      // Act & Assert
      await expect(jobService.payForJob(jobId, clientId))
        .rejects.toThrow('This job does not belong to the client');
      
      expect(mockJobRepository.findJobWithDetails).toHaveBeenCalledWith(jobId);
      expect(mockJobRepository.payForJob).not.toHaveBeenCalled();
    });

    it('should throw validation error if client has insufficient funds', async () => {
      // Arrange
      const jobId = 1;
      const clientId = 2;
      const jobPrice = 100;
      
      const mockJob = {
        id: jobId,
        price: jobPrice,
        paid: null,
        Contract: {
          id: 1,
          status: Contract.STATUS.IN_PROGRESS,
          ClientId: clientId,
          Client: { id: clientId, balance: 50 } // Not enough balance
        }
      };
      
      mockJobRepository.findJobWithDetails.mockResolvedValue(mockJob);

      // Act & Assert
      await expect(jobService.payForJob(jobId, clientId))
        .rejects.toThrow('Insufficient funds');
      
      expect(mockJobRepository.findJobWithDetails).toHaveBeenCalledWith(jobId);
      expect(mockJobRepository.payForJob).not.toHaveBeenCalled();
    });
  });
}); 