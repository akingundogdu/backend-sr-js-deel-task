const request = require('supertest');
const app = require('../../../src/app');
const { sequelize, clearDatabase, closeDatabase } = require('../../db-handler');
const { Profile, Contract, Job } = require('../../../src/models');
const { ProfileFactory, ContractFactory, JobFactory } = require('../../factories');

describe('Balance API Integration Tests', () => {
  beforeAll(async () => {
    // Initialize database schema
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await closeDatabase();
  });

  beforeEach(async () => {
    // Clear all tables between tests
    await Promise.all([
      Profile.destroy({ where: {}, force: true }),
      Contract.destroy({ where: {}, force: true }),
      Job.destroy({ where: {}, force: true })
    ]);
  });

  describe('POST /balances/deposit/:userId', () => {
    it('should allow a client to deposit money', async () => {
      // Arrange
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract with unpaid jobs
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create unpaid job
      await Job.create(JobFactory.unpaid({
        price: 200,
        ContractId: contract.id
      }));

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: 50 })
        .expect(200);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('balance');
      expect(response.body.data.balance).toBe(150);

      // Verify DB was updated
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBe(150);
    });

    it('should successfully deposit money with higher initial balance', async () => {
      // Arrange - Create a client
      const client = await Profile.create(ProfileFactory.client({
        firstName: 'Test',
        lastName: 'Client',
        balance: 1000
      }));
      
      // Create a contractor and contract to have unpaid jobs (needed for deposit)
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create an unpaid job to meet the 25% deposit requirement
      await Job.create(JobFactory.unpaid({
        price: 1000,
        ContractId: contract.id
      }));
      
      const initialBalance = client.balance;
      const amountToDeposit = 100; // Less than 25% of unpaid jobs (250)

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: amountToDeposit })
        .expect(200);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('balance');
      expect(response.body.data.balance).toBe(initialBalance + amountToDeposit);

      // Check that the balance was updated
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBe(initialBalance + amountToDeposit);
    });

    it('should not allow deposit if it exceeds 25% of total unpaid jobs', async () => {
      // Arrange
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract with unpaid jobs
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create unpaid job
      await Job.create(JobFactory.unpaid({
        price: 100,
        ContractId: contract.id
      }));

      // Act - Try to deposit more than 25% of total unpaid jobs
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: 30 }) // 30 > 25% of 100
        .expect(400);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Cannot deposit more than 25%');

      // Verify DB was not updated
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBe(100);
    });

    it('should not allow deposits that exceed 25% of total jobs to pay (multiple jobs)', async () => {
      // Arrange - Create a client and contractor
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract between them
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create unpaid jobs
      await Job.create(JobFactory.unpaid({
        price: 100,
        ContractId: contract.id
      }));
      
      await Job.create(JobFactory.unpaid({
        price: 200,
        ContractId: contract.id
      }));
      
      // Calculate excessive amount (more than 25% of 300)
      const excessiveAmount = 300 * 0.3; // 30% which is > 25%

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: excessiveAmount })
        .expect(400);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Cannot deposit more than 25%');
    });

    it('should accept deposits up to 25% of total jobs to pay', async () => {
      // Arrange - Create a client and contractor
      const client = await Profile.create(ProfileFactory.client({
        balance: 1000
      }));
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract between them
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create unpaid jobs for a total of 500
      await Job.create(JobFactory.unpaid({
        price: 500,
        ContractId: contract.id
      }));
      
      const initialBalance = client.balance;
      const okToDeposit = 500 * 0.24; // 24% which is < 25%

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: okToDeposit })
        .expect(200);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('balance');

      // Check that the balance was updated
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBeCloseTo(initialBalance + okToDeposit, 2);
    });

    it('should not allow contractors to deposit money', async () => {
      // Arrange
      const contractor = await Profile.create(ProfileFactory.contractor({ balance: 100 }));

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${contractor.id}`)
        .set('profile_id', contractor.id.toString())
        .send({ amount: 50 })
        .expect(400); // API returns 400 when user is not a client

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('User is not a client');
    });

    it('should not allow deposit to different user account', async () => {
      // Arrange
      const client1 = await Profile.create(ProfileFactory.client({ balance: 100 }));
      const client2 = await Profile.create(ProfileFactory.client({ balance: 200 }));

      // Act - Client1 trying to deposit to Client2's account
      const response = await request(app)
        .post(`/balances/deposit/${client2.id}`)
        .set('profile_id', client1.id.toString())
        .send({ amount: 50 })
        .expect(403);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('You can only deposit to your own account');

      // Verify DB was not updated
      const updatedClient2 = await Profile.findByPk(client2.id);
      expect(updatedClient2.balance).toBe(200);
    });

    it('should return 400 if amount is missing', async () => {
      // Arrange - Create client
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({})
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      if (response.body.error) {
        expect(response.body.error).toContain('Invalid');
      } else if (response.body.success === false) {
        expect(response.body.message).toContain('Invalid input');
      }
    });

    it('should return 400 if amount is negative', async () => {
      // Arrange
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: -50 })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      // Support both response formats
      if (response.body.error) {
        expect(response.body.error).toContain('Amount must be');
      } else if (response.body.success === false) {
        expect(response.body.message).toContain('Amount must be');
      }
    });

    it('should return 400 if amount is not a positive number', async () => {
      // Arrange - Create a client
      const client = await Profile.create(ProfileFactory.client());
      const negativeAmount = -100;

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: negativeAmount })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      // Support both response formats
      if (response.body.error) {
        expect(response.body.error).toContain('Amount must be');
      } else if (response.body.success === false) {
        expect(response.body.message).toContain('Amount must be');
      }
    });

    it('should return 404 if user does not exist', async () => {
      // Arrange
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      const nonExistentUserId = 9999;

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${nonExistentUserId}`)
        .set('profile_id', client.id.toString())
        .send({ amount: 50 })
        .expect(404);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('not found');
    });

    it('should return 401 if profile_id header is missing', async () => {
      // Arrange
      const client = await Profile.create(ProfileFactory.client());
      const amountToDeposit = 100;

      // Act - Omit the profile_id header
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .send({ amount: amountToDeposit })
        .expect(401);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Authentication required');
    });

    it('should return 403 if authenticated user tries to deposit to another user account', async () => {
      // Arrange - Create two clients
      const client1 = await Profile.create(ProfileFactory.client({
        firstName: 'First',
        lastName: 'Client',
        balance: 1000
      }));
      
      const client2 = await Profile.create(ProfileFactory.client({
        firstName: 'Second',
        lastName: 'Client',
        balance: 500
      }));
      
      // Create contractor and contract for client2 to have unpaid jobs
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client2.id,
        ContractorId: contractor.id
      }));
      
      // Create an unpaid job
      await Job.create(JobFactory.unpaid({
        price: 1000,
        ContractId: contract.id
      }));
      
      const amountToDeposit = 100;

      // Act - Client1 tries to deposit to Client2's account
      const response = await request(app)
        .post(`/balances/deposit/${client2.id}`)
        .set('profile_id', client1.id.toString())
        .send({ amount: amountToDeposit })
        .expect(403);

      // Assert - Using ResponseContract structure
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('You can only deposit to your own account');
      
      // Verify balance didn't change
      const updatedClient2 = await Profile.findByPk(client2.id);
      expect(updatedClient2.balance).toBe(500);
    });

    it('should allow depositing money when the amount is less than 25% of unpaid jobs', async () => {
      // Arrange - Create client, contractor and contracts with jobs
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create unpaid jobs totaling 200
      await Job.create(JobFactory.unpaid({ ContractId: contract.id, price: 100 }));
      await Job.create(JobFactory.unpaid({ ContractId: contract.id, price: 100 }));
      
      const depositAmount = 49; // 24.5% of unpaid jobs (200)

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: depositAmount })
        .expect(200);

      // Assert - Verify the response
      expect(response.body).toBeDefined();
      const responseData = response.body.data || response.body;
      expect(responseData.id || responseData.balance).toBeDefined();
      // Balance should be increased
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBe(149); // 100 + 49
    });

    it('should return 400 if client tries to deposit more than 25% of unpaid jobs', async () => {
      // Arrange - Create client, contractor and contracts with jobs
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create unpaid jobs totaling 200
      await Job.create(JobFactory.unpaid({ ContractId: contract.id, price: 100 }));
      await Job.create(JobFactory.unpaid({ ContractId: contract.id, price: 100 }));
      
      const depositAmount = 51; // 25.5% of unpaid jobs (200)

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: depositAmount })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success === false || response.body.error).toBeTruthy();
      
      // Verify balance remains unchanged
      const clientAfter = await Profile.findByPk(client.id);
      expect(clientAfter.balance).toBe(100);
    });

    it('should return 400 if deposit amount is negative', async () => {
      // Arrange
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      
      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: -50 })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.error || response.body.success === false).toBeTruthy();
      
      // Verify balance remains unchanged
      const clientAfter = await Profile.findByPk(client.id);
      expect(clientAfter.balance).toBe(100);
    });

    it('should return 400 if deposit amount is zero', async () => {
      // Arrange
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      
      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: 0 })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.error || response.body.success === false).toBeTruthy();
      
      // Verify balance remains unchanged
      const clientAfter = await Profile.findByPk(client.id);
      expect(clientAfter.balance).toBe(100);
    });

    it('should return 400 if client has no unpaid jobs', async () => {
      // Arrange - Create client with no unpaid jobs
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      
      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: 50 })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.error || response.body.success === false).toBeTruthy();
      
      // Verify balance remains unchanged
      const clientAfter = await Profile.findByPk(client.id);
      expect(clientAfter.balance).toBe(100);
    });

    it('should return 400 if non-client tries to deposit', async () => {
      // Arrange - Create contractor instead of client
      const contractor = await Profile.create(ProfileFactory.contractor({ balance: 100 }));
      
      // Act
      const response = await request(app)
        .post(`/balances/deposit/${contractor.id}`)
        .set('profile_id', contractor.id.toString())
        .send({ amount: 50 })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.error || response.body.success === false).toBeTruthy();
      
      // Verify balance remains unchanged
      const contractorAfter = await Profile.findByPk(contractor.id);
      expect(contractorAfter.balance).toBe(100);
    });

    it('should return 401 if profile_id header is missing', async () => {
      // Arrange - Create a client
      const client = await Profile.create(ProfileFactory.client({ balance: 100 }));
      
      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .send({ amount: 50 })
        .expect(401);

      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success === false || response.body.error).toBeTruthy();
    });

    it('should deposit money for client', async () => {
      // Arrange - Create client and contractor
      const client = await Profile.create({
        ...ProfileFactory.client(),
        balance: 0, // Start with zero balance
      });

      const contractor = await Profile.create(ProfileFactory.contractor());

      // Create contract and job
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));

      const job = await Job.create(JobFactory.unpaid({
        price: 50,
        ContractId: contract.id,
      }));

      // Act
      const depositAmount = 10; // Under 25% of unpaid jobs
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: depositAmount })
        .expect(200);

      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(true);

      // Check that the client's balance was updated
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBe(depositAmount);
    });

    it('should limit deposit to no more than 25% of total jobs to pay', async () => {
      // Arrange - Create client and contractor
      const client = await Profile.create({
        ...ProfileFactory.client(),
        balance: 0, // Start with zero balance
      });

      const contractor = await Profile.create(ProfileFactory.contractor());

      // Create contract and job
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));

      const job = await Job.create(JobFactory.unpaid({
        price: 100,
        ContractId: contract.id,
      }));

      // Act - Try to deposit more than 25% of jobs to pay
      const depositAmount = 30; // More than 25% of 100
      const response = await request(app)
        .post(`/balances/deposit/${client.id}`)
        .set('profile_id', client.id.toString())
        .send({ amount: depositAmount })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      if (response.body.success === false) {
        expect(response.body.message).toContain('Cannot deposit more than 25%');
      } else {
        expect(response.body.error).toBeTruthy();
      }

      // Check that the client's balance was not updated
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBe(0);
    });

    it('should not allow deposit if not a client', async () => {
      // Arrange - Create contractor
      const contractor = await Profile.create(ProfileFactory.contractor());

      // Act
      const depositAmount = 100;
      const response = await request(app)
        .post(`/balances/deposit/${contractor.id}`)
        .set('profile_id', contractor.id.toString())
        .send({ amount: depositAmount })
        .expect(400);

      // Assert
      expect(response.body).toBeDefined();
      if (response.body.success === false) {
        expect(response.body.message).toContain('client');
      } else {
        expect(response.body.error).toBeTruthy();
      }
    });

    it('should not allow deposit for another client', async () => {
      // Arrange - Create two clients
      const client1 = await Profile.create(ProfileFactory.client());
      const client2 = await Profile.create(ProfileFactory.client());

      // Act
      const depositAmount = 100;
      const response = await request(app)
        .post(`/balances/deposit/${client2.id}`)
        .set('profile_id', client1.id.toString())
        .send({ amount: depositAmount })
        .expect(403);

      // Assert
      expect(response.body).toBeDefined();
      if (response.body.success === false) {
        expect(response.body.message).toContain('own account');
      } else {
        expect(response.body.error).toBeTruthy();
      }
    });
  });
}); 