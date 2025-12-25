const { Op } = require('sequelize');
const BaseRepository = require('../../../core/repositories/BaseRepository');
const Job = require('../models/Job');
const Contract = require('../../contract/models/Contract');

/**
 * Repository for job-related database operations
 */
class JobRepository extends BaseRepository {
  constructor(Job, Contract, Profile, sequelize) {
    super(Job, sequelize);
    this.Contract = Contract;
    this.Profile = Profile;
  }

  /**
   * Find all unpaid jobs for a profile's active contracts
   * @param {Number} profileId - The profile ID
   * @returns {Array} - List of job objects
   */
  async findUnpaidJobsByProfile(profileId) {
    return await this.model.findAll({
      where: {
        paid: { [Op.not]: Job.PAYMENT_STATUS.PAID }
      },
      include: [{
        model: this.Contract,
        where: {
          status: Contract.STATUS.IN_PROGRESS,
          [Op.or]: [
            { ClientId: profileId },
            { ContractorId: profileId }
          ]
        },
        include: [
          { model: this.Profile, as: 'Client' },
          { model: this.Profile, as: 'Contractor' }
        ]
      }]
    });
  }

  /**
   * Find a job by ID with its associated contract and profiles
   * @param {Number} jobId - The job ID
   * @returns {Object} - The job object with associations
   */
  async findJobWithDetails(jobId) {
    return await this.model.findOne({
      where: { id: jobId },
      include: [{
        model: this.Contract,
        include: [
          { model: this.Profile, as: 'Client' },
          { model: this.Profile, as: 'Contractor' }
        ]
      }]
    });
  }

  /**
   * Pay for a job (update job and transfer money between profiles)
   * @param {Number} jobId - The job ID
   * @param {Number} clientId - The client's profile ID
   * @param {Number} amount - The amount to pay
   * @returns {Object} - The updated job
   */
  async payForJob(jobId, clientId, amount) {
    const transaction = await this.beginTransaction();
    
    try {
      // Get job with contract and profiles
      const job = await this.findJobWithDetails(jobId, { transaction });
      
      if (!job) {
        throw new Error('Job not found');
      }
      
      if (job.paid === Job.PAYMENT_STATUS.PAID) {
        throw new Error('Job has already been paid');
      }
      
      const contract = job.Contract;
      
      if (contract.status !== Contract.STATUS.IN_PROGRESS) {
        throw new Error('Cannot pay for a job that is not part of an active contract');
      }
      
      if (contract.ClientId !== clientId) {
        throw new Error('This job does not belong to the client');
      }
      
      const client = contract.Client;
      const contractor = contract.Contractor;
      
      if (client.balance < amount) {
        throw new Error('Insufficient funds');
      }
      
      // Update client balance
      client.balance -= parseFloat(amount);
      await client.save({ transaction });
      
      // Update contractor balance
      contractor.balance += parseFloat(amount);
      await contractor.save({ transaction });
      
      // Mark job as paid
      job.paid = Job.PAYMENT_STATUS.PAID;
      job.paymentDate = new Date();
      await job.save({ transaction });
      
      await transaction.commit();
      return job;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
}

module.exports = JobRepository; 