const jwt = require('jsonwebtoken');
const jwtService = require('../../../../src/core/auth/jwt.service');
const jwtConfig = require('../../../../src/config/jwt.config');

// Mock dependencies
jest.mock('../../../../src/core/logger');
jest.mock('jsonwebtoken');

describe('JwtService', () => {
  let mockUser;
  
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Setup mock user
    mockUser = {
      id: 1,
      email: 'test@example.com',
      type: 'client',
      role: 'user'
    };
    
    // Mock jwt functions
    jwt.sign.mockImplementation((payload, secret, options) => {
      return 'mock-token';
    });
    
    jwt.verify.mockImplementation((token, secret, options) => {
      if (token === 'valid-token' || token === 'mock-token') {
        return { id: mockUser.id, email: mockUser.email, type: mockUser.type, role: mockUser.role };
      }
      if (token === 'valid-refresh-token') {
        return { id: mockUser.id, type: 'refresh', version: 0 };
      }
      throw new Error('Invalid token');
    });
    
    jwt.decode.mockImplementation((token) => {
      return { exp: Math.floor(Date.now() / 1000) + 3600 };  // token expires in 1 hour
    });
  });
  
  describe('generateToken', () => {
    it('should generate a token with correct payload and options', () => {
      // Act
      const result = jwtService.generateToken(mockUser);
      
      // Assert
      expect(jwt.sign).toHaveBeenCalledWith(
        {
          id: mockUser.id,
          email: mockUser.email,
          type: mockUser.type,
          role: mockUser.role
        },
        jwtConfig.secret,
        {
          expiresIn: jwtConfig.expiresIn,
          algorithm: jwtConfig.algorithm,
          issuer: jwtConfig.issuer,
          audience: jwtConfig.audience
        }
      );
      
      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('expiresAt');
      expect(result.token).toBe('mock-token');
    });
    
    it('should throw an error if token generation fails', () => {
      // Arrange
      const expectedError = new Error('Token generation failed');
      jwt.sign.mockImplementationOnce(() => {
        throw expectedError;
      });
      
      // Act & Assert
      expect(() => jwtService.generateToken(mockUser)).toThrow(expectedError);
    });
  });
  
  describe('generateRefreshToken', () => {
    it('should generate a refresh token with correct payload and options', () => {
      // Act
      const result = jwtService.generateRefreshToken(mockUser);
      
      // Assert
      expect(jwt.sign).toHaveBeenCalledWith(
        {
          id: mockUser.id,
          type: 'refresh',
          version: 0
        },
        jwtConfig.secret,
        {
          expiresIn: jwtConfig.refreshExpiresIn,
          algorithm: jwtConfig.algorithm,
          issuer: jwtConfig.issuer,
          audience: jwtConfig.audience
        }
      );
      
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('expiresAt');
      expect(result.refreshToken).toBe('mock-token');
    });
    
    it('should use tokenVersion from user if available', () => {
      // Arrange
      const userWithTokenVersion = { ...mockUser, tokenVersion: 5 };
      
      // Act
      jwtService.generateRefreshToken(userWithTokenVersion);
      
      // Assert
      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          version: 5
        }),
        expect.any(String),
        expect.any(Object)
      );
    });
    
    it('should throw an error if refresh token generation fails', () => {
      // Arrange
      const expectedError = new Error('Refresh token generation failed');
      jwt.sign.mockImplementationOnce(() => {
        throw expectedError;
      });
      
      // Act & Assert
      expect(() => jwtService.generateRefreshToken(mockUser)).toThrow(expectedError);
    });
  });
  
  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      // Act
      const result = jwtService.verifyToken('valid-token');
      
      // Assert
      expect(jwt.verify).toHaveBeenCalledWith(
        'valid-token',
        jwtConfig.secret,
        {
          algorithms: [jwtConfig.algorithm],
          issuer: jwtConfig.issuer,
          audience: jwtConfig.audience
        }
      );
      
      expect(result).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        type: mockUser.type,
        role: mockUser.role
      });
    });
    
    it('should return null for an invalid token', () => {
      // Act
      const result = jwtService.verifyToken('invalid-token');
      
      // Assert
      expect(result).toBeNull();
    });
    
    it('should return bypass object when bypassAuth is true', () => {
      // Arrange
      const originalBypassAuth = jwtConfig.bypassAuth;
      jwtConfig.bypassAuth = true;
      
      // Act
      const result = jwtService.verifyToken('any-token');
      
      // Assert
      expect(jwt.verify).not.toHaveBeenCalled();
      expect(result).toEqual({ id: 1, bypass: true });
      
      // Cleanup
      jwtConfig.bypassAuth = originalBypassAuth;
    });
  });
  
  describe('verifyRefreshToken', () => {
    it('should verify a valid refresh token', () => {
      // Act
      const result = jwtService.verifyRefreshToken('valid-refresh-token');
      
      // Assert
      expect(jwt.verify).toHaveBeenCalledWith(
        'valid-refresh-token',
        jwtConfig.secret,
        {
          algorithms: [jwtConfig.algorithm],
          issuer: jwtConfig.issuer,
          audience: jwtConfig.audience
        }
      );
      
      expect(result).toEqual({ id: mockUser.id, type: 'refresh', version: 0 });
    });
    
    it('should return null for an invalid refresh token', () => {
      // Act
      const result = jwtService.verifyRefreshToken('invalid-token');
      
      // Assert
      expect(result).toBeNull();
    });
    
    it('should return null for a token that is not a refresh token', () => {
      // Arrange
      jwt.verify.mockImplementationOnce(() => {
        return { id: 1, type: 'access' }; // Not a refresh token
      });
      
      // Act
      const result = jwtService.verifyRefreshToken('not-refresh-token');
      
      // Assert
      expect(result).toBeNull();
    });
    
    it('should return bypass object when bypassAuth is true', () => {
      // Arrange
      const originalBypassAuth = jwtConfig.bypassAuth;
      jwtConfig.bypassAuth = true;
      
      // Act
      const result = jwtService.verifyRefreshToken('any-token');
      
      // Assert
      expect(jwt.verify).not.toHaveBeenCalled();
      expect(result).toEqual({ id: 1, bypass: true });
      
      // Cleanup
      jwtConfig.bypassAuth = originalBypassAuth;
    });
  });
  
  describe('_getExpirationFromToken', () => {
    it('should extract expiration from token', () => {
      // Arrange
      const now = Date.now();
      const expTimestamp = Math.floor(now / 1000) + 3600; // 1 hour in the future
      jwt.decode.mockImplementationOnce(() => {
        return { exp: expTimestamp };
      });
      
      // Act
      const result = jwtService._getExpirationFromToken('any-token');
      
      // Assert
      expect(jwt.decode).toHaveBeenCalledWith('any-token');
      expect(result).toBeInstanceOf(Date);
      expect(result.getTime()).toBe(expTimestamp * 1000);
    });
  });
}); 