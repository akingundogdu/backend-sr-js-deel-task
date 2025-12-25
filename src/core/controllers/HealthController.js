const BaseController = require('./BaseController');
const asyncHandler = require('../../utils/asyncHandler');

/**
 * Controller for health check endpoints
 */
class HealthController extends BaseController {
  /**
   * Create a new HealthController
   * @param {HealthService} healthService - Service for health checks
   */
  constructor(healthService) {
    super(healthService);
  }

  /**
   * Get basic health status
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  getHealth = asyncHandler(async (req, res) => {
    const health = await this.service.getBasicHealth();
    return this.sendSuccess(res, health);
  });

  /**
   * Get detailed health status
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  getDetailedHealth = asyncHandler(async (req, res) => {
    const health = await this.service.getDetailedHealth();
    
    // Set HTTP status based on health status
    const httpStatus = health.status === 'ok' ? 200 : 
                       health.status === 'degraded' ? 200 : 500;
    
    return this.sendSuccess(res, health, httpStatus);
  });

  /**
   * Get readiness status (for Kubernetes/load balancers)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  getReadiness = asyncHandler(async (req, res) => {
    const health = await this.service.getDetailedHealth();
    
    // Consider the app ready if status is ok or degraded
    const isReady = ['ok', 'degraded'].includes(health.status);
    const httpStatus = isReady ? 200 : 503; // Service Unavailable if not ready
    
    return this.sendSuccess(res, { ready: isReady }, httpStatus);
  });

  /**
   * Get liveness status (for Kubernetes)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  getLiveness = asyncHandler(async (req, res) => {
    // For liveness, we just check if the app is running
    // No need to check dependencies
    return this.sendSuccess(res, { alive: true });
  });
}

module.exports = HealthController; 