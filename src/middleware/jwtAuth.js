const jwtService = require('../core/auth/jwt.service');
const jwtConfig = require('../config/jwt.config');
const Logger = require('../core/logger');
const ResponseContract = require('../core/common/ResponseContract');

/**
 * JWT Authentication middleware
 * Verifies JWT token in Authorization header
 * Sets user profile on req.user if token is valid
 * Can be bypassed using BY_PASS_AUTH env variable
 */
const jwtAuth = async (req, res, next) => {
  try {
    // Check if authentication should be bypassed
    if (jwtConfig.bypassAuth) {
      Logger.warn('Authentication bypassed due to BY_PASS_AUTH=true', {
        path: req.path,
        method: req.method,
        ip: req.ip
      });
      
      // For bypass, we'll need to attach some user info to the request
      // In a real scenario, we'd fetch a default test user from the database
      req.user = { id: 1, type: 'client', role: 'admin', bypass: true };
      return next();
    }

    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ResponseContract.send(
        res,
        ResponseContract.unauthorized('Authentication required: Missing or invalid token')
      );
    }

    // Extract and verify the token
    const token = authHeader.split(' ')[1];
    const decoded = jwtService.verifyToken(token);

    if (!decoded) {
      return ResponseContract.send(
        res,
        ResponseContract.unauthorized('Authentication failed: Invalid or expired token')
      );
    }

    // Attach the decoded user to the request
    req.user = decoded;
    
    // Optional: Load full user profile from database
    // This depends on whether you need all user data or just what's in the token
    // const models = req.app.get('models') || require('../models');
    // const Profile = models.Profile;
    // const profile = await Profile.findOne({where: {id: decoded.id}});
    // if(!profile) {
    //   return ResponseContract.send(
    //     res, 
    //     ResponseContract.unauthorized('Authentication failed: User not found')
    //   );
    // }
    // req.profile = profile;
    
    next();
  } catch (error) {
    Logger.error('JWT authentication error', { error: error.message, stack: error.stack });
    return ResponseContract.send(
      res,
      ResponseContract.error('Authentication error', 500)
    );
  }
};

/**
 * Role-based authorization middleware
 * To be used after jwtAuth middleware
 * @param {string[]} roles - Array of allowed roles
 * @returns {Function} Express middleware
 */
const authorize = (roles = []) => {
  return (req, res, next) => {
    // If auth is bypassed, we allow all roles
    if (req.user && req.user.bypass && jwtConfig.bypassAuth) {
      return next();
    }
    
    // Convert string to array if single role provided
    if (typeof roles === 'string') {
      roles = [roles];
    }

    // Check if user exists and has one of the required roles
    if (!req.user || (roles.length && !roles.includes(req.user.role))) {
      Logger.warn('Authorization denied', { 
        userId: req.user?.id, 
        userRole: req.user?.role,
        requiredRoles: roles 
      });
      
      return ResponseContract.send(
        res,
        ResponseContract.forbidden('Access denied: Insufficient permissions')
      );
    }

    // User has required role, proceed
    next();
  };
};

module.exports = {
  jwtAuth,
  authorize
}; 