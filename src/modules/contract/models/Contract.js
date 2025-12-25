const { DataTypes } = require('sequelize');
const BaseModel = require('../../../core/models/BaseModel');

/**
 * Contract model representing agreements between clients and contractors
 */
class Contract extends BaseModel {
  // Status constants
  static STATUS = {
    NEW: 'new',
    IN_PROGRESS: 'in_progress',
    TERMINATED: 'terminated'
  };

  /**
   * Initialize the model with Sequelize
   * @param {Sequelize} sequelize - Sequelize instance
   * @returns {Contract} - The initialized model
   */
  static init(sequelize) {
    const attributes = {
      terms: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM(
          Contract.STATUS.NEW,
          Contract.STATUS.IN_PROGRESS, 
          Contract.STATUS.TERMINATED
        )
      }
    };
    
    const options = {
      modelName: 'Contract'
    };
    
    return super.init(sequelize, attributes, options);
  }

  /**
   * Define model associations
   * @param {Object} models - All registered models
   */
  static associate(models) {
    this.belongsTo(models.Profile, { as: 'Contractor' });
    this.belongsTo(models.Profile, { as: 'Client' });
    this.hasMany(models.Job);
  }

  /**
   * Check if contract is active (in_progress)
   * @returns {Boolean} - True if contract is active
   */
  isActive() {
    return this.status === Contract.STATUS.IN_PROGRESS;
  }

  /**
   * Check if contract is terminated
   * @returns {Boolean} - True if contract is terminated
   */
  isTerminated() {
    return this.status === Contract.STATUS.TERMINATED;
  }

  /**
   * Check if contract is new
   * @returns {Boolean} - True if contract is new
   */
  isNew() {
    return this.status === Contract.STATUS.NEW;
  }
}

module.exports = Contract; 