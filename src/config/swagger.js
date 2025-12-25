const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const fs = require('fs');
const path = require('path');

/**
 * Management class for Swagger API documentation
 * Provides all the functions needed for loading, configuring and serving API documentation
 */
class SwaggerManager {
  /**
   * Initialize the SwaggerManager class
   */
  constructor() {
    // Create the Swagger specification
    this.swaggerSpec = this._createSwaggerSpec();
  }

  /**
   * Load Swagger definitions from JSON file or JSDoc comments
   * @returns {Object} Swagger definition
   * @private
   */
  _loadSwaggerDefinition() {
    try {
      // First check if the JSON file exists
      const swaggerJsonPath = path.join(__dirname, 'swagger.json');
      
      if (fs.existsSync(swaggerJsonPath)) {
        // If JSON file exists, use it
        console.log('Loading Swagger definition from JSON file');
        return JSON.parse(fs.readFileSync(swaggerJsonPath, 'utf8'));
      } else {
        // Otherwise use JSDoc comments
        console.log('No Swagger JSON file found, using JSDoc comments');
        return swaggerJsdoc(this._getSwaggerOptions()).definition;
      }
    } catch (error) {
      console.error('Error loading Swagger definition:', error);
      return this._getSwaggerOptions().definition;
    }
  }

  /**
   * Returns JSDoc-based Swagger options
   * @returns {Object} Swagger options
   * @private
   */
  _getSwaggerOptions() {
    return {
      definition: {
        openapi: '3.0.0',
        info: {
          title: 'DEEL API Documentation',
          version: '1.0.0',
          description: 'API documentation for the DEEL project',
          contact: {
            name: 'API Support',
            url: 'https://deel.com',
            email: 'support@deel.com',
          },
        },
        servers: [
          {
            url: 'http://localhost:3001',
            description: 'Development server',
          },
        ],
        tags: [
          {
            name: 'Auth',
            description: 'Authentication endpoints',
          },
          {
            name: 'Profiles',
            description: 'Profile management endpoints',
          },
          {
            name: 'Contracts',
            description: 'Contract management endpoints',
          },
          {
            name: 'Jobs',
            description: 'Job management endpoints',
          },
          {
            name: 'Admin',
            description: 'Administration endpoints',
          },
          {
            name: 'Health',
            description: 'API health check',
          },
          {
            name: 'Users',
            description: 'User management endpoints',
          },
        ],
        components: {
          securitySchemes: {
            BearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
        },
      },
      // Path to the API docs (use glob pattern to include all route files)
      apis: [
        './src/modules/**/routes/*.js',
        './src/routes/**/*.js',
        './src/models/*.js',
        './src/app.js',
        './src/server.js'
      ],
    };
  }

  /**
   * Creates Swagger specification
   * @returns {Object} Swagger specification
   * @private
   */
  _createSwaggerSpec() {
    // Load the central JSON definition
    const definition = this._loadSwaggerDefinition();
    
    // Add API paths from JSDoc comments
    const options = this._getSwaggerOptions();
    options.definition = definition;
    
    return swaggerJsdoc(options);
  }

  /**
   * Adds Swagger documentation to Express application
   * @param {Express} app - Express application
   * @returns {void}
   */
  configure(app) {
    // Serve Swagger documentation
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(this.swaggerSpec, {
      explorer: true,
      customCss: '.swagger-ui .topbar { display: none }',
    }));

    // Serve Swagger specification as JSON
    app.get('/swagger.json', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(this.swaggerSpec);
    });

    // Endpoint to generate Swagger JSON file (for development)
    app.get('/generate-swagger-json', (req, res) => {
      const options = this._getSwaggerOptions();
      const fullSpec = swaggerJsdoc(options);
      
      const filePath = path.join(__dirname, 'swagger.json');
      fs.writeFileSync(filePath, JSON.stringify(fullSpec, null, 2));
      
      res.json({ message: 'Swagger JSON file generated successfully', path: filePath });
    });

    console.log('Swagger documentation initialized at /api-docs');
  }

  /**
   * Returns Swagger specification
   * @returns {Object} Swagger specification
   */
  getSwaggerSpec() {
    return this.swaggerSpec;
  }
}

// Create singleton instance
const swaggerManager = new SwaggerManager();

module.exports = {
  SwaggerManager,
  swaggerManager,
  configureSwagger: (app) => swaggerManager.configure(app),
}; 