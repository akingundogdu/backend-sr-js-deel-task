const BaseService = require('../../../core/services/BaseService');

/**
 * Service for handling admin-related business logic
 */
class AdminService extends BaseService {
  /**
   * Get the profession that earned the most money within a date range
   * @param {Date} startDate - Start date of the range
   * @param {Date} endDate - End date of the range
   * @returns {Object} - The best profession with earnings
   */
  async getBestProfession(startDate, endDate) {
    // Validate dates
    if (!startDate || !endDate) {
      throw this.createValidationError('Start and end dates are required');
    }
    
    if (startDate > endDate) {
      throw this.createValidationError('Start date must be before end date');
    }
    
    const result = await this.repository.findBestProfession(startDate, endDate);
    
    if (!result) {
      return { message: 'No professions found with paid jobs in the specified date range' };
    }
    
    return result;
  }

  /**
   * Get the clients who paid the most within a date range
   * @param {Date} startDate - Start date of the range
   * @param {Date} endDate - End date of the range
   * @param {Number} limit - Number of clients to return
   * @returns {Array} - List of clients with payment amounts
   */
  async getBestClients(startDate, endDate, limit = 2) {
    // Validate dates
    if (!startDate || !endDate) {
      throw this.createValidationError('Start and end dates are required');
    }
    
    if (startDate > endDate) {
      throw this.createValidationError('Start date must be before end date');
    }
    
    // Validate limit
    const parsedLimit = parseInt(limit);
    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      throw this.createValidationError('Limit must be a positive number');
    }
    
    const results = await this.repository.findBestClients(startDate, endDate, parsedLimit);
    
    if (!results || results.length === 0) {
      return { message: 'No clients found with paid jobs in the specified date range' };
    }
    
    return results;
  }
}

module.exports = AdminService; 