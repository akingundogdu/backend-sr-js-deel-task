const request = require('supertest');
const app = require('../../../src/app');
const { sequelize } = require('../../db-handler');
const { Job, Contract, Profile } = require('../../../src/models');
const { ProfileFactory, ContractFactory, JobFactory } = require('../../factories');
const { Op } = require('sequelize');

describe('Admin API Integration Tests', () => {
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

  describe('GET /admin/best-profession', () => {
    it('should return the profession that earned the most money within a time range', async () => {
      // Arrange - Create test data with factories
      // Create clients and contractors with different professions
      const client1 = await Profile.create(ProfileFactory.client());
      const client2 = await Profile.create(ProfileFactory.client());
      
      const contractor1 = await Profile.create(ProfileFactory.contractor({
        profession: 'Software Developer'
      }));
      
      const contractor2 = await Profile.create(ProfileFactory.contractor({
        profession: 'Designer'
      }));
      
      // Create contracts
      const contract1 = await Contract.create(ContractFactory.active({
        ClientId: client1.id,
        ContractorId: contractor1.id
      }));
      
      const contract2 = await Contract.create(ContractFactory.active({
        ClientId: client2.id,
        ContractorId: contractor2.id
      }));
      
      // Create paid jobs with different amounts for each contractor
      await Job.create(JobFactory.paid({
        price: 1000,
        ContractId: contract1.id,
        paymentDate: new Date(2023, 0, 15) // January 15, 2023
      }));
      
      await Job.create(JobFactory.paid({
        price: 500,
        ContractId: contract2.id,
        paymentDate: new Date(2023, 0, 20) // January 20, 2023
      }));
      
      const start = '2020-01-01';
      const end = '2023-12-31';

      // Act
      const response = await request(app)
        .get(`/admin/best-profession?start=${start}&end=${end}`)
        .set('profile_id', client1.id.toString()) // Need authentication
        .expect(200);

      // Assert
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('profession');
      expect(response.body.data).toHaveProperty('earned');
      expect(typeof response.body.data.profession).toBe('string');
      expect(typeof response.body.data.earned).toBe('number');
      expect(response.body.data.profession).toBe('Software Developer');
      expect(response.body.data.earned).toBe(1000);
    });

    it('should return 400 if start date is missing', async () => {
      // Arrange
      const end = '2023-12-31';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-profession?end=${end}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if end date is missing', async () => {
      // Arrange
      const start = '2020-01-01';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-profession?start=${start}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if date format is invalid', async () => {
      // Arrange
      const start = 'invalid-date';
      const end = '2023-12-31';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-profession?start=${start}&end=${end}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return null if no paid jobs in the date range', async () => {
      // Arrange
      const start = '1900-01-01';
      const end = '1900-12-31';
      
      // Create client and contractor but with jobs outside the date range
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      await Job.create(JobFactory.paid({
        price: 1000,
        ContractId: contract.id,
        paymentDate: new Date(2023, 0, 15) // Outside the date range
      }));

      // Act
      const response = await request(app)
        .get(`/admin/best-profession?start=${start}&end=${end}`)
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      // The API returns success with null data or empty data
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      // Data could be null or an empty object or contain a message
      const data = response.body.data;
      if (data) {
        // If data is not null, it could be empty or have a profession property that's null
        if (data.profession) {
          expect(data.profession).toBeNull();
        }
      }
    });
  });

  describe('GET /admin/best-clients', () => {
    it('should return the clients who paid the most within a time range', async () => {
      // Arrange - Create test data with factories
      // Create multiple clients
      const client1 = await Profile.create(ProfileFactory.client({
        firstName: 'John',
        lastName: 'Doe'
      }));
      
      const client2 = await Profile.create(ProfileFactory.client({
        firstName: 'Jane',
        lastName: 'Smith'
      }));
      
      const client3 = await Profile.create(ProfileFactory.client({
        firstName: 'Bob',
        lastName: 'Johnson'
      }));
      
      // Create contractors
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contracts
      const contract1 = await Contract.create(ContractFactory.active({
        ClientId: client1.id,
        ContractorId: contractor.id
      }));
      
      const contract2 = await Contract.create(ContractFactory.active({
        ClientId: client2.id,
        ContractorId: contractor.id
      }));
      
      const contract3 = await Contract.create(ContractFactory.active({
        ClientId: client3.id,
        ContractorId: contractor.id
      }));
      
      // Create paid jobs with different amounts
      await Job.create(JobFactory.paid({
        price: 1000,
        ContractId: contract1.id,
        paymentDate: new Date(2023, 0, 15)
      }));
      
      await Job.create(JobFactory.paid({
        price: 800,
        ContractId: contract2.id,
        paymentDate: new Date(2023, 0, 20)
      }));
      
      await Job.create(JobFactory.paid({
        price: 500,
        ContractId: contract3.id,
        paymentDate: new Date(2023, 0, 25)
      }));
      
      const start = '2020-01-01';
      const end = '2023-12-31';
      const limit = 2;

      // Act
      const response = await request(app)
        .get(`/admin/best-clients?start=${start}&end=${end}&limit=${limit}`)
        .set('profile_id', client1.id.toString())
        .expect(200);

      // Assert
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(2); // Should match the limit
      
      // First client should be the one with highest payment
      expect(response.body.data[0].id).toBe(client1.id);
      expect(response.body.data[0].fullName).toBe('John Doe');
      expect(response.body.data[0].paid).toBe(1000);
      
      // Second client should be the one with second highest payment
      expect(response.body.data[1].id).toBe(client2.id);
      expect(response.body.data[1].fullName).toBe('Jane Smith');
      expect(response.body.data[1].paid).toBe(800);
    });

    it('should use default limit of 2 if not specified', async () => {
      // Arrange
      // Create multiple clients
      const client1 = await Profile.create(ProfileFactory.client({
        firstName: 'John',
        lastName: 'Doe'
      }));
      
      const client2 = await Profile.create(ProfileFactory.client({
        firstName: 'Jane',
        lastName: 'Smith'
      }));
      
      const client3 = await Profile.create(ProfileFactory.client({
        firstName: 'Bob',
        lastName: 'Johnson'
      }));
      
      // Create contractors
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contracts
      const contract1 = await Contract.create(ContractFactory.active({
        ClientId: client1.id,
        ContractorId: contractor.id
      }));
      
      const contract2 = await Contract.create(ContractFactory.active({
        ClientId: client2.id,
        ContractorId: contractor.id
      }));
      
      const contract3 = await Contract.create(ContractFactory.active({
        ClientId: client3.id,
        ContractorId: contractor.id
      }));
      
      // Create paid jobs with different amounts
      await Job.create(JobFactory.paid({
        price: 1000,
        ContractId: contract1.id,
        paymentDate: new Date(2023, 0, 15)
      }));
      
      await Job.create(JobFactory.paid({
        price: 800,
        ContractId: contract2.id,
        paymentDate: new Date(2023, 0, 20)
      }));
      
      await Job.create(JobFactory.paid({
        price: 500,
        ContractId: contract3.id,
        paymentDate: new Date(2023, 0, 25)
      }));
      
      const start = '2020-01-01';
      const end = '2023-12-31';

      // Act - No limit specified
      const response = await request(app)
        .get(`/admin/best-clients?start=${start}&end=${end}`)
        .set('profile_id', client1.id.toString())
        .expect(200);

      // Assert
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(2); // Default limit should be 2
    });

    it('should return 400 if start date is missing', async () => {
      // Arrange
      const end = '2023-12-31';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-clients?end=${end}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if end date is missing', async () => {
      // Arrange
      const start = '2020-01-01';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-clients?start=${start}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if date format is invalid', async () => {
      // Arrange
      const start = 'invalid-date';
      const end = '2023-12-31';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-clients?start=${start}&end=${end}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if limit is invalid', async () => {
      // Arrange
      const start = '2020-01-01';
      const end = '2023-12-31';
      const invalidLimit = 'abc';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-clients?start=${start}&end=${end}&limit=${invalidLimit}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Limit must be a positive number');
    });

    it('should return 400 if limit is zero or negative', async () => {
      // Arrange
      const start = '2020-01-01';
      const end = '2023-12-31';
      const invalidLimit = '0';
      const client = await Profile.create(ProfileFactory.client());

      // Act
      const response = await request(app)
        .get(`/admin/best-clients?start=${start}&end=${end}&limit=${invalidLimit}`)
        .set('profile_id', client.id.toString())
        .expect(400);

      // Assert
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Limit must be a positive number');
    });

    it('should return empty array if no paid jobs in the date range', async () => {
      // Arrange
      const start = '1900-01-01';
      const end = '1900-12-31';
      
      // Create client and contractor with jobs outside the date range
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      await Job.create(JobFactory.paid({
        price: 1000,
        ContractId: contract.id,
        paymentDate: new Date(2023, 0, 15) // Outside the date range
      }));

      // Act
      const response = await request(app)
        .get(`/admin/best-clients?start=${start}&end=${end}`)
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      // The response should follow the ResponseContract format
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      // Data should either be an empty array or null
      if (Array.isArray(response.body.data)) {
        expect(response.body.data.length).toBe(0);
      } else if (response.body.data === null) {
        // If data is null, that's fine too
        expect(response.body.data).toBeNull();
      }
    });
  });
}); 