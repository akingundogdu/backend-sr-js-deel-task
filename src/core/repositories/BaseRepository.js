/**
 * Base repository class that all repositories should extend
 * Provides common data access functionality
 */
class BaseRepository {
  constructor(model, sequelize) {
    this.model = model;
    this.sequelize = sequelize;
  }

  /**
   * Begin a database transaction
   * @returns {Transaction} - Sequelize transaction object
   */
  async beginTransaction() {
    return await this.sequelize.transaction();
  }

  /**
   * Find a record by ID
   * @param {Number} id - Record ID
   * @param {Object} options - Additional options (transaction, includes, etc.)
   * @returns {Object} - Found record or null
   */
  async findById(id, options = {}) {
    return await this.model.findByPk(id, options);
  }

  /**
   * Find all records matching criteria
   * @param {Object} criteria - Where conditions
   * @param {Object} options - Additional options (transaction, includes, etc.)
   * @returns {Array} - List of found records
   */
  async findAll(criteria = {}, options = {}) {
    return await this.model.findAll({
      where: criteria,
      ...options
    });
  }

  /**
   * Create a new record
   * @param {Object} data - Record data
   * @param {Object} options - Additional options (transaction, etc.)
   * @returns {Object} - Created record
   */
  async create(data, options = {}) {
    return await this.model.create(data, options);
  }

  /**
   * Update a record
   * @param {Number} id - Record ID
   * @param {Object} data - Updated data
   * @param {Object} options - Additional options (transaction, etc.)
   * @returns {Object} - Updated record
   */
  async update(id, data, options = {}) {
    const record = await this.findById(id, options);
    if (!record) return null;
    return await record.update(data, options);
  }

  /**
   * Delete a record
   * @param {Number} id - Record ID
   * @param {Object} options - Additional options (transaction, etc.)
   * @returns {Boolean} - True if record was deleted
   */
  async delete(id, options = {}) {
    const record = await this.findById(id, options);
    if (!record) return false;
    await record.destroy(options);
    return true;
  }
}

module.exports = BaseRepository; 