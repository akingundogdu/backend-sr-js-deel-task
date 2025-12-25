const BaseService = require('../../../core/services/BaseService');

/**
 * Service for handling contract-related business logic
 */
class ContractService extends BaseService {
  /**
   * Get a contract by ID if it belongs to the profile
   * @param {Number} id - The contract ID
   * @param {Number} profileId - The profile ID
   * @returns {Object} - The contract object
   */
  async getContractById(id, profileId) {
    // First check if the contract exists at all
    const contractExists = await this.repository.findById(id);
    
    if (!contractExists) {
      throw this.createNotFoundError('Contract not found');
    }
    
    // Then check if the contract belongs to the profile
    const contract = await this.repository.findByIdAndProfile(id, profileId);
    
    if (!contract) {
      throw this.createAuthorizationError('Unauthorized: Contract does not belong to this user');
    }
    
    return contract;
  }

  /**
   * Get all non-terminated contracts for a profile
   * @param {Number} profileId - The profile ID
   * @returns {Array} - List of contracts
   */
  async getContracts(profileId) {
    return await this.repository.findActiveContractsByProfile(profileId);
  }
}

module.exports = ContractService; 