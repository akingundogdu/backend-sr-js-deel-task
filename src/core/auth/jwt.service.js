const jwt = require('jsonwebtoken');
const jwtConfig = require('../../config/jwt.config');
const Logger = require('../logger');

/**
 * JwtService class for handling JWT operations
 * Provides methods for token generation, validation, and refresh
 */
class JwtService {
  /**
   * Generate a JWT token for a user
   * @param {Object} user - User data to encode in the token
   * @returns {Object} Object containing token and expiration
   */
  generateToken(user) {
    try {
      // Define which user data to include in the token
      const payload = {
        id: user.id,
        email: user.email,
        type: user.type, // client or contractor
        role: user.role || 'user'
      };

      // Generate the token
      const token = jwt.sign(payload, jwtConfig.secret, {
        expiresIn: jwtConfig.expiresIn,
        algorithm: jwtConfig.algorithm,
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience
      });

      // Get token expiration timestamp
      const expiresAt = this._getExpirationFromToken(token);

      Logger.debug('JWT token generated', { userId: user.id });
      
      return {
        token,
        expiresAt
      };
    } catch (error) {
      Logger.error('Error generating JWT token', { error: error.message });
      throw error;
    }
  }

  /**
   * Generate a refresh token for a user
   * @param {Object} user - User data to encode in the token
   * @returns {Object} Object containing refresh token and expiration
   */
  generateRefreshToken(user) {
    try {
      // Simplified payload for refresh token
      const payload = {
        id: user.id,
        type: 'refresh',
        version: user.tokenVersion || 0 // Used for token invalidation
      };

      // Generate the refresh token with longer expiration
      const refreshToken = jwt.sign(payload, jwtConfig.secret, {
        expiresIn: jwtConfig.refreshExpiresIn,
        algorithm: jwtConfig.algorithm,
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience
      });

      // Get token expiration timestamp
      const expiresAt = this._getExpirationFromToken(refreshToken);
      
      Logger.debug('JWT refresh token generated', { userId: user.id });
      
      return {
        refreshToken,
        expiresAt
      };
    } catch (error) {
      Logger.error('Error generating JWT refresh token', { error: error.message });
      throw error;
    }
  }

  /**
   * Verify a JWT token
   * @param {string} token - Token to verify
   * @returns {Object|null} Decoded token payload or null if invalid
   */
  verifyToken(token) {
    // Check if authentication should be bypassed
    if (jwtConfig.bypassAuth) {
      Logger.warn('JWT verification bypassed due to BY_PASS_AUTH=true');
      // Return a dummy decoded token - in a real scenario we might look up a default user
      return { id: 1, bypass: true };
    }

    try {
      const decoded = jwt.verify(token, jwtConfig.secret, {
        algorithms: [jwtConfig.algorithm],
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience
      });
      
      Logger.debug('JWT token verified', { userId: decoded.id });
      return decoded;
    } catch (error) {
      Logger.warn('JWT token verification failed', { error: error.message });
      return null;
    }
  }

  /**
   * Verify a refresh token
   * @param {string} refreshToken - Refresh token to verify
   * @returns {Object|null} Decoded token payload or null if invalid
   */
  verifyRefreshToken(refreshToken) {
    // Bypass check is same as regular token verification
    if (jwtConfig.bypassAuth) {
      Logger.warn('JWT refresh verification bypassed due to BY_PASS_AUTH=true');
      return { id: 1, bypass: true };
    }

    try {
      const decoded = jwt.verify(refreshToken, jwtConfig.secret, {
        algorithms: [jwtConfig.algorithm],
        issuer: jwtConfig.issuer,
        audience: jwtConfig.audience
      });

      // Check if this is actually a refresh token
      if (decoded.type !== 'refresh') {
        Logger.warn('Not a valid refresh token');
        return null;
      }
      
      Logger.debug('JWT refresh token verified', { userId: decoded.id });
      return decoded;
    } catch (error) {
      Logger.warn('JWT refresh token verification failed', { error: error.message });
      return null;
    }
  }

  /**
   * Extract token expiration date from a token
   * @param {string} token - JWT token
   * @returns {Date} Expiration date
   * @private
   */
  _getExpirationFromToken(token) {
    const decoded = jwt.decode(token);
    return new Date(decoded.exp * 1000); // Convert from seconds to milliseconds
  }
}

// Create a singleton instance
const jwtService = new JwtService();

module.exports = jwtService; 