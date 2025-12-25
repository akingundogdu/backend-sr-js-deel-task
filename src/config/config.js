const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load the appropriate .env file based on NODE_ENV
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
const envPath = path.resolve(process.cwd(), envFile);

// Check if the env file exists and load it
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  // Fallback to .env if specific env file not found
  dotenv.config();
}

// Create config object from environment variables
const config = {
  environment: process.env.NODE_ENV || 'development',
  database: {
    dialect: process.env.DB_DIALECT || 'sqlite',
    storage: process.env.DB_STORAGE || './database.sqlite3',
    logging: process.env.DB_LOGGING === 'true',
  },
  server: {
    port: parseInt(process.env.PORT || '3001', 10),
  },
};

module.exports = config; 