const { sequelize } = require('../../db-handler');
const ProfileRepository = require('../../../src/modules/profile/repositories/profile.repository');
const { Profile, Contract, Job } = require('../../../src/models');

describe('ProfileRepository', () => {
  let profileRepository;
  let testData = {};

  beforeAll(async () => {
    // Initialize the test database
    await sequelize.sync({ force: true });
    profileRepository = new ProfileRepository(Profile, Job, Contract, sequelize);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    // Clean database between tests
    await Profile.destroy({ where: {}, force: true });
    await Contract.destroy({ where: {}, force: true });
    await Job.destroy({ where: {}, force: true });
    
    // Set up basic test data
    // Create client profiles
    testData.clients = [];
    testData.clients[0] = await Profile.create({
      firstName: 'Test',
      lastName: 'Client1',
      profession: 'Tester',
      balance: 1000,
      type: 'client'
    });
    
    testData.clients[1] = await Profile.create({
      firstName: 'Test',
      lastName: 'Client2',
      profession: 'Tester',
      balance: 200,
      type: 'client'
    });
    
    // Create contractor profiles
    testData.contractors = [];
    testData.contractors[0] = await Profile.create({
      firstName: 'Test',
      lastName: 'Contractor1',
      profession: 'Developer',
      balance: 200,
      type: 'contractor'
    });
    
    // Create contracts
    testData.contracts = [];
    testData.contracts[0] = await Contract.create({
      terms: 'Test contract terms',
      status: 'in_progress', // Active contract
      ClientId: testData.clients[0].id,
      ContractorId: testData.contractors[0].id
    });
    
    // Create jobs
    testData.jobs = [];
    testData.jobs[0] = await Job.create({
      description: 'Unpaid job 1',
      price: 100,
      paid: false,
      paymentDate: null,
      ContractId: testData.contracts[0].id
    });
    
    testData.jobs[1] = await Job.create({
      description: 'Unpaid job 2',
      price: 200,
      paid: false,
      paymentDate: null,
      ContractId: testData.contracts[0].id
    });

    // Reset any mocks after each test
    jest.restoreAllMocks();
  });

  describe('findById', () => {
    it('should return profile by ID', async () => {
      // Arrange
      const profileId = testData.clients[0].id;
      
      // Act
      const result = await profileRepository.findById(profileId);
      
      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(profileId);
      expect(result.firstName).toBe('Test');
      expect(result.lastName).toBe('Client1');
    });

    it('should return null if profile does not exist', async () => {
      // Arrange
      const nonExistentProfileId = 9999;
      
      // Act
      const result = await profileRepository.findById(nonExistentProfileId);
      
      // Assert
      expect(result).toBeNull();
    });
  });

  describe('getTotalUnpaidJobs', () => {
    it('should return total amount of unpaid jobs for client', async () => {
      // Arrange
      const client = testData.clients[0]; // Client with unpaid jobs
      
      // Act
      const result = await profileRepository.getTotalUnpaidJobs(client.id);
      
      // Assert
      expect(result).toBe(300); // Sum of the two unpaid jobs (100 + 200)
    });

    it('should return zero if no unpaid jobs exist', async () => {
      // Arrange
      const newClient = await Profile.create({
        firstName: 'New',
        lastName: 'Client',
        profession: 'Tester',
        balance: 500,
        type: 'client'
      });
      
      // Act
      const result = await profileRepository.getTotalUnpaidJobs(newClient.id);
      
      // Assert
      expect(result).toBe(0);
    });
  });

  describe('updateBalance', () => {
    it('should increase client balance by deposit amount', async () => {
      // Arrange
      const client = testData.clients[0];
      const initialBalance = client.balance;
      const depositAmount = 100;
      
      // Mock the findById method to avoid database issues
      const mockProfile = {
        ...client.toJSON(),
        balance: initialBalance,
        type: 'client',
        save: jest.fn().mockResolvedValue({ 
          ...client.toJSON(), 
          balance: initialBalance + depositAmount 
        })
      };
      
      jest.spyOn(profileRepository, 'findById').mockResolvedValue(mockProfile);
      jest.spyOn(profileRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Act
      const result = await profileRepository.updateBalance(client.id, depositAmount);
      
      // Assert
      expect(result).toBeDefined();
      expect(result.balance).toBe(initialBalance + depositAmount);
      expect(mockProfile.save).toHaveBeenCalled();
    });

    it('should throw error if profile does not exist', async () => {
      // Arrange
      const nonExistentProfileId = 9999;
      const depositAmount = 100;
      
      // Mock the findById method to return null
      jest.spyOn(profileRepository, 'findById').mockResolvedValue(null);
      jest.spyOn(profileRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Act & Assert
      await expect(profileRepository.updateBalance(nonExistentProfileId, depositAmount))
        .rejects
        .toThrow('Profile not found');
    });

    it('should throw error if profile is not a client', async () => {
      // Arrange
      const contractor = testData.contractors[0];
      const depositAmount = 100;
      
      // Mock the findById method to return a contractor profile
      const mockProfile = {
        ...contractor.toJSON(),
        type: 'contractor'
      };
      
      jest.spyOn(profileRepository, 'findById').mockResolvedValue(mockProfile);
      jest.spyOn(profileRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Act & Assert
      await expect(profileRepository.updateBalance(contractor.id, depositAmount))
        .rejects
        .toThrow('Only clients can deposit money');
    });
  });
}); 