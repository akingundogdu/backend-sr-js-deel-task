const { DataTypes } = require('sequelize');
const BaseModel = require('../../../core/models/BaseModel');

/**
 * Profile model representing clients and contractors
 */
class Profile extends BaseModel {
  // Profile type constants
  static TYPE = {
    CLIENT: 'client',
    CONTRACTOR: 'contractor'
  };

  /**
   * Initialize the model with Sequelize
   * @param {Sequelize} sequelize - Sequelize instance
   * @returns {Profile} - The initialized model
   */
  static init(sequelize) {
    const attributes = {
      firstName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      lastName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      profession: {
        type: DataTypes.STRING,
        allowNull: false
      },
      balance: {
        type: DataTypes.DECIMAL(12, 2)
      },
      type: {
        type: DataTypes.ENUM(
          Profile.TYPE.CLIENT,
          Profile.TYPE.CONTRACTOR
        )
      }
    };
    
    const options = {
      modelName: 'Profile'
    };
    
    return super.init(sequelize, attributes, options);
  }

  /**
   * Define model associations
   * @param {Object} models - All registered models
   */
  static associate(models) {
    this.hasMany(models.Contract, { as: 'Contractor', foreignKey: 'ContractorId' });
    this.hasMany(models.Contract, { as: 'Client', foreignKey: 'ClientId' });
  }

  /**
   * Get full name of the profile
   * @returns {String} - Full name
   */
  getFullName() {
    return `${this.firstName} ${this.lastName}`;
  }

  /**
   * Check if profile is a client
   * @returns {Boolean} - True if profile is a client
   */
  isClient() {
    return this.type === Profile.TYPE.CLIENT;
  }

  /**
   * Check if profile is a contractor
   * @returns {Boolean} - True if profile is a contractor
   */
  isContractor() {
    return this.type === Profile.TYPE.CONTRACTOR;
  }
}

module.exports = Profile; 