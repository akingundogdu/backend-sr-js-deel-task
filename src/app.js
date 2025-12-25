const express = require('express');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const {sequelize} = require('./models');
const RouteManager = require('./routes');
const requestId = require('./middleware/requestId');
const errorHandler = require('./middleware/errorHandler');
const GlobalErrorHandler = require('./core/errors/GlobalErrorHandler');
const rateLimiter = require('./middleware/rateLimiter');
const corsConfig = require('./middleware/corsConfig');
const { swaggerManager } = require('./config/swagger');

// Initialize Express app
const app = express();

// Apply middleware
app.use(corsConfig.getEnvironmentCors()); // Apply CORS configuration first
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    }
  }
}));
app.use(requestId);
app.use(rateLimiter.getDefaultLimiter()); // Apply global rate limiting
app.use(bodyParser.json());

// Store controllers in app settings for middleware access
app.set('controllers', {});

// Set up routes
RouteManager.init(app);

// Configure Swagger API documentation
console.log('Setting up Swagger documentation...');
try {
  swaggerManager.configure(app);
  console.log('Swagger documentation available at /api-docs');
} catch (error) {
  console.error('Error setting up Swagger:', error);
}

// Get the sequelize instance
app.set('sequelize', sequelize);

// Error handling middleware should be last
app.use(errorHandler);

// Initialize global error handlers
GlobalErrorHandler.init();

module.exports = app;
