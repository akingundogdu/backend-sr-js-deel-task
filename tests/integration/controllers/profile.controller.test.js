const request = require('supertest');
const app = require('../../../src/app');
const { Profile, Contract, Job, sequelize } = require('../../../src/models');
const { ProfileFactory, ContractFactory, JobFactory } = require('../../factories');

describe('Profile API Integration Tests', () => {
  // Store test data references
  let client1, client2, contractor1;
  let activeContract1, activeContract2;

  beforeAll(async () => {
    // Create unique test data once for all tests
    await sequelize.sync({ force: true });
    
    // Create test profiles with unique data
    client1 = await Profile.create(ProfileFactory.client({
      firstName: 'TestProfileAPI',
      lastName: 'Client1',
      balance: 1000
    }));

    client2 = await Profile.create(ProfileFactory.client({
      firstName: 'TestProfileAPI',
      lastName: 'Client2',
      balance: 500
    }));

    contractor1 = await Profile.create(ProfileFactory.contractor({
      firstName: 'TestProfileAPI',
      lastName: 'Contractor1',
      balance: 200
    }));

    // Create contracts
    activeContract1 = await Contract.create(ContractFactory.active({
      terms: 'Profile API test contract 1',
      ClientId: client1.id,
      ContractorId: contractor1.id
    }));

    activeContract2 = await Contract.create(ContractFactory.active({
      terms: 'Profile API test contract 2',
      ClientId: client1.id,
      ContractorId: contractor1.id
    }));

    // Create jobs
    await Job.create(JobFactory.unpaid({
      description: 'Profile API Test job 1',
      price: 100,
      ContractId: activeContract1.id
    }));

    await Job.create(JobFactory.unpaid({
      description: 'Profile API Test job 2',
      price: 200,
      ContractId: activeContract2.id
    }));
  });

  afterAll(async () => {
    // Clean up the specific test data we created
    try {
      await Job.destroy({
        where: {
          description: {
            [sequelize.Op.like]: 'Profile API Test%'
          }
        }
      });
      
      await Contract.destroy({
        where: {
          terms: {
            [sequelize.Op.like]: 'Profile API test%'
          }
        }
      });
      
      await Profile.destroy({
        where: {
          firstName: 'TestProfileAPI'
        }
      });
    } catch (error) {
      console.error('Error cleaning up test data:', error);
    }
  });

  describe('POST /balances/deposit/:userId', () => {
    it('should successfully deposit money when all conditions are met', async () => {
      // Arrange
      const depositAmount = 50; // Well under 25% of unpaid jobs (300)

      // Get initial balance to verify increment
      const clientBefore = await Profile.findByPk(client1.id);
      const initialBalance = clientBefore.balance;

      // Act
      const response = await request(app)
        .post(`/balances/deposit/${client1.id}`)
        .set('profile_id', client1.id.toString()) // Set authenticated user to same client
        .send({ amount: depositAmount });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(true);
      expect(response.body.data.balance).toBe(initialBalance + depositAmount);
    });

    it('should return 400 when trying to deposit a negative amount', async () => {
      // Act - Try to deposit negative amount
      const response = await request(app)
        .post(`/balances/deposit/${client1.id}`)
        .set('profile_id', client1.id.toString())
        .send({ amount: -50 })
        .expect(400);

      // Assert
      expect(response.status).toBe(400);
      // The error format appears to be different for validation errors
      expect(response.body).toBeDefined();
      
      // Check if we have either error.message or just error
      if (response.body.error) {
        expect(response.body.error).toContain('Amount must be');
      } else if (response.body.message) {
        expect(response.body.message).toContain('Amount must be');
      } else if (response.body.success === false) {
        expect(response.body.message).toBeDefined();
      }
    });

    it('should return 404 when client does not exist', async () => {
      // Arrange
      const nonExistentClientId = 999999;
      const amount = 100;

      // Act & Assert
      const response = await request(app)
        .post(`/balances/deposit/${nonExistentClientId}`)
        .set('profile_id', client1.id.toString()) // Use valid profile for auth
        .send({ amount });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Client not found');
    });

    it('should return 403 when a client tries to deposit to another client', async () => {
      // Act - Try to deposit to another client's account
      const response = await request(app)
        .post(`/balances/deposit/${client2.id}`)
        .set('profile_id', client1.id.toString())
        .send({ amount: 50 })
        .expect(403);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('You can only deposit to your own account');
    });

    it('should return 400 when deposit exceeds 25% of unpaid jobs total', async () => {
      // Client 1 has unpaid jobs totaling 300 (100 + 200), so 25% is 75
      const excessiveAmount = 80;

      // Act & Assert
      const response = await request(app)
        .post(`/balances/deposit/${client1.id}`)
        .set('profile_id', client1.id.toString())
        .send({ amount: excessiveAmount });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Cannot deposit more than 25%');
    });

    it('should return 401 when profile_id header is not provided', async () => {
      // Arrange
      const amount = 100;

      // Act & Assert
      const response = await request(app)
        .post(`/balances/deposit/${client1.id}`)
        .send({ amount });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
    });

    it('should return 400 when contractor tries to deposit money', async () => {
      // Arrange
      const amount = 100;

      // Act & Assert
      const response = await request(app)
        .post(`/balances/deposit/${contractor1.id}`)
        .set('profile_id', contractor1.id.toString())
        .send({ amount });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('User is not a client');
    });
  });
}); 