const express = require('express');
const HealthService = require('../../core/services/HealthService');
const HealthController = require('../../core/controllers/HealthController');

const router = express.Router();

/**
 * Initialize health routes with an Express app
 * @param {Express} app - Express app instance
 */
module.exports = (app) => {
  const sequelize = app.get('sequelize');
  
  // Initialize health service with database dependency
  const healthService = new HealthService({
    sequelize,
    dependencies: {
      // We can add more dependencies here whatever we need
      // Example: we can add redis: () => redisClient.ping() if we have a redis instance
      // We can add another services or apis that we used in the project as a dependency for the health check
      // In this project's scope I didn't add any other dependencies because this is a simple home task.
    }
  });
  
  // Initialize health controller
  const healthController = new HealthController(healthService);
  
  // Register routes
  
  // Simple health check - public
  router.get('/', healthController.getHealth);
  
  // Detailed health check - typically secured in production
  router.get('/details', healthController.getDetailedHealth);
  
  // Kubernetes-style health checks
  router.get('/readiness', healthController.getReadiness);
  router.get('/liveness', healthController.getLiveness);
  
  return router;
}; 