const { Op, QueryTypes } = require('sequelize');
const BaseRepository = require('../../../core/repositories/BaseRepository');
const Job = require('../../job/models/Job');

/**
 * Repository for admin-related database operations
 */
class AdminRepository extends BaseRepository {
  constructor(Profile, Contract, Job, sequelize) {
    super(Profile, sequelize);
    this.Contract = Contract;
    this.Job = Job;
  }

  /**
   * Find the profession that earned the most money within a date range
   * @param {Date} startDate - Start date of the range
   * @param {Date} endDate - End date of the range
   * @returns {Object} - The profession with total earnings
   */
  async findBestProfession(startDate, endDate) {
    const query = `
      SELECT 
        p.profession,
        SUM(j.price) as earned
      FROM Jobs j
      INNER JOIN Contracts c ON j.ContractId = c.id
      INNER JOIN Profiles p ON c.ContractorId = p.id
      WHERE 
        j.paid = :paid AND
        j.paymentDate BETWEEN :startDate AND :endDate
      GROUP BY p.profession
      ORDER BY earned DESC
      LIMIT 1
    `;

    const [result] = await this.sequelize.query(query, {
      replacements: { 
        startDate: startDate.toISOString(), 
        endDate: endDate.toISOString(),
        paid: Job.PAYMENT_STATUS.PAID
      },
      type: QueryTypes.SELECT
    });

    return result;
  }

  /**
   * Find the clients who paid the most within a date range
   * @param {Date} startDate - Start date of the range
   * @param {Date} endDate - End date of the range
   * @param {Number} limit - Number of clients to return
   * @returns {Array} - List of clients with payment amounts
   */
  async findBestClients(startDate, endDate, limit) {
    const query = `
      SELECT 
        p.id,
        p.firstName || ' ' || p.lastName as fullName,
        SUM(j.price) as paid
      FROM Jobs j
      INNER JOIN Contracts c ON j.ContractId = c.id
      INNER JOIN Profiles p ON c.ClientId = p.id
      WHERE 
        j.paid = :paid AND
        j.paymentDate BETWEEN :startDate AND :endDate
      GROUP BY p.id
      ORDER BY paid DESC
      LIMIT :limit
    `;

    const results = await this.sequelize.query(query, {
      replacements: { 
        startDate: startDate.toISOString(), 
        endDate: endDate.toISOString(),
        limit,
        paid: Job.PAYMENT_STATUS.PAID
      },
      type: QueryTypes.SELECT
    });

    return results;
  }
}

module.exports = AdminRepository; 