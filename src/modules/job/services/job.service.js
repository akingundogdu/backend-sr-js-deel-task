const BaseService = require('../../../core/services/BaseService');
const Job = require('../models/Job');
const Contract = require('../../contract/models/Contract');

/**
 * Service for handling job-related business logic
 */
class JobService extends BaseService {
  constructor(jobRepository, profileRepository) {
    super(jobRepository);
    this.profileRepository = profileRepository;
  }

  /**
   * Get all unpaid jobs for active contracts
   * @param {Number} profileId - The profile ID
   * @returns {Array} - List of unpaid jobs
   */
  async getUnpaidJobs(profileId) {
    return await this.repository.findUnpaidJobsByProfile(profileId);
  }

  /**
   * Pay for a job
   * @param {Number} jobId - The job ID
   * @param {Number} clientId - The client's profile ID
   * @returns {Object} - The updated job and profiles
   */
  async payForJob(jobId, clientId) {
    const job = await this.repository.findJobWithDetails(jobId);
    
    if (!job) {
      throw this.createNotFoundError('Job not found');
    }
    
    if (job.paid === Job.PAYMENT_STATUS.PAID) {
      throw this.createValidationError('Job has already been paid');
    }
    
    const contract = job.Contract;
    
    if (contract.status !== Contract.STATUS.IN_PROGRESS) {
      throw this.createValidationError('Cannot pay for a job that is not part of an active contract');
    }
    
    if (contract.ClientId !== clientId) {
      throw this.createAuthorizationError('This job does not belong to the client');
    }
    
    const client = contract.Client;
    
    if (client.balance < job.price) {
      throw this.createValidationError('Insufficient funds');
    }
    
    return await this.repository.payForJob(jobId, clientId, job.price);
  }
}

module.exports = JobService; 