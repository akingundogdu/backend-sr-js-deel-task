const ApiVersions = require('../../core/api/ApiVersions');

/**
 * Configure user routes for different API versions
 * Example of how to define versioned routes
 * 
 * @param {Express} app - Express application instance
 */
const configureUserRoutes = (app) => {
  // Define route handlers for different versions
  const routeDefinitions = {
    [ApiVersions.V1]: (router) => {
      // V1 user routes
      router.get('/users', (req, res) => {
        res.json({
          version: 'v1',
          users: [
            { id: 1, name: 'User 1', email: 'user1@example.com' }
          ]
        });
      });
      
      router.get('/users/:id', (req, res) => {
        res.json({
          version: 'v1',
          user: { id: req.params.id, name: 'User 1', email: 'user1@example.com' }
        });
      });
    },
    
    [ApiVersions.V2]: (router) => {
      // V2 user routes (with additional fields and different structure)
      router.get('/users', (req, res) => {
        res.json({
          version: 'v2',
          data: {
            users: [
              { 
                id: 1, 
                name: 'User 1', 
                email: 'user1@example.com',
                profile: { 
                  avatar: 'https://example.com/avatar.jpg',
                  bio: 'User bio'
                }
              }
            ],
            pagination: {
              total: 1,
              page: 1,
              limit: 10
            }
          }
        });
      });
      
      router.get('/users/:id', (req, res) => {
        res.json({
          version: 'v2',
          data: {
            user: { 
              id: parseInt(req.params.id), 
              name: 'User 1', 
              email: 'user1@example.com',
              profile: { 
                avatar: 'https://example.com/avatar.jpg',
                bio: 'User bio'
              },
              createdAt: '2023-01-01T00:00:00.000Z'
            }
          }
        });
      });
    }
  };
  
  return routeDefinitions;
};

module.exports = configureUserRoutes; 