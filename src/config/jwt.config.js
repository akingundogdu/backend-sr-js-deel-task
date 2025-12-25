/**
 * JWT Authentication Configuration
 * Contains settings for JWT token generation and validation
 */
module.exports = {
  // Secret key used for signing and verifying tokens
  secret: process.env.JWT_SECRET || 'deel-jwt-secret-key',
  
  // Token expiration time
  expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  
  // Refresh token expiration time
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  
  // JWT algorithm to use
  algorithm: 'HS256',
  
  // Token issuer
  issuer: 'deel-api',
  
  // Token audience
  audience: 'deel-client',
  
  // Auth bypass flag for development and testing
  bypassAuth: process.env.BY_PASS_AUTH === 'true'
}; 