const { Factory } = require('rosie');
const { Contract } = require('../../src/models');

// Basic Contract factory
const ContractFactory = new Factory()
  .sequence('id')
  .attr('terms', 'Test contract terms')
  .attr('status', Contract.STATUS.IN_PROGRESS)
  .attr('ClientId', null)
  .attr('ContractorId', null);

// Active contract factory
ContractFactory.active = options => {
  return ContractFactory.build({
    status: Contract.STATUS.IN_PROGRESS,
    ...options
  });
};

// New contract factory
ContractFactory.new = options => {
  return ContractFactory.build({
    status: Contract.STATUS.NEW,
    ...options
  });
};

// Terminated contract factory
ContractFactory.terminated = options => {
  return ContractFactory.build({
    status: Contract.STATUS.TERMINATED,
    ...options
  });
};

module.exports = ContractFactory; 