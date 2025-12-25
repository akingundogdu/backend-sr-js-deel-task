const Sequelize = require('sequelize');
const ProfileModel = require('../modules/profile/models/Profile');
const ContractModel = require('../modules/contract/models/Contract');
const JobModel = require('../modules/job/models/Job');
const config = require('../config/config');

// Initialize Sequelize with configuration from environment variables
const sequelize = new Sequelize({
  dialect: config.database.dialect,
  storage: config.database.storage,
  logging: config.database.logging
});

// Initialize models
const Profile = ProfileModel.init(sequelize);
const Contract = ContractModel.init(sequelize);
const Job = JobModel.init(sequelize);

// Create models registry
const models = {
  Profile,
  Contract,
  Job
};

// Call associate method on each model
Object.values(models)
  .filter(model => typeof model.associate === 'function')
  .forEach(model => model.associate(models));

// Export models and Sequelize instance
module.exports = {
  sequelize,
  ...models
}; 