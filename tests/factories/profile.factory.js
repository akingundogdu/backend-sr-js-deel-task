const { Factory } = require('rosie');
const { Profile } = require('../../src/models');

// Basic Profile factory
const ProfileFactory = new Factory()
  .sequence('id')
  .attr('firstName', 'Test')
  .attr('lastName', 'User')
  .attr('profession', 'Test Profession')
  .attr('balance', 1000)
  .attr('type', Profile.TYPE.CLIENT);

// Client Profile factory
ProfileFactory.client = options => {
  return ProfileFactory.build({
    firstName: 'Client',
    lastName: 'User',
    profession: 'Client Profession',
    type: Profile.TYPE.CLIENT,
    ...options
  });
};

// Contractor Profile factory
ProfileFactory.contractor = options => {
  return ProfileFactory.build({
    firstName: 'Contractor',
    lastName: 'User',
    profession: 'Contractor Profession',
    type: Profile.TYPE.CONTRACTOR,
    ...options
  });
};

module.exports = ProfileFactory; 