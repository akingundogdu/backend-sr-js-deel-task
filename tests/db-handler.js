const Sequelize = require('sequelize');
const { Profile, Contract, Job } = require('../src/models');
const { createTestData } = require('./factories/test-data-generator');
const path = require('path');
const fs = require('fs');
const config = require('../src/config/config');

// Create a separate test database instance using in-memory SQLite for tests
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: ':memory:',
  logging: false
});

/**
 * Initialize the test database
 */
const initializeTestDB = async () => {
  try {
    // Sync all models with force: true to clear the database
    await sequelize.sync({ force: true });
    
    // Create test data
    const testData = await createTestData();
    
    return testData;
  } catch (error) {
    console.error('Error initializing test database:', error);
    throw error;
  }
};

/**
 * Clear the test database
 */
const clearDatabase = async () => {
  try {
    await sequelize.sync({ force: true });
  } catch (error) {
    console.error('Error clearing test database:', error);
    throw error;
  }
};

/**
 * Close the database connection
 */
const closeDatabase = async () => {
  try {
    await sequelize.close();
  } catch (error) {
    console.error('Error closing test database connection:', error);
    throw error;
  }
};

module.exports = {
  sequelize,
  initializeTestDB,
  clearDatabase,
  closeDatabase,
  createTestData
}; 