const BaseService = require('../../../core/services/BaseService');

/**
 * Service for handling profile-related business logic
 */
class ProfileService extends BaseService {
  /**
   * Find a profile by its ID
   * @param {Number} id - The profile ID to find
   * @returns {Object|null} - The found profile or null
   */
  async findById(id) {
    if (!id || isNaN(parseInt(id))) {
      throw this.createValidationError('Valid profile ID is required');
    }
    
    return await this.repository.findById(id);
  }

  /**
   * Deposit money into a client's balance
   * @param {Number} userId - The ID of the client
   * @param {Number} amount - The amount to deposit
   * @param {Number} requestingClientId - The ID of the client making the request
   * @returns {Object} - The updated profile
   */
  async depositMoney(userId, amount, requestingClientId) {
    // Validate amount
    if (!amount || amount <= 0) {
      throw this.createValidationError('Amount must be positive');
    }

    // Verify that userId is a client
    const client = await this.repository.findById(userId);
    if (!client) {
      throw this.createNotFoundError('Client not found');
    }

    if (!client.isClient()) {
      throw this.createValidationError('User is not a client');
    }

    // Check if requester has permission to deposit
    if (parseInt(userId) !== requestingClientId) {
      throw this.createAuthorizationError('You can only deposit to your own account');
    }

    // Get 25% deposit limit based on unpaid jobs
    const unpaidTotal = await this.repository.getTotalUnpaidJobs(userId);
    const depositLimit = unpaidTotal * 0.25;

    if (amount > depositLimit) {
      throw this.createValidationError(`Cannot deposit more than 25% of unpaid jobs total (${depositLimit})`);
    }

    // Update balance
    return await this.repository.updateBalance(userId, amount);
  }
}

module.exports = ProfileService; 