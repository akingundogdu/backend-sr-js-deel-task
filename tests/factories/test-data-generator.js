const { Profile, Contract, Job } = require('../../src/models');
const { ProfileFactory, ContractFactory, JobFactory } = require('./index');

/**
 * Creates test data using the factories
 */
const createTestData = async () => {
  // Create client profiles
  const client1 = await Profile.create(ProfileFactory.client({
    firstName: 'Test',
    lastName: 'Client',
    balance: 1000
  }));

  const client2 = await Profile.create(ProfileFactory.client({
    firstName: 'Test',
    lastName: 'Client 2',
    balance: 500
  }));

  // Create contractor profiles
  const contractor1 = await Profile.create(ProfileFactory.contractor({
    firstName: 'Test',
    lastName: 'Contractor',
    balance: 200
  }));

  const contractor2 = await Profile.create(ProfileFactory.contractor({
    firstName: 'Test',
    lastName: 'Contractor 2',
    balance: 300
  }));

  // Create contracts
  const activeContract1 = await Contract.create(ContractFactory.active({
    ClientId: client1.id,
    ContractorId: contractor1.id
  }));

  const activeContract2 = await Contract.create(ContractFactory.active({
    ClientId: client1.id,
    ContractorId: contractor2.id
  }));

  const terminatedContract = await Contract.create(ContractFactory.terminated({
    ClientId: client2.id,
    ContractorId: contractor1.id
  }));

  const newContract = await Contract.create(ContractFactory.new({
    ClientId: client2.id,
    ContractorId: contractor2.id
  }));

  // Create jobs
  const unpaidJob1 = await Job.create(JobFactory.unpaid({
    description: 'Test job 1',
    price: 100,
    ContractId: activeContract1.id
  }));

  const unpaidJob2 = await Job.create(JobFactory.unpaid({
    description: 'Test job 2',
    price: 200,
    ContractId: activeContract2.id
  }));

  const paidJob = await Job.create(JobFactory.paid({
    description: 'Test paid job',
    price: 300,
    paymentDate: new Date('2023-01-01'),
    ContractId: activeContract1.id
  }));

  const terminatedContractJob = await Job.create(JobFactory.unpaid({
    description: 'Job for terminated contract',
    price: 150,
    ContractId: terminatedContract.id
  }));

  const newContractJob = await Job.create(JobFactory.unpaid({
    description: 'Job for new contract',
    price: 250,
    ContractId: newContract.id
  }));

  return {
    clients: [client1, client2],
    contractors: [contractor1, contractor2],
    contracts: [activeContract1, activeContract2, terminatedContract, newContract],
    jobs: [unpaidJob1, unpaidJob2, paidJob, terminatedContractJob, newContractJob]
  };
};

module.exports = {
  createTestData
}; 