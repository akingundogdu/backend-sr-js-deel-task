const request = require('supertest');
const app = require('../../../src/app');
const { sequelize } = require('../../db-handler');
const { Profile, Contract, Job } = require('../../../src/models');
const { ProfileFactory, ContractFactory, JobFactory } = require('../../factories');

describe('Contract API Integration Tests', () => {
  beforeAll(async () => {
    // Initialize database schema only (without test data)
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    // Clear all tables between tests
    await Promise.all([
      Profile.destroy({ where: {}, force: true }),
      Contract.destroy({ where: {}, force: true }),
      Job.destroy({ where: {}, force: true })
    ]);
  });

  describe('GET /contracts/:id', () => {
    it('should return the contract if it belongs to the authenticated client', async () => {
      // Arrange - Create a client, contractor and a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      expect(response.body).toBeDefined();
      
      // Handle both wrapped and unwrapped response formats
      const contractData = response.body.data || response.body;
      expect(contractData.id).toBe(contract.id);
      expect(contractData.ClientId).toBe(client.id);
      expect(contractData.ContractorId).toBe(contractor.id);
    });

    it('should return the contract if it belongs to the authenticated contractor', async () => {
      // Arrange - Create a client, contractor and a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .set('profile_id', contractor.id.toString())
        .expect(200);

      // Assert
      expect(response.body).toBeDefined();
      
      // Handle both wrapped and unwrapped response formats
      const contractData = response.body.data || response.body;
      expect(contractData.id).toBe(contract.id);
      expect(contractData.ClientId).toBe(client.id);
      expect(contractData.ContractorId).toBe(contractor.id);
    });

    it('should return 404 if the contract does not exist', async () => {
      // Arrange - Create a profile but no contract
      const profile = await Profile.create(ProfileFactory.client());
      const nonExistentContractId = 999999;

      // Act
      const response = await request(app)
        .get(`/contracts/${nonExistentContractId}`)
        .set('profile_id', profile.id.toString())
        .expect(404);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 if the contract does not belong to the user', async () => {
      // Arrange - Create two clients and a contractor
      const client1 = await Profile.create(ProfileFactory.client());
      const client2 = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create a contract between client1 and contractor
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client1.id,
        ContractorId: contractor.id
      }));

      // Act - Try to access with client2
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .set('profile_id', client2.id.toString())
        .expect(403);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 with error message if profile_id header is missing', async () => {
      // Arrange - Create a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act - Don't set profile_id header
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .expect(401);

      // Assert
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication required');
    });

    it('should return 401 with error message if profile_id does not match any user', async () => {
      // Arrange - Create a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      const nonExistentProfileId = 999999;

      // Act - Use a profile_id that doesn't exist
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .set('profile_id', nonExistentProfileId.toString())
        .expect(401);

      // Assert
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication failed');
    });
  });

  describe('GET /contracts', () => {
    it('should return all non-terminated contracts for the authenticated client', async () => {
      // Arrange - Create a client, contractor and multiple contracts
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create active contract
      const activeContract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create new contract
      const newContract = await Contract.create(ContractFactory.new({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create terminated contract (should not be returned)
      const terminatedContract = await Contract.create(ContractFactory.terminated({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      const contracts = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(contracts)).toBe(true);
      expect(contracts.length).toBe(2); // Only active and new
      
      // Check that the returned contracts are the non-terminated ones
      const contractIds = contracts.map(contract => contract.id);
      expect(contractIds).toContain(activeContract.id);
      expect(contractIds).toContain(newContract.id);
      expect(contractIds).not.toContain(terminatedContract.id);
    });

    it('should return all non-terminated contracts for the authenticated contractor', async () => {
      // Arrange - Create a client, contractor and multiple contracts
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create active contract
      const activeContract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create new contract
      const newContract = await Contract.create(ContractFactory.new({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create terminated contract (should not be returned)
      const terminatedContract = await Contract.create(ContractFactory.terminated({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', contractor.id.toString())
        .expect(200);

      // Assert
      const contracts = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(contracts)).toBe(true);
      expect(contracts.length).toBe(2); // Only active and new
      
      // Check that the returned contracts are the non-terminated ones
      const contractIds = contracts.map(contract => contract.id);
      expect(contractIds).toContain(activeContract.id);
      expect(contractIds).toContain(newContract.id);
      expect(contractIds).not.toContain(terminatedContract.id);
    });

    it('should return an empty array if user has no contracts', async () => {
      // Arrange - Create a profile without any contracts
      const profile = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', profile.id.toString())
        .expect(200);

      // Assert
      const contracts = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(contracts)).toBe(true);
      expect(contracts.length).toBe(0);
    });

    it('should only return non-terminated contracts (includes both new and in_progress)', async () => {
      // Arrange - Create a client, contractor and different contract types
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contracts with different statuses
      const activeContract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
        terms: 'Active contract for status test'
      }));
      
      const newContract = await Contract.create(ContractFactory.new({
        ClientId: client.id,
        ContractorId: contractor.id,
        terms: 'New contract for status test'
      }));
      
      await Contract.create(ContractFactory.terminated({
        ClientId: client.id,
        ContractorId: contractor.id,
        terms: 'Terminated contract for status test'
      }));

      // Act
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      const contracts = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(contracts)).toBe(true);
      expect(contracts.length).toBe(2);
      
      // Verify both active and new contracts are included
      const contractsStatuses = contracts.map(contract => contract.status);
      expect(contractsStatuses).toContain('in_progress');
      expect(contractsStatuses).toContain('new');
      expect(contractsStatuses).not.toContain('terminated');
    });

    it('should return 401 with error message if profile_id header is missing', async () => {
      // Act - Don't set profile_id header
      const response = await request(app)
        .get('/contracts')
        .expect(401);

      // Assert
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication required');
    });

    it('should return 401 with error message if profile_id does not match any user', async () => {
      // Arrange
      const nonExistentProfileId = 999999;

      // Act - Use a profile_id that doesn't exist
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', nonExistentProfileId.toString())
        .expect(401);

      // Assert
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication failed');
    });

    it('should return contract by id for client', async () => {
      // Arrange - Create a client, contractor and a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .set('profile_id', client.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const contractData = response.body.data || response.body;
      expect(contractData.id).toBe(contract.id);
      expect(contractData.ClientId).toBe(client.id);
      expect(contractData.ContractorId).toBe(contractor.id);
    });

    it('should return contract by id for contractor', async () => {
      // Arrange - Create a client, contractor and a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .set('profile_id', contractor.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const contractData = response.body.data || response.body;
      expect(contractData.id).toBe(contract.id);
      expect(contractData.ClientId).toBe(client.id);
      expect(contractData.ContractorId).toBe(contractor.id);
    });

    it('should return 404 if contract does not exist', async () => {
      // Arrange - Create a profile but no contract
      const profile = await Profile.create(ProfileFactory.client());
      const nonExistentContractId = 999999;

      // Act
      const response = await request(app)
        .get(`/contracts/${nonExistentContractId}`)
        .set('profile_id', profile.id.toString())
        .expect(404);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toEqual(expect.stringContaining('not found'));
    });

    it('should return 403 if contract does not belong to the profile', async () => {
      // Arrange - Create another client
      const otherClient = await Profile.create(ProfileFactory.client());
      
      // Arrange - Create a client, contractor and a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .set('profile_id', otherClient.id.toString())
        .expect(403);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('does not belong to this user');
    });

    it('should return 401 if profile_id header is missing', async () => {
      // Arrange - Create a client, contractor and a contract
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get(`/contracts/${contract.id}`)
        .expect(401);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body).toHaveProperty('message');
    });

    it('should return all active contracts for client', async () => {
      // Arrange - Create a client, contractor and multiple contracts
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create active contracts
      const clientActiveContract1 = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      const clientActiveContract2 = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create terminated contract (should not be returned)
      const clientTerminatedContract = await Contract.create(ContractFactory.terminated({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', client.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const contracts = response.body.data || response.body;
      expect(Array.isArray(contracts)).toBe(true);
      expect(contracts).toHaveLength(2);
      
      const contractIds = contracts.map(c => c.id);
      expect(contractIds).toContain(clientActiveContract1.id);
      expect(contractIds).toContain(clientActiveContract2.id);
      expect(contractIds).not.toContain(clientTerminatedContract.id);
    });

    it('should return all active contracts for contractor', async () => {
      // Arrange - Create a client, contractor and multiple contracts
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create active contracts
      const contractorActiveContract1 = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      const contractorActiveContract2 = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create terminated contract (should not be returned)
      const contractorTerminatedContract = await Contract.create(ContractFactory.terminated({
        ClientId: client.id,
        ContractorId: contractor.id
      }));

      // Act
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', contractor.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const contracts = response.body.data || response.body;
      expect(Array.isArray(contracts)).toBe(true);
      expect(contracts).toHaveLength(2);
      
      const contractIds = contracts.map(c => c.id);
      expect(contractIds).toContain(contractorActiveContract1.id);
      expect(contractIds).toContain(contractorActiveContract2.id);
      expect(contractIds).not.toContain(contractorTerminatedContract.id);
    });

    it('should return an empty array when user has no active contracts', async () => {
      // Arrange - Create a new profile with no contracts
      const newProfile = await Profile.create(ProfileFactory.client());
      
      // Act
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', newProfile.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const contracts = response.body.data || response.body;
      expect(Array.isArray(contracts)).toBe(true);
      expect(contracts).toHaveLength(0);
    });

    it('should return 401 when profile_id header is missing', async () => {
      // Act
      const response = await request(app)
        .get('/contracts')
        .expect(401);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body).toHaveProperty('message');
    });
  });
}); 