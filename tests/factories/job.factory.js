const { Factory } = require('rosie');
const { Job } = require('../../src/models');

// Basic Job factory
const JobFactory = new Factory()
  .sequence('id')
  .attr('description', 'Test job')
  .attr('price', 100)
  .attr('paid', null)
  .attr('paymentDate', null)
  .attr('ContractId', null);

// Unpaid job factory
JobFactory.unpaid = options => {
  return JobFactory.build({
    paid: null,
    paymentDate: null,
    ...options
  });
};

// Paid job factory
JobFactory.paid = options => {
  return JobFactory.build({
    paid: true,
    paymentDate: options?.paymentDate || new Date(),
    ...options
  });
};

// Job with specific price
JobFactory.withPrice = (price, options = {}) => {
  return JobFactory.build({
    price,
    ...options
  });
};

module.exports = JobFactory; 