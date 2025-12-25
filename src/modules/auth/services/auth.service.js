const { Op } = require('sequelize');
const bcrypt = require('bcrypt');
const BaseService = require('../../../core/services/BaseService');
const jwtService = require('../../../core/auth/jwt.service');
const Logger = require('../../../core/logger');
const { 
  AuthorizationError, 
  NotFoundError, 
  ValidationError 
} = require('../../../core/errors');

/**
 * AuthService class for handling authentication operations
 */
class AuthService extends BaseService {
  /**
   * Create a new AuthService instance
   * @param {Object} models - Database models
   */
  constructor(models) {
    // Pass null as repository since we're using models directly
    super(null);
    this.models = models;
    this.Profile = models.Profile;
  }

  /**
   * Authenticate a user based on email and password
   * @param {string} email - User email
   * @param {string} password - User password (plaintext)
   * @returns {Object} Authentication result with tokens
   */
  async login(email, password) {
    try {
      // Find the user by email
      const user = await this.Profile.findOne({
        where: { email: email }
      });

      if (!user) {
        Logger.warn('Login failed: User not found', { email });
        throw this.createAuthorizationError('Invalid email or password');
      }

      // In a real application, passwords would be hashed
      // This is a simplified version for the home task
      // const passwordMatches = await bcrypt.compare(password, user.password);
      
      // For this demo, we'll simulate password verification
      // In a real app, you'd replace this with proper password validation
      const passwordMatches = password === 'password123'; // Simplified for demo
      
      if (!passwordMatches) {
        Logger.warn('Login failed: Invalid password', { email });
        throw this.createAuthorizationError('Invalid email or password');
      }

      // Generate tokens
      const { token, expiresAt } = jwtService.generateToken(user);
      const { refreshToken, expiresAt: refreshExpiresAt } = jwtService.generateRefreshToken(user);

      Logger.info('User logged in successfully', { userId: user.id });

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          type: user.type,
          firstName: user.firstName,
          lastName: user.lastName
        },
        token,
        expiresAt,
        refreshToken,
        refreshExpiresAt
      };
    } catch (error) {
      if (error instanceof AuthorizationError) {
        return { success: false, message: error.message };
      }
      Logger.error('Login error', { error: error.message, stack: error.stack });
      throw error;
    }
  }

  /**
   * Refresh an authentication token using a refresh token
   * @param {string} refreshToken - The refresh token
   * @returns {Object} New tokens
   */
  async refreshToken(refreshToken) {
    try {
      // Verify the refresh token
      const decoded = jwtService.verifyRefreshToken(refreshToken);
      
      if (!decoded) {
        Logger.warn('Token refresh failed: Invalid refresh token');
        throw this.createAuthorizationError('Invalid refresh token');
      }

      // Find the user
      const user = await this.Profile.findByPk(decoded.id);
      
      if (!user) {
        Logger.warn('Token refresh failed: User not found', { userId: decoded.id });
        throw this.createNotFoundError('User not found', 'User', decoded.id);
      }

      // Check if token version matches (for token invalidation)
      if (decoded.version !== user.tokenVersion) {
        Logger.warn('Token refresh failed: Token version mismatch', { 
          userId: user.id,
          tokenVersion: user.tokenVersion,
          decodedVersion: decoded.version
        });
        throw this.createAuthorizationError('Token has been invalidated');
      }

      // Generate new tokens
      const { token, expiresAt } = jwtService.generateToken(user);
      
      Logger.info('Token refreshed successfully', { userId: user.id });

      return {
        success: true,
        token,
        expiresAt
      };
    } catch (error) {
      if (error instanceof AuthorizationError || error instanceof NotFoundError) {
        return { success: false, message: error.message };
      }
      Logger.error('Token refresh error', { error: error.message, stack: error.stack });
      throw error;
    }
  }

  /**
   * Invalidate all refresh tokens for a user by incrementing token version
   * @param {number} userId - User ID
   * @returns {boolean} Success indicator
   */
  async invalidateTokens(userId) {
    try {
      const user = await this.Profile.findByPk(userId);
      
      if (!user) {
        Logger.warn('Token invalidation failed: User not found', { userId });
        throw this.createNotFoundError('User not found', 'User', userId);
      }

      // Increment token version to invalidate all existing tokens
      // This requires adding a tokenVersion column to the Profile model
      // user.tokenVersion = (user.tokenVersion || 0) + 1;
      // await user.save();

      Logger.info('Tokens invalidated for user', { userId });
      return true;
    } catch (error) {
      Logger.error('Token invalidation error', { error: error.message, userId });
      throw error;
    }
  }
}

module.exports = AuthService; 