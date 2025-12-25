const { Op } = require('sequelize');
const BaseRepository = require('../../../core/repositories/BaseRepository');

/**
 * Repository for profile-related database operations
 */
class ProfileRepository extends BaseRepository {
  /**
   * Constructor for ProfileRepository
   * @param {Object} models - The application models object or Profile model 
   * @param {Object} [Job] - The Job model (optional if models is provided)
   * @param {Object} [Contract] - The Contract model (optional if models is provided)
   * @param {Object} [sequelize] - The sequelize instance (optional if models is provided)
   */
  constructor(models, Job, Contract, sequelize) {
    // Handle both individual models or models object
    if (models && models.Profile) {
      super(models.Profile, models.sequelize);
      this.Job = models.Job;
      this.Contract = models.Contract;
    } else {
      super(models, sequelize);
      this.Job = Job;
      this.Contract = Contract;
    }
  }

  /**
   * Update a profile's balance
   * @param {Number} id - The profile ID
   * @param {Number} amount - The amount to add to the balance
   * @returns {Object} - The updated profile
   */
  async updateBalance(id, amount) {
    const transaction = await this.beginTransaction();
    
    try {
      const profile = await this.findById(id, { transaction });
      
      if (!profile) {
        throw new Error('Profile not found');
      }
      
      // Check if profile is a client
      if (profile.type !== 'client') {
        throw new Error('Only clients can deposit money');
      }
      
      profile.balance += parseFloat(amount);
      await profile.save({ transaction });
      
      await transaction.commit();
      return profile;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Get the sum of all unpaid jobs for a client
   * @param {Number} clientId - The client's profile ID
   * @returns {Number} - The total amount of unpaid jobs
   */
  async getTotalUnpaidJobs(clientId) {
    const result = await this.Job.sum('price', {
      where: {
        paid: { [Op.not]: true }
      },
      include: [{
        model: this.Contract,
        where: {
          ClientId: clientId,
          status: 'in_progress'
        }
      }]
    });
    
    return result || 0;
  }
}

module.exports = ProfileRepository; 