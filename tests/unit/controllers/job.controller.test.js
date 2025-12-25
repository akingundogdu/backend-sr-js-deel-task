const JobController = require('../../../src/modules/job/controllers/job.controller');
const { ValidationError, NotFoundError, AuthorizationError } = require('../../../src/core/errors');

describe('JobController', () => {
  let jobController;
  let mockJobService;
  let mockReq;
  let mockRes;

  beforeEach(() => {
    // Create mock service
    mockJobService = {
      getUnpaidJobs: jest.fn(),
      payForJob: jest.fn()
    };

    // Create controller with mock service
    jobController = new JobController(mockJobService);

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

  describe('getUnpaidJobs', () => {
    it('should return unpaid jobs list', async () => {
      // Arrange
      const profileId = 1;
      const mockJobs = [
        { id: 1, paid: null, Contract: { ClientId: profileId } },
        { id: 2, paid: null, Contract: { ClientId: profileId } }
      ];
      
      mockReq.profile.id = profileId;
      
      mockJobService.getUnpaidJobs.mockResolvedValue(mockJobs);

      // Act
      await jobController.getUnpaidJobs(mockReq, mockRes);

      // Assert
      expect(mockJobService.getUnpaidJobs).toHaveBeenCalledWith(profileId);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockJobs
      }));
    });

    it('should return empty array if no unpaid jobs', async () => {
      // Arrange
      const profileId = 1;
      
      mockReq.profile.id = profileId;
      
      mockJobService.getUnpaidJobs.mockResolvedValue([]);

      // Act
      await jobController.getUnpaidJobs(mockReq, mockRes);

      // Assert
      expect(mockJobService.getUnpaidJobs).toHaveBeenCalledWith(profileId);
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
      
      mockJobService.getUnpaidJobs.mockRejectedValue(error);

      // Act
      await jobController.getUnpaidJobs(mockReq, mockRes);

      // Assert
      expect(mockJobService.getUnpaidJobs).toHaveBeenCalledWith(profileId);
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.any(String)
      }));
    });
  });

  describe('payForJob', () => {
    it('should process job payment and return success', async () => {
      // Arrange
      const jobId = '1';
      const clientId = 1;
      const mockUpdatedJob = { 
        id: jobId, 
        paid: true, 
        paymentDate: new Date() 
      };
      
      mockReq.params.job_id = jobId;
      mockReq.profile.id = clientId;
      
      mockJobService.payForJob.mockResolvedValue(mockUpdatedJob);

      // Act
      await jobController.payForJob(mockReq, mockRes);

      // Assert
      expect(mockJobService.payForJob).toHaveBeenCalledWith(jobId, clientId);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockUpdatedJob
      }));
    });

    it('should handle not found errors', async () => {
      // Arrange
      const jobId = '999';
      const clientId = 1;
      const error = new NotFoundError('Job not found');
      
      mockReq.params.job_id = jobId;
      mockReq.profile.id = clientId;
      
      mockJobService.payForJob.mockRejectedValue(error);

      // Act
      await jobController.payForJob(mockReq, mockRes);

      // Assert
      expect(mockJobService.payForJob).toHaveBeenCalledWith(jobId, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.stringContaining('not found')
      }));
    });

    it('should handle validation errors', async () => {
      // Arrange
      const jobId = '1';
      const clientId = 1;
      const error = new ValidationError('Insufficient funds');
      
      mockReq.params.job_id = jobId;
      mockReq.profile.id = clientId;
      
      mockJobService.payForJob.mockRejectedValue(error);

      // Act
      await jobController.payForJob(mockReq, mockRes);

      // Assert
      expect(mockJobService.payForJob).toHaveBeenCalledWith(jobId, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.stringContaining('Insufficient funds')
      }));
    });

    it('should handle authorization errors', async () => {
      // Arrange
      const jobId = '1';
      const clientId = 1;
      const error = new AuthorizationError('Not authorized');
      
      mockReq.params.job_id = jobId;
      mockReq.profile.id = clientId;
      
      mockJobService.payForJob.mockRejectedValue(error);

      // Act
      await jobController.payForJob(mockReq, mockRes);

      // Assert
      expect(mockJobService.payForJob).toHaveBeenCalledWith(jobId, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.stringContaining('Not authorized')
      }));
    });

    it('should handle unexpected errors', async () => {
      // Arrange
      const jobId = '1';
      const clientId = 1;
      const error = new Error('Unexpected error');
      
      mockReq.params.job_id = jobId;
      mockReq.profile.id = clientId;
      
      mockJobService.payForJob.mockRejectedValue(error);

      // Act
      await jobController.payForJob(mockReq, mockRes);

      // Assert
      expect(mockJobService.payForJob).toHaveBeenCalledWith(jobId, clientId);
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.any(String)
      }));
    });
  });
}); 