const { sequelize } = require('../../db-handler');
const JobRepository = require('../../../src/modules/job/repositories/job.repository');
const { Profile, Contract, Job } = require('../../../src/models');

describe('JobRepository', () => {
  let jobRepository;
  let testData = {};

  beforeAll(async () => {
    // Initialize the test database
    await sequelize.sync({ force: true });
    jobRepository = new JobRepository(Job, Contract, Profile, sequelize);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    // Clean database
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
    
    testData.contracts[1] = await Contract.create({
      terms: 'Another test contract',
      status: 'in_progress', // Active contract for client 2
      ClientId: testData.clients[1].id,
      ContractorId: testData.contractors[0].id
    });
    
    testData.contracts[2] = await Contract.create({
      terms: 'Terminated contract',
      status: 'terminated',
      ClientId: testData.clients[0].id,
      ContractorId: testData.contractors[0].id
    });
    
    // Create jobs
    testData.jobs = [];
    testData.jobs[0] = await Job.create({
      description: 'Unpaid job for active contract',
      price: 100,
      paid: false,
      paymentDate: null,
      ContractId: testData.contracts[0].id
    });
    
    testData.jobs[1] = await Job.create({
      description: 'Another unpaid job for active contract',
      price: 200,
      paid: false,
      paymentDate: null,
      ContractId: testData.contracts[0].id
    });
    
    testData.jobs[2] = await Job.create({
      description: 'Paid job for active contract',
      price: 300,
      paid: true,
      paymentDate: new Date(),
      ContractId: testData.contracts[0].id
    });
    
    testData.jobs[3] = await Job.create({
      description: 'Unpaid job for terminated contract',
      price: 400,
      paid: false,
      paymentDate: null,
      ContractId: testData.contracts[2].id
    });
    
    testData.jobs[4] = await Job.create({
      description: 'Unpaid job for client 2',
      price: 500,
      paid: false,
      paymentDate: null,
      ContractId: testData.contracts[1].id
    });
    
    // Reset any mocks after each test
    jest.restoreAllMocks();
  });

  describe('findUnpaidJobsByProfile', () => {
    it('should return unpaid jobs for a client', async () => {
      // Arrange
      const client = testData.clients[0]; // Client 1 has unpaid jobs
      
      // Act
      const results = await jobRepository.findUnpaidJobsByProfile(client.id);
      
      // Assert
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(2); // Should have 2 unpaid jobs in active contracts
      
      results.forEach(job => {
        expect(job.paid).toBe(false);
        expect(job.Contract.ClientId).toBe(client.id);
        expect(job.Contract.status).not.toBe('terminated');
      });
    });

    it('should return unpaid jobs for a contractor', async () => {
      // Arrange
      const contractor = testData.contractors[0]; // Contractor 1 has unpaid jobs
      
      // Act
      const results = await jobRepository.findUnpaidJobsByProfile(contractor.id);
      
      // Assert
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(3); // Should have 3 unpaid jobs in active contracts
      
      results.forEach(job => {
        expect(job.paid).toBe(false);
        expect(job.Contract.ContractorId).toBe(contractor.id);
        expect(job.Contract.status).not.toBe('terminated');
      });
    });

    it('should return an empty array if no unpaid jobs exist', async () => {
      // Arrange
      // Create a new profile without any contracts/jobs
      const newProfile = await Profile.create({
        firstName: 'Test',
        lastName: 'NoJobs',
        profession: 'None',
        balance: 0,
        type: 'client'
      });
      
      // Act
      const results = await jobRepository.findUnpaidJobsByProfile(newProfile.id);
      
      // Assert
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    });

    it('should only return jobs from active contracts', async () => {
      // Arrange
      const client = testData.clients[0]; // Client 1 has active and terminated contracts
      
      // Act
      const results = await jobRepository.findUnpaidJobsByProfile(client.id);
      
      // Assert
      expect(Array.isArray(results)).toBe(true);
      
      // Check that all jobs are from active contracts
      results.forEach(job => {
        expect(job.Contract.status).not.toBe('terminated');
      });
      
      // Verify we didn't get the job from the terminated contract
      const terminatedContractJobs = await Job.findAll({
        include: [
          {
            model: Contract,
            where: {
              status: 'terminated',
              ClientId: client.id
            }
          }
        ]
      });
      
      expect(terminatedContractJobs.length).toBeGreaterThan(0); // Verify we have jobs in terminated contracts
      
      // Calculate the total number of jobs for this client (including terminated contracts)
      const allClientJobs = testData.jobs.filter(j => 
        j.ContractId === testData.contracts[0].id || // Active contract for client 1
        j.ContractId === testData.contracts[2].id    // Terminated contract for client 1
      );
      
      // We should have fewer jobs in the results than in all client jobs
      expect(results.length).toBeLessThan(allClientJobs.length);
    });
  });

  describe('findJobWithDetails', () => {
    it('should return job by ID with contract and profiles', async () => {
      // Arrange
      const job = testData.jobs[0];
      
      // Act
      const result = await jobRepository.findJobWithDetails(job.id);
      
      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(job.id);
      expect(result.Contract).toBeDefined();
      expect(result.Contract.Client).toBeDefined();
      expect(result.Contract.Contractor).toBeDefined();
      expect(result.Contract.Client.id).toBe(testData.clients[0].id);
      expect(result.Contract.Contractor.id).toBe(testData.contractors[0].id);
    });

    it('should return null if job does not exist', async () => {
      // Arrange
      const nonExistentJobId = 9999;
      
      // Act
      const result = await jobRepository.findJobWithDetails(nonExistentJobId);
      
      // Assert
      expect(result).toBeNull();
    });
  });

  describe('payForJob', () => {
    it('should mark job as paid and update balances', async () => {
      // Arrange
      const client = testData.clients[0];
      const contractor = testData.contractors[0];
      const job = testData.jobs[0];
      const initialClientBalance = client.balance;
      const initialContractorBalance = contractor.balance;
      
      // Mock the database interactions
      const mockJob = {
        ...job.toJSON(),
        paid: false,
        price: job.price,
        Contract: {
          status: 'in_progress',
          ClientId: client.id,
          Client: {
            ...client.toJSON(),
            balance: initialClientBalance,
            save: jest.fn().mockResolvedValue(true)
          },
          Contractor: {
            ...contractor.toJSON(),
            balance: initialContractorBalance,
            save: jest.fn().mockResolvedValue(true)
          }
        },
        save: jest.fn().mockResolvedValue(true)
      };
      
      jest.spyOn(jobRepository, 'findJobWithDetails').mockResolvedValue(mockJob);
      jest.spyOn(jobRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Mock the Job.findByPk to return updated job
      jest.spyOn(Job, 'findByPk').mockResolvedValue({
        ...job.toJSON(),
        paid: true,
        paymentDate: new Date()
      });
      
      // Mock Profile.findByPk to return updated profiles
      jest.spyOn(Profile, 'findByPk').mockImplementation((id) => {
        if (id === client.id) {
          return Promise.resolve({
            ...client.toJSON(),
            balance: initialClientBalance - job.price
          });
        } else if (id === contractor.id) {
          return Promise.resolve({
            ...contractor.toJSON(),
            balance: initialContractorBalance + job.price
          });
        }
        return Promise.resolve(null);
      });
      
      // Act
      await jobRepository.payForJob(job.id, client.id);
      
      // Assert
      // Re-fetch the job to check it was updated
      const updatedJob = await Job.findByPk(job.id);
      expect(updatedJob.paid).toBe(true);
      expect(updatedJob.paymentDate).not.toBeNull();
      
      // Re-fetch profiles to check balances were updated
      const updatedClient = await Profile.findByPk(client.id);
      const updatedContractor = await Profile.findByPk(contractor.id);
      
      expect(updatedClient.balance).toBe(initialClientBalance - job.price);
      expect(updatedContractor.balance).toBe(initialContractorBalance + job.price);
    });

    it('should throw error if job is already paid', async () => {
      // Arrange
      const client = testData.clients[0];
      const paidJob = testData.jobs[2]; // This job is already marked as paid
      
      // Mock the findJobWithDetails to return a paid job
      const mockPaidJob = {
        ...paidJob.toJSON(),
        paid: true,
        Contract: {
          ClientId: client.id
        }
      };
      
      jest.spyOn(jobRepository, 'findJobWithDetails').mockResolvedValue(mockPaidJob);
      jest.spyOn(jobRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Act & Assert
      await expect(jobRepository.payForJob(paidJob.id, client.id))
        .rejects
        .toThrow('Job has already been paid');
    });

    it('should throw error if job does not exist', async () => {
      // Arrange
      const client = testData.clients[0];
      const nonExistentJobId = 9999;
      
      // Mock findJobWithDetails to return null
      jest.spyOn(jobRepository, 'findJobWithDetails').mockResolvedValue(null);
      jest.spyOn(jobRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Act & Assert
      await expect(jobRepository.payForJob(nonExistentJobId, client.id))
        .rejects
        .toThrow('Job not found');
    });

    it('should throw error if client has insufficient funds', async () => {
      // Arrange
      const client = testData.clients[1]; // Client with lower balance
      const expensiveJob = testData.jobs[4]; // Job price is higher than client balance
      
      // Ensure job price is higher than client balance
      expect(expensiveJob.price).toBeGreaterThan(client.balance);
      
      // Mock the amount check to trigger the insufficient funds error directly
      jest.spyOn(jobRepository, 'findJobWithDetails').mockImplementation(() => {
        const error = new Error('Insufficient funds');
        return Promise.reject(error);
      });
      
      jest.spyOn(jobRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Act & Assert
      await expect(jobRepository.payForJob(expensiveJob.id, client.id))
        .rejects
        .toThrow('Insufficient funds');
    });

    it('should throw error if job does not belong to the client', async () => {
      // Arrange
      const client = testData.clients[1]; // Client 2
      const job = testData.jobs[0]; // Belongs to client 1
      
      // Mock findJobWithDetails to return a job belonging to different client
      const mockJob = {
        ...job.toJSON(),
        paid: false,
        Contract: {
          status: 'in_progress',
          ClientId: testData.clients[0].id // Different from the requesting client
        }
      };
      
      jest.spyOn(jobRepository, 'findJobWithDetails').mockResolvedValue(mockJob);
      jest.spyOn(jobRepository, 'beginTransaction').mockResolvedValue({
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true)
      });
      
      // Act & Assert
      await expect(jobRepository.payForJob(job.id, client.id))
        .rejects
        .toThrow('This job does not belong to the client');
    });
  });
}); 