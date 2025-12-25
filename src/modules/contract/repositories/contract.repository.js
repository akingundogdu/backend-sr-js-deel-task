const { Op } = require('sequelize');
const BaseRepository = require('../../../core/repositories/BaseRepository');
const Contract = require('../models/Contract');

/**
 * Repository for contract-related database operations
 */
class ContractRepository extends BaseRepository {
  constructor(Contract, Profile, sequelize) {
    super(Contract, sequelize);
    this.Profile = Profile;
  }

  /**
   * Find a contract by ID and associated with a profile
   * @param {Number} id - The contract ID
   * @param {Number} profileId - The profile ID
   * @returns {Object} - The contract object
   */
  async findByIdAndProfile(id, profileId) {
    return await this.model.findOne({
      where: {
        id,
        [Op.or]: [
          { ClientId: profileId },
          { ContractorId: profileId }
        ]
      },
      include: [
        { model: this.Profile, as: 'Client' },
        { model: this.Profile, as: 'Contractor' }
      ]
    });
  }

  /**
   * Find all non-terminated contracts for a profile
   * @param {Number} profileId - The profile ID
   * @returns {Array} - List of contract objects
   */
  async findActiveContractsByProfile(profileId) {
    return await this.model.findAll({
      where: {
        status: { [Op.ne]: Contract.STATUS.TERMINATED },
        [Op.or]: [
          { ClientId: profileId },
          { ContractorId: profileId }
        ]
      },
      include: [
        { model: this.Profile, as: 'Client' },
        { model: this.Profile, as: 'Contractor' }
      ]
    });
  }
}

module.exports = ContractRepository; 