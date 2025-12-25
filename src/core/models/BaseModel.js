const { Model } = require('sequelize');

/**
 * Base model class that all models should extend
 * Provides common functionality and encapsulates Sequelize
 */
class BaseModel extends Model {
  /**
   * Initialize the model with Sequelize
   * Must be implemented by child classes with correct schema
   * @param {Sequelize} sequelize - Sequelize instance
   * @param {Object} attributes - Model attributes
   * @param {Object} options - Model options
   * @returns {BaseModel} - The initialized model
   */
  static init(sequelize, attributes, options = {}) {
    // Call the parent Model's init method with the correct parameter order
    return super.init(attributes, { ...options, sequelize });
  }

  /**
   * Define model associations
   * Should be implemented by child classes that have associations
   * @param {Object} models - All registered models
   * @returns {void}
   */
  static associate(models) {
    // By default, models have no associations
  }
}

module.exports = BaseModel; 