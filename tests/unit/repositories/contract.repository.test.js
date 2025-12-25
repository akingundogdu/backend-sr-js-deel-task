const { sequelize } = require('../../db-handler');
const ContractRepository = require('../../../src/modules/contract/repositories/contract.repository');
const { Profile, Contract, Job } = require('../../../src/models');

describe('ContractRepository', () => {
  let contractRepository;
  let testData = {};

  beforeAll(async () => {
    // Initialize the test database
    await sequelize.sync({ force: true });
    contractRepository = new ContractRepository(Contract, Profile, sequelize);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    // Clean database
    await Profile.destroy({ where: {}, force: true });
    await Contract.destroy({ where: {}, force: true });
    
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
      balance: 500,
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
    
    testData.contracts[1] = await Contract.create({
      terms: 'Another test contract',
      status: 'new', // Non-terminated contract
      ClientId: testData.clients[0].id,
      ContractorId: testData.contractors[0].id
    });
    
    testData.contracts[2] = await Contract.create({
      terms: 'Terminated contract',
      status: 'terminated', // Terminated contract
      ClientId: testData.clients[0].id,
      ContractorId: testData.contractors[0].id
    });
  });

  describe('findByIdAndProfile', () => {
    it('should return contract by ID if owned by client', async () => {
      // Arrange
      const client = testData.clients[0];
      const contract = testData.contracts[0]; // Belongs to client 1

      // Act
      const result = await contractRepository.findByIdAndProfile(contract.id, client.id);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(contract.id);
      expect(result.ClientId).toBe(client.id);
    });

    it('should return contract by ID if owned by contractor', async () => {
      // Arrange
      const contractor = testData.contractors[0];
      const contract = testData.contracts[0]; // Belongs to contractor 1

      // Act
      const result = await contractRepository.findByIdAndProfile(contract.id, contractor.id);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(contract.id);
      expect(result.ContractorId).toBe(contractor.id);
    });

    it('should return null if contract does not exist', async () => {
      // Arrange
      const client = testData.clients[0];
      const nonExistentContractId = 9999;

      // Act
      const result = await contractRepository.findByIdAndProfile(nonExistentContractId, client.id);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null if contract does not belong to profile', async () => {
      // Arrange
      const client = testData.clients[1]; // Client 2
      const contract = testData.contracts[0]; // Belongs to client 1

      // Act
      const result = await contractRepository.findByIdAndProfile(contract.id, client.id);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('findActiveContractsByProfile', () => {
    it('should return all non-terminated contracts for a client', async () => {
      // Arrange
      const client = testData.clients[0]; // Client 1 has active and new contracts
      
      // Act
      const results = await contractRepository.findActiveContractsByProfile(client.id);

      // Assert
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(2); // Should return active and new contracts
      
      results.forEach(contract => {
        expect(contract.ClientId).toBe(client.id);
        expect(contract.status).not.toBe('terminated');
      });
    });

    it('should return all non-terminated contracts for a contractor', async () => {
      // Arrange
      const contractor = testData.contractors[0]; // Contractor 1 has active and new contracts
      
      // Act
      const results = await contractRepository.findActiveContractsByProfile(contractor.id);

      // Assert
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(2); // Should return active and new contracts
      
      results.forEach(contract => {
        expect(contract.ContractorId).toBe(contractor.id);
        expect(contract.status).not.toBe('terminated');
      });
    });

    it('should return an empty array if no active contracts exist', async () => {
      // Arrange
      // Create a new profile without any contracts
      const newProfile = await Profile.create({
        firstName: 'Test',
        lastName: 'NoContracts',
        profession: 'None',
        balance: 0,
        type: 'client'
      });

      // Act
      const results = await contractRepository.findActiveContractsByProfile(newProfile.id);

      // Assert
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    });

    it('should not return terminated contracts', async () => {
      // Arrange
      const client = testData.clients[0]; // Client 1 has terminated contract
      
      // Act
      const results = await contractRepository.findActiveContractsByProfile(client.id);

      // Assert
      expect(Array.isArray(results)).toBe(true);
      
      // Check that none of the returned contracts are terminated
      results.forEach(contract => {
        expect(contract.status).not.toBe('terminated');
      });
      
      // Count the total contracts this client has
      const allContracts = await Contract.findAll({
        where: { ClientId: client.id }
      });
      
      // Verify we have fewer contracts in the result than total
      expect(results.length).toBeLessThan(allContracts.length);
    });
  });
}); 