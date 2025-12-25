const { z } = require('zod');

/**
 * Validation schemas for authentication endpoints
 */
const authValidations = {
  /**
   * Login request validation schema
   */
  loginSchema: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(6, 'Password must be at least 6 characters')
  }),

  /**
   * Refresh token request validation schema
   */
  refreshTokenSchema: z.object({
    refreshToken: z.string().min(10, 'Invalid refresh token')
  })
};

module.exports = authValidations; 