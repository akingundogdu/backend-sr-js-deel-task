const { DataTypes } = require('sequelize');
const BaseModel = require('../../../core/models/BaseModel');

/**
 * Job model representing work performed under contracts
 */
class Job extends BaseModel {
  // Payment status constants
  static PAYMENT_STATUS = {
    PAID: true,
    UNPAID: false
  };

  // Status constants as strings for display and comparison
  static STATUS = {
    PAID: 'paid',
    UNPAID: 'unpaid'
  };

  /**
   * Initialize the model with Sequelize
   * @param {Sequelize} sequelize - Sequelize instance
   * @returns {Job} - The initialized model
   */
  static init(sequelize) {
    const attributes = {
      description: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      price: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false
      },
      paid: {
        type: DataTypes.BOOLEAN,
        defaultValue: Job.PAYMENT_STATUS.UNPAID
      },
      paymentDate: {
        type: DataTypes.DATE
      }
    };
    
    const options = {
      modelName: 'Job'
    };
    
    return super.init(sequelize, attributes, options);
  }

  /**
   * Define model associations
   * @param {Object} models - All registered models
   */
  static associate(models) {
    this.belongsTo(models.Contract);
  }

  /**
   * Check if job is paid
   * @returns {Boolean} - True if job is paid
   */
  isPaid() {
    return Boolean(this.paid) === Job.PAYMENT_STATUS.PAID;
  }

  /**
   * Mark job as paid with current date
   */
  markAsPaid() {
    this.paid = Job.PAYMENT_STATUS.PAID;
    this.paymentDate = new Date();
  }

  /**
   * Get job status
   * @returns {String} - Job status (paid or unpaid)
   */
  getStatus() {
    return this.paid ? Job.STATUS.PAID : Job.STATUS.UNPAID;
  }
}

module.exports = Job; 