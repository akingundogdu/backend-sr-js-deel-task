const request = require('supertest');
const app = require('../../../src/app');
const { sequelize } = require('../../db-handler');
const { Profile, Contract, Job } = require('../../../src/models');
const { ProfileFactory, ContractFactory, JobFactory } = require('../../factories');

describe('Jobs API Integration Tests', () => {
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

  describe('GET /jobs/unpaid', () => {
    it('should return all unpaid jobs for a user in active contracts', async () => {
      // Arrange - Create client and contractor
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create active contract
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

      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      const jobs = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(jobs)).toBe(true);
      expect(jobs.length).toBe(2);
      
      jobs.forEach(job => {
        expect(job).toHaveProperty('id');
        expect(job).toHaveProperty('description');
        expect(job).toHaveProperty('price');
        expect(job.paid).toBeNull();
        expect(job.Contract).toBeDefined();
        expect(job.Contract.status).toBe('in_progress');
      });
    });

    it('should return empty array if user has no active contracts', async () => {
      // Arrange - Create client with no active contracts
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create only terminated contracts
      const terminatedContract = await Contract.create(ContractFactory.terminated({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Add unpaid jobs to terminated contract (should not be returned)
      await Job.create(JobFactory.unpaid({
        price: 100,
        ContractId: terminatedContract.id
      }));

      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      const jobs = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(jobs)).toBe(true);
      expect(jobs.length).toBe(0);
    });

    it('should not return paid jobs', async () => {
      // Arrange - Create client and contractor
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create active contract
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create one unpaid job and one paid job
      const unpaidJob = await Job.create(JobFactory.unpaid({
        price: 100,
        ContractId: contract.id,
        description: 'Unpaid job'
      }));
      
      const paidJob = await Job.create(JobFactory.paid({
        price: 200,
        ContractId: contract.id,
        description: 'Paid job',
        paid: true,
        paymentDate: new Date()
      }));

      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      const jobs = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(jobs)).toBe(true);
      expect(jobs.length).toBe(1);
      expect(jobs[0].id).toBe(unpaidJob.id);
      expect(jobs[0].description).toBe('Unpaid job');
    });

    it('should return empty array if all jobs are paid', async () => {
      // Arrange - Create client and contractor
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create active contract
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id
      }));
      
      // Create only paid jobs
      await Job.create(JobFactory.paid({
        price: 100,
        ContractId: contract.id,
        paid: true,
        paymentDate: new Date()
      }));
      
      await Job.create(JobFactory.paid({
        price: 200,
        ContractId: contract.id,
        paid: true,
        paymentDate: new Date()
      }));

      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);

      // Assert
      const jobs = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(jobs)).toBe(true);
      expect(jobs.length).toBe(0);
    });

    it('should return empty array if no unpaid jobs exist for user', async () => {
      // Create a user with no jobs
      const client = await Profile.create(ProfileFactory.client({
        firstName: 'No',
        lastName: 'Jobs',
        profession: 'Test',
        balance: 1000
      }));

      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);

      const jobs = Array.isArray(response.body) ? response.body : response.body.data;
      expect(Array.isArray(jobs)).toBe(true);
      expect(jobs).toHaveLength(0);
    });

    it('should return 401 with error message if profile_id header is missing', async () => {
      const response = await request(app)
        .get('/jobs/unpaid')
        .expect(401);

      // The API might be returning different error format, let's adjust assertion
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication required');
    });

    it('should return 401 with error message if profile_id does not match any user', async () => {
      // Arrange
      const nonExistentProfileId = 999999;

      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', nonExistentProfileId.toString())
        .expect(401);

      // Assert
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication failed');
    });

    it('should return all unpaid jobs for a client', async () => {
      // Arrange - Create a client, contractor, contract, and jobs
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create an active contract
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      // Create unpaid jobs
      await Job.create(JobFactory.unpaid({ ContractId: contract.id }));
      await Job.create(JobFactory.unpaid({ ContractId: contract.id }));
      
      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const jobs = response.body.data || response.body;
      expect(jobs).toHaveLength(2);
      jobs.forEach(job => {
        expect(job.paid).toBeNull();
        expect(job.Contract.status).toBe('in_progress');
        expect(job.Contract.ClientId).toBe(client.id);
      });
    });

    it('should return all unpaid jobs for a contractor', async () => {
      // Arrange - Create a client, contractor, contract, and jobs
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create an active contract
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      // Create unpaid jobs
      await Job.create(JobFactory.unpaid({ ContractId: contract.id }));
      await Job.create(JobFactory.unpaid({ ContractId: contract.id }));
      
      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', contractor.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const jobs = response.body.data || response.body;
      expect(jobs).toHaveLength(2);
      jobs.forEach(job => {
        expect(job.paid).toBeNull();
        expect(job.Contract.status).toBe('in_progress');
        expect(job.Contract.ContractorId).toBe(contractor.id);
      });
    });

    it('should not include jobs from terminated contracts', async () => {
      // Arrange - Create a client, contractor, contracts, and jobs
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create an active contract
      const activeContract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      // Create a terminated contract
      const terminatedContract = await Contract.create(ContractFactory.terminated({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      // Create unpaid jobs for both contracts
      await Job.create(JobFactory.unpaid({ ContractId: activeContract.id }));
      await Job.create(JobFactory.unpaid({ ContractId: terminatedContract.id }));
      
      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const jobs = response.body.data || response.body;
      expect(jobs).toHaveLength(1);
      expect(jobs[0].Contract.status).toBe('in_progress');
    });

    it('should return empty array if user has no unpaid jobs', async () => {
      // Arrange - Create a client with no contracts or jobs
      const client = await Profile.create(ProfileFactory.client());
      
      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const jobs = response.body.data || response.body;
      expect(jobs).toHaveLength(0);
    });

    it('should not include paid jobs', async () => {
      // Arrange - Create a client, contractor, contract, and jobs
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create an active contract
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      // Create one paid and one unpaid job
      await Job.create(JobFactory.paid({ ContractId: contract.id }));
      await Job.create(JobFactory.unpaid({ ContractId: contract.id }));
      
      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .set('profile_id', client.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      const jobs = response.body.data || response.body;
      expect(jobs).toHaveLength(1);
      expect(jobs[0].paid).toBeNull();
    });

    it('should return 401 if profile_id header is missing', async () => {
      // Act
      const response = await request(app)
        .get('/jobs/unpaid')
        .expect(401);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('POST /jobs/:job_id/pay', () => {
    // Define test data variables
    let client, contractor1, contractor2;
    let clientStartingBalance, contractor1StartingBalance;
    let clientUnpaidJob1, clientUnpaidJob2, clientUnpaidJob3, clientPaidJob;
    
    beforeEach(async () => {
      // Set up test data for payment tests
      // Create profiles
      client = await Profile.create(ProfileFactory.client({ balance: 1000 }));
      contractor1 = await Profile.create(ProfileFactory.contractor({ balance: 200 }));
      contractor2 = await Profile.create(ProfileFactory.contractor({ balance: 300 }));
      
      // Store initial balances
      clientStartingBalance = client.balance;
      contractor1StartingBalance = contractor1.balance;
      
      // Create contracts
      const contract1 = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor1.id
      }));
      
      const contract2 = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor2.id
      }));
      
      // Create jobs
      clientUnpaidJob1 = await Job.create(JobFactory.unpaid({
        description: 'Unpaid job 1',
        price: 100,
        ContractId: contract1.id
      }));
      
      clientUnpaidJob2 = await Job.create(JobFactory.unpaid({
        description: 'Unpaid job 2',
        price: 200,
        ContractId: contract1.id
      }));
      
      clientUnpaidJob3 = await Job.create(JobFactory.unpaid({
        description: 'Unpaid job 3',
        price: 300,
        ContractId: contract2.id
      }));
      
      clientPaidJob = await Job.create(JobFactory.paid({
        description: 'Paid job',
        price: 400,
        ContractId: contract1.id,
        paid: true,
        paymentDate: new Date()
      }));
    });

    it('should allow a client to pay for a job', async () => {
      // Act
      const response = await request(app)
        .post(`/jobs/${clientUnpaidJob1.id}/pay`)
        .set('profile_id', client.id.toString())
        .expect(200);
        
      // Assert
      expect(response.body).toBeDefined();
      const job = response.body.data || response.body;
      
      // Job should be marked as paid
      if (job.data) {
        // If nested in data property
        expect(job.data.id).toBe(clientUnpaidJob1.id);
        expect(job.data.paid).toBe(true);
        expect(job.data.paymentDate).toBeDefined();
      } else {
        // Direct response format
        expect(job.id).toBe(clientUnpaidJob1.id);
        expect(job.paid).toBe(true);
        expect(job.paymentDate).toBeDefined();
      }
      
      // Check that the client balance was decreased
      const updatedClient = await Profile.findByPk(client.id);
      expect(updatedClient.balance).toBe(clientStartingBalance - clientUnpaidJob1.price);
      
      // Check that the contractor balance was increased
      const updatedContractor = await Profile.findByPk(contractor1.id);
      expect(updatedContractor.balance).toBe(contractor1StartingBalance + clientUnpaidJob1.price);
    });

    it('should return 400 if client tries to pay for a job that is already paid', async () => {
      // Act
      const response = await request(app)
        .post(`/jobs/${clientPaidJob.id}/pay`)
        .set('profile_id', client.id.toString())
        .expect(400);
        
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('Job has already been paid');
    });

    it('should return 400 if client has insufficient funds', async () => {
      // Arrange - Create a client with not enough balance
      const poorClient = await Profile.create(ProfileFactory.client({ balance: 10 }));
      const contract = await Contract.create(ContractFactory.active({
        ClientId: poorClient.id,
        ContractorId: contractor1.id
      }));
      const expensiveJob = await Job.create(JobFactory.unpaid({
        ContractId: contract.id,
        price: 100
      }));
      
      // Act
      const response = await request(app)
        .post(`/jobs/${expensiveJob.id}/pay`)
        .set('profile_id', poorClient.id.toString())
        .expect(400);
        
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('Insufficient funds');
      
      // Verify job is still unpaid
      const jobAfter = await Job.findByPk(expensiveJob.id);
      expect(jobAfter.paid).toBeNull();
      expect(jobAfter.paymentDate).toBeNull();
    });

    it('should return 403 if a contractor tries to pay for a job', async () => {
      // Act
      const response = await request(app)
        .post(`/jobs/${clientUnpaidJob2.id}/pay`)
        .set('profile_id', contractor1.id.toString())
        .expect(403);
        
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('client');
      
      // Verify job is still unpaid
      const jobAfter = await Job.findByPk(clientUnpaidJob2.id);
      expect(jobAfter.paid).toBeNull();
      expect(jobAfter.paymentDate).toBeNull();
    });

    it('should return 404 if job does not exist', async () => {
      // Act
      const response = await request(app)
        .post('/jobs/9999/pay')
        .set('profile_id', client.id.toString())
        .expect(404);
        
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('not found');
    });

    it('should return 403 if client tries to pay for a job that is not theirs', async () => {
      // Arrange - Create another client
      const otherClient = await Profile.create(ProfileFactory.client());
      
      // Act
      const response = await request(app)
        .post(`/jobs/${clientUnpaidJob3.id}/pay`)
        .set('profile_id', otherClient.id.toString())
        .expect(403);
        
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('not belong');
    });

    it('should return 401 if profile_id header is missing', async () => {
      // Act
      const response = await request(app)
        .post(`/jobs/${clientUnpaidJob3.id}/pay`)
        .expect(401);
        
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
    });

    it('should pay for a job as a client', async () => {
      // Arrange - Create a client with balance, contractor, contract, and job
      const client = await Profile.create({
        ...ProfileFactory.client(),
        balance: 100 // Ensure client has enough balance
      });
      const contractor = await Profile.create({
        ...ProfileFactory.contractor(),
        balance: 0 // Start with zero balance
      });
      
      // Create an active contract
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      // Create an unpaid job
      const job = await Job.create(JobFactory.unpaid({
        ContractId: contract.id,
        price: 50
      }));
      
      // Act
      const response = await request(app)
        .post(`/jobs/${job.id}/pay`)
        .set('profile_id', client.id.toString())
        .expect(200);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(true);
      
      // Check that job is now paid
      const updatedJob = await Job.findByPk(job.id);
      expect(updatedJob.paid).toBe(true);
      expect(updatedJob.paymentDate).toBeTruthy();
      
      // Check that balances were updated
      const updatedClient = await Profile.findByPk(client.id);
      const updatedContractor = await Profile.findByPk(contractor.id);
      expect(updatedClient.balance).toBe(50); // 100 - 50
      expect(updatedContractor.balance).toBe(50); // 0 + 50
    });

    it('should not allow payment if client has insufficient balance', async () => {
      // Arrange - Create a client with low balance
      const client = await Profile.create({
        ...ProfileFactory.client(),
        balance: 30 // Not enough for job
      });
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract and job
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      const job = await Job.create(JobFactory.unpaid({
        ContractId: contract.id,
        price: 50
      }));
      
      // Act
      const response = await request(app)
        .post(`/jobs/${job.id}/pay`)
        .set('profile_id', client.id.toString())
        .expect(400);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('Insufficient funds');
      
      // Check that job is still unpaid
      const updatedJob = await Job.findByPk(job.id);
      expect(updatedJob.paid).toBeNull();
      expect(updatedJob.paymentDate).toBeNull();
    });

    it('should not allow payment for an already paid job', async () => {
      // Arrange - Create a client with balance
      const client = await Profile.create({
        ...ProfileFactory.client(),
        balance: 100
      });
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract and a PAID job
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      const job = await Job.create(JobFactory.paid({
        ContractId: contract.id,
        price: 50
      }));
      
      // Act
      const response = await request(app)
        .post(`/jobs/${job.id}/pay`)
        .set('profile_id', client.id.toString())
        .expect(400);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('Job has already been paid');
    });

    it('should not allow contractors to pay for jobs', async () => {
      // Arrange - Create a client and contractor
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract and job
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      
      const job = await Job.create(JobFactory.unpaid({
        ContractId: contract.id,
        price: 50
      }));
      
      // Act - Try to pay as a contractor
      const response = await request(app)
        .post(`/jobs/${job.id}/pay`)
        .set('profile_id', contractor.id.toString())
        .expect(403);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('job does not belong');
    });

    it('should not allow payment for a non-existent job', async () => {
      // Arrange - Create a client
      const client = await Profile.create(ProfileFactory.client());
      
      // Act - Try to pay for a non-existent job
      const response = await request(app)
        .post('/jobs/999/pay')
        .set('profile_id', client.id.toString())
        .expect(404);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('not found');
    });

    it('should not allow payment for a job from another client', async () => {
      // Arrange - Create two clients and a contractor
      const client1 = await Profile.create(ProfileFactory.client());
      const client2 = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      
      // Create contract and job for client1
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client1.id,
        ContractorId: contractor.id,
      }));
      
      const job = await Job.create(JobFactory.unpaid({
        ContractId: contract.id,
        price: 50
      }));
      
      // Act - Try to pay as client2
      const response = await request(app)
        .post(`/jobs/${job.id}/pay`)
        .set('profile_id', client2.id.toString())
        .expect(403);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
      expect(response.body.message).toContain('job does not belong');
    });

    it('should return 401 if profile_id header is missing for payment', async () => {
      // Arrange - Create a job
      const client = await Profile.create(ProfileFactory.client());
      const contractor = await Profile.create(ProfileFactory.contractor());
      const contract = await Contract.create(ContractFactory.active({
        ClientId: client.id,
        ContractorId: contractor.id,
      }));
      const job = await Job.create(JobFactory.unpaid({ ContractId: contract.id }));
      
      // Act
      const response = await request(app)
        .post(`/jobs/${job.id}/pay`)
        .expect(401);
      
      // Assert
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
    });
  });
}); 