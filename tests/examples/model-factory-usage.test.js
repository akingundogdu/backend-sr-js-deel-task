const { sequelize } = require('../db-handler');
const { Profile, Contract, Job } = require('../../src/models');
const { ProfileFactory, ContractFactory, JobFactory } = require('../factories');

describe('Model Factory Integration', () => {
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

  test('should create a client profile using factory', async () => {
    // Create data using factory
    const clientData = ProfileFactory.client({
      firstName: 'John',
      lastName: 'Doe',
      balance: 2000
    });
    
    // Save to database
    const client = await Profile.create(clientData);
    
    // Retrieve from database to verify persistence
    const savedClient = await Profile.findByPk(client.id);
    
    // Assertions
    expect(savedClient).not.toBeNull();
    expect(savedClient.firstName).toBe('John');
    expect(savedClient.lastName).toBe('Doe');
    expect(savedClient.balance).toBe(2000);
    expect(savedClient.type).toBe('client');
  });

  test('should create related models using factories', async () => {
    // Create client and contractor
    const client = await Profile.create(ProfileFactory.client());
    const contractor = await Profile.create(ProfileFactory.contractor());
    
    // Create contract between them
    const contract = await Contract.create(ContractFactory.active({
      ClientId: client.id,
      ContractorId: contractor.id
    }));
    
    // Create jobs for the contract
    await Job.create(JobFactory.unpaid({
      price: 200,
      ContractId: contract.id
    }));
    
    await Job.create(JobFactory.paid({
      price: 300,
      ContractId: contract.id
    }));
    
    // Retrieve contract with jobs to verify relationships
    const contractWithJobs = await Contract.findOne({
      where: { id: contract.id },
      include: [
        { model: Job },
        { model: Profile, as: 'Client' },
        { model: Profile, as: 'Contractor' }
      ]
    });
    
    // Assertions
    expect(contractWithJobs.Jobs).toHaveLength(2);
    expect(contractWithJobs.Client.id).toBe(client.id);
    expect(contractWithJobs.Contractor.id).toBe(contractor.id);
    expect(contractWithJobs.Jobs[0].price + contractWithJobs.Jobs[1].price).toBe(500);
  });

  test('should build complex test scenarios with minimal code', async () => {
    // Create multiple profiles
    const clients = await Promise.all([
      Profile.create(ProfileFactory.client({ firstName: 'Client1', balance: 1000 })),
      Profile.create(ProfileFactory.client({ firstName: 'Client2', balance: 2000 }))
    ]);
    
    const contractors = await Promise.all([
      Profile.create(ProfileFactory.contractor({ firstName: 'Contractor1' })),
      Profile.create(ProfileFactory.contractor({ firstName: 'Contractor2' }))
    ]);
    
    // Create contracts between them
    const contracts = await Promise.all([
      Contract.create(ContractFactory.active({
        ClientId: clients[0].id,
        ContractorId: contractors[0].id
      })),
      Contract.create(ContractFactory.active({
        ClientId: clients[0].id,
        ContractorId: contractors[1].id
      })),
      Contract.create(ContractFactory.terminated({
        ClientId: clients[1].id,
        ContractorId: contractors[0].id
      }))
    ]);
    
    // Create various jobs
    const jobs = await Promise.all([
      Job.create(JobFactory.unpaid({ price: 100, ContractId: contracts[0].id })),
      Job.create(JobFactory.unpaid({ price: 200, ContractId: contracts[0].id })),
      Job.create(JobFactory.paid({ price: 300, ContractId: contracts[1].id })),
      Job.create(JobFactory.unpaid({ price: 400, ContractId: contracts[2].id }))
    ]);
    
    // Verify jobs were created correctly
    expect(jobs.length).toBe(4);
    expect(jobs[0].paid).toBeNull();
    expect(jobs[1].paid).toBeNull();
    expect(jobs[2].paid).toBe(true);
    expect(jobs[3].paid).toBeNull();
    
    // Test a specific business scenario: 
    // Only count unpaid jobs in active contracts for the first client
    const activeUnpaidJobs = await Job.findAll({
      where: { paid: null },
      include: [{
        model: Contract,
        required: true,
        where: {
          status: Contract.STATUS.IN_PROGRESS,
          ClientId: clients[0].id
        }
      }]
    });
    
    // Calculate total manually
    const totalUnpaid = activeUnpaidJobs.reduce((sum, job) => sum + job.price, 0);
    
    // Assertions
    expect(activeUnpaidJobs.length).toBe(2);
    expect(totalUnpaid).toBe(300); // 100 + 200
  });
}); 