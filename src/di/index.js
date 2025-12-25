const { Profile, Contract, Job, sequelize } = require('../models');

//I'm keeping as simple as possible, but in the real world scenario, I would keep the modules in separate files
// and would use professional dependency injection packages like InversifyJS or other similar packages
// and also would inject the necessary instances to the controllers and services using constructor injection
// Profile module
const ProfileRepository = require('../modules/profile/repositories/profile.repository');
const ProfileService = require('../modules/profile/services/profile.service');
const ProfileController = require('../modules/profile/controllers/profile.controller');

// Contract module
const ContractRepository = require('../modules/contract/repositories/contract.repository');
const ContractService = require('../modules/contract/services/contract.service');
const ContractController = require('../modules/contract/controllers/contract.controller');

// Job module
const JobRepository = require('../modules/job/repositories/job.repository');
const JobService = require('../modules/job/services/job.service');
const JobController = require('../modules/job/controllers/job.controller');

// Admin module
const AdminRepository = require('../modules/admin/repositories/admin.repository');
const AdminService = require('../modules/admin/services/admin.service');
const AdminController = require('../modules/admin/controllers/admin.controller');

// Initialize repositories
const profileRepository = new ProfileRepository(Profile, Job, Contract, sequelize);
const contractRepository = new ContractRepository(Contract, Profile, sequelize);
const jobRepository = new JobRepository(Job, Contract, Profile, sequelize);
const adminRepository = new AdminRepository(Profile, Contract, Job, sequelize);

// Initialize services
const profileService = new ProfileService(profileRepository);
const contractService = new ContractService(contractRepository);
const jobService = new JobService(jobRepository, profileRepository);
const adminService = new AdminService(adminRepository);

// Initialize controllers
const profileController = new ProfileController(profileService);
const contractController = new ContractController(contractService);
const jobController = new JobController(jobService);
const adminController = new AdminController(adminService);

module.exports = {
  profileController,
  contractController,
  jobController,
  adminController
}; 