const request = require('supertest');
const app = require('../../../src/app');
const { sequelize } = require('../../db-handler');
const { Profile } = require('../../../src/models');
const { ProfileFactory } = require('../../factories');

describe('getProfile Middleware Integration Tests', () => {
  beforeAll(async () => {
    // Initialize database schema only (without test data)
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    // Clear all tables between tests
    await Profile.destroy({ where: {}, force: true });
  });

  /**
   * We need to use an endpoint that applies the getProfile middleware,
   * such as /contracts, to test the middleware behavior
   */
  describe('Authentication Middleware', () => {
    it('should return 401 with error message if profile_id header is missing', async () => {
      // Act - Request without profile_id header
      const response = await request(app)
        .get('/contracts')
        .expect(401);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication required');
    });

    it('should return 401 with error message if profile_id is non-numeric', async () => {
      // Act - Request with non-numeric profile_id
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', 'notanumber')
        .expect(401);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication required');
    });

    it('should return 401 with error message if profile_id does not exist in database', async () => {
      // Arrange
      const nonExistentProfileId = 9999;

      // Act - Request with non-existent profile_id
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', nonExistentProfileId.toString())
        .expect(401);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Authentication failed');
    });

    it('should successfully attach profile to request when valid profile_id is provided', async () => {
      // Arrange - Create a profile
      const profile = await Profile.create(ProfileFactory.client());

      // Act - Request with valid profile_id
      const response = await request(app)
        .get('/contracts')
        .set('profile_id', profile.id.toString())
        .expect(200);

      // Assert - If middleware didn't attach the profile, we would get a different status code
      expect(response.status).toBe(200);
    });
  });
}); 