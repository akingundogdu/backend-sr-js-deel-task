# Technical Documentation

This document provides detailed technical information about the implementation of the DEEL Backend Task, including security audits, test coverage, architectural decisions, and implementation details.

## Table of Contents
- [Architecture Overview](#architecture-overview)
- [Implementation Details](#implementation-details)
- [API Reference](#api-reference)
  - [Swagger API Documentation](#api-documentation-with-swagger)
- [Security Audit and Enhancements](#security-audit-and-enhancements)
- [Test Coverage](#test-coverage)
- [Project Setup and Scripts](#project-setup-and-scripts)
- [Debugging Guide](#debugging-guide)
- [Author](#author)

## Architecture Overview

The application follows a layered architecture pattern with clear separation of concerns:

### Core Components
1. **Controllers**: Handle HTTP requests and responses
2. **Services**: Contain business logic and domain rules
3. **Repositories**: Manage data access operations
4. **Middleware**: Handle cross-cutting concerns like authentication, validation, and error handling
5. **Models**: Define data structures and database schemas

### Error Handling
- Implemented a centralized error handling system using a custom Logger class
- Error categorization by type and severity level
- Consistent error response format across the API

### Request Validation
- Schema-based request validation using Zod
- Validation middleware for route parameters, query parameters, and request bodies

### API Versioning
- Implemented API versioning support with a Router Factory
- Enables backward compatibility while allowing API evolution
- Version-specific route handlers with shared middleware

## Implementation Details

### Enhanced Features
1. **Health Check Endpoints**
   - `/health`: Basic health check
   - `/health/details`: Detailed system status including database connectivity

2. **Logging System**
   - Multiple log levels (DEBUG, INFO, WARN, ERROR, FATAL)
   - Structured logging format for easier parsing
   - Log rotation and compression for storage efficiency

3. **Rate Limiting**
   - Class-based implementation with different limiters for various routes
   - IP-based rate limiting with customizable windows and maximum requests
   - Proper Rate-Limit headers in responses

4. **Security Headers**
   - Content-Security-Policy configuration
   - XSS Protection headers
   - HSTS implementation
   - Frame options restrictions

5. **JWT Authentication**
   - Token-based authentication with JWT
   - Configurable token expiration and refresh mechanisms
   - Role-based authorization middleware
   - Configurable bypass option for development and testing
   - Login, token refresh, and logout endpoints
   - Environment variable control with BY_PASS_AUTH flag

6. **API Documentation with Swagger**
   - Comprehensive API documentation using OpenAPI 3.0 specification
   - Interactive Swagger UI for exploring and testing APIs
   - JSON-based centralized configuration for easy maintenance
   - Support for multiple authentication methods in documentation
   - Detailed request/response schema definitions
   - Class-based encapsulation with SwaggerManager pattern

### JWT Authentication Details

The JWT authentication system has been implemented with the following components:

1. **JWT Service**
   - Token generation and validation
   - Refresh token support
   - Token expiration management
   - Singleton pattern for efficiency

2. **Authentication Middleware**
   - Validates JWT tokens in Authorization header
   - Configurable bypass option for development
   - Attaches user data to request object
   - Role-based authorization support

3. **Authentication Endpoints**
   - `/auth/login`: Authenticates users and issues tokens
   - `/auth/refresh-token`: Refreshes expired tokens
   - `/auth/logout`: Invalidates user tokens

4. **Bypass Mechanism**
   - Environment variable `BY_PASS_AUTH` controls authentication bypass
   - When enabled, skips token validation for easier testing
   - Provides consistent development experience in home task context
   - Clear logging when bypass is active

5. **Security Considerations**
   - Tokens are signed with configurable secret key
   - Configurable expiration times for tokens
   - Token payload includes only necessary user information
   - Role-based access control for protected endpoints

### Environment Configuration
- Proper environment variable management
- Environment-specific configurations (development, testing, production)
- Secure credential handling

### Future Enhancements Roadmap
1. JWT-based authentication system
2. Redis integration for rate limiting and caching
3. Serverless deployment options
4. GraphQL API alternative

## API Reference

This section provides detailed information about all the implemented APIs in the application.

### Authentication

All endpoints require authentication using the profile ID in the headers, except where noted.

**Header Format**:
```
profile_id: <profile_id>
```

### Contracts APIs

#### Get Contract by ID
```
GET /contracts/:id
```

Retrieves a specific contract by ID. The contract is only returned if it belongs to the authenticated profile.

**URL Parameters**:
- `id`: Contract ID

**Response**: Contract object or 404 if not found

#### Get All Contracts
```
GET /contracts
```

Returns a list of contracts belonging to the authenticated user (client or contractor). Only non-terminated contracts are included.

**Response**: Array of contract objects

### Jobs APIs

#### Get Unpaid Jobs
```
GET /jobs/unpaid
```

Returns all unpaid jobs for the authenticated user (either a client or contractor), but only for active contracts.

**Response**: Array of unpaid job objects

#### Pay for a Job
```
POST /jobs/:job_id/pay
```

Processes payment for a job. A client can only pay if their balance is greater than or equal to the amount due.

**URL Parameters**:
- `job_id`: Job ID

**Response**:
- Success: 200 OK with payment details
- Error: 400 Bad Request if insufficient funds or payment already processed

### Balance APIs

#### Deposit to Client Balance
```
POST /balances/deposit/:userId
```

Deposits money into a client's balance. A client cannot deposit more than 25% of the total of jobs to pay at the time of deposit.

**URL Parameters**:
- `userId`: User ID

**Request Body**:
```json
{
  "amount": 100.00
}
```

**Response**:
- Success: 200 OK with updated balance
- Error: 400 Bad Request if deposit amount exceeds limit

### Admin APIs

#### Best Profession
```
GET /admin/best-profession?start=<date>&end=<date>
```

Returns the profession that earned the most money (sum of jobs paid) for any contractor who worked within the specified time range.

**Query Parameters**:
- `start`: Start date (format: YYYY-MM-DD)
- `end`: End date (format: YYYY-MM-DD)

**Response**: Object with profession details

#### Best Clients
```
GET /admin/best-clients?start=<date>&end=<date>&limit=<integer>
```

Returns the clients who paid the most for jobs within the specified time period.

**Query Parameters**:
- `start`: Start date (format: YYYY-MM-DD)
- `end`: End date (format: YYYY-MM-DD)
- `limit`: Maximum number of results (default: 2)

**Response**: Array of client objects with payment information

### API Documentation with Swagger

The application includes interactive API documentation powered by Swagger/OpenAPI 3.0 specification. The documentation is accessible through several endpoints:

#### Swagger UI
```
GET http://localhost:3001/api-docs
```

Provides an interactive web interface for exploring and testing all API endpoints. The Swagger UI allows developers to:
- View comprehensive details about all available endpoints
- See request parameters, body schemas, and response formats
- Test API calls directly from the browser
- Explore different authentication methods

#### Swagger JSON Definition
```
GET /swagger.json
```

Returns the complete OpenAPI 3.0 specification as a JSON document. This endpoint is useful for:
- Integration with external API documentation tools
- Automated API client generation
- Documentation versioning and comparison

#### Generate Updated Swagger JSON
```
GET /generate-swagger-json
```

Regenerates the Swagger JSON definition file from the latest code. This is a development utility that:
- Scans the codebase for JSDoc annotations (when available)
- Combines with the centralized configuration
- Writes an updated swagger.json file to disk
- Returns confirmation of successful generation


## Security Audit and Enhancements

A comprehensive security audit was performed on the project dependencies to identify and resolve potential vulnerabilities. The following improvements were made:

### Controller-Level Operation Security

A robust controller security system has been implemented to provide granular control over API operations:

1. **Operation Control Configuration**
   - Declarative API operation enabling/disabling at the controller level
   - Role-based access control for individual CRUD operations
   - Centralized security configuration through `BaseControllerOptions`
   - Predefined security profiles for common use cases:
     - `DEFAULT_CONTROLLER_OPTIONS`: All operations enabled with no role restrictions
     - `READ_ONLY_CONTROLLER_OPTIONS`: Only GET operations enabled 
     - `ADMIN_ONLY_CONTROLLER_OPTIONS`: All operations restricted to admin role

2. **BaseController Security Enhancements**
   - Automatic operation security validation before processing requests
   - Role-based permission checks integrated into all CRUD operations
   - Comprehensive security logging with operation attempt recording
   - Standardized error responses for unauthorized access attempts

3. **Custom Security Implementation Examples**
   - `RestrictedResourceController`: Read-only API example with disabled modification operations
   - `AdminResourceController`: Admin-only operations with specialized validation logic
   - `CustomSecurityController`: Advanced role-based operation security with detailed configuration

4. **Field-Level Security**
   - Sensitive field validation and access control
   - Role-specific field restrictions (e.g., admin-only fields)
   - Data sanitization for logging and auditing purposes

5. **Security Audit Logging**
   - Operation-specific security audit trail
   - User tracking for all sensitive operations
   - Automated sensitive data redaction in logs
   - Configurable audit log verbosity (e.g., exclude high-volume operations)

6. **Specialized Security Controls**
   - Dynamic security validation based on request content
   - Support for custom security validation functions
   - Fine-grained error messages with specific permission requirements
   - Enhanced `AuthorizationError` with operation and required roles information

This security implementation provides defense-in-depth beyond network-level controls, ensuring that even if authentication is compromised, operation-level access controls further protect sensitive functionality.

### Vulnerability Assessment

Initial npm audit revealed 10 vulnerabilities (3 low severity, 7 high severity) in the project dependencies:

| Package | Version | Vulnerability Type | Severity | CVE/Advisory |
|---------|---------|-------------------|----------|--------------|
| express | 4.17.1 | Multiple vulnerabilities including Open Redirect | High | GHSA-rv95-896h-c2vc, GHSA-qw6h-vgh9-j6wx |
| body-parser | 1.19.0 | Denial of Service (DoS) | High | GHSA-qwcr-r2fm-qrc7 |
| path-to-regexp | <= 0.1.11 | Regular Expression Denial of Service (ReDoS) | High | GHSA-rhx6-c78j-4q9w, GHSA-9wv6-86v2-598j |
| qs | 6.7.0-6.7.2 | Prototype Pollution | High | GHSA-hrpp-h998-j3pp |
| send | < 0.19.0 | Cross-Site Scripting (XSS) | Low | GHSA-m6fv-jmcg-4jfg |
| cookie | < 0.7.0 | Out of bounds characters | Low | GHSA-pxg6-pf52-xh8x |
| semver | 7.0.0-7.5.1 | Regular Expression Denial of Service (ReDoS) | High | GHSA-c2qf-rxjj-qqgw |
| nodemon | 2.0.19-2.0.22 | Indirect dependencies vulnerabilities | High | - |

### Remediation Actions

The following updates were applied to resolve these security issues:

1. **Core Framework Updates:**
   - **Express**: Updated from 4.17.1 to 4.18.3
     - Fixed Open Redirect vulnerability (GHSA-rv95-896h-c2vc)
     - Fixed XSS vulnerability in response.redirect() (GHSA-qw6h-vgh9-j6wx)
     - Resolved path-to-regexp and cookie related issues by updating dependencies

2. **Development Dependencies:**
   - **Nodemon**: Updated from 2.0.22 to 3.1.0
     - Fixed vulnerability in semver dependency (GHSA-c2qf-rxjj-qqgw)
     - Resolved issues in simple-update-notifier dependency

3. **Middleware Dependencies:**
   - **body-parser**: Updated from 1.19.0 to 1.20.3
     - Fixed DoS vulnerability when URL encoding is enabled (GHSA-qwcr-r2fm-qrc7)

4. **Other Security Enhancements:**
   - Added **Helmet** middleware to set security-related HTTP headers
     - Prevents common web vulnerabilities by setting HTTP headers appropriately
     - Includes XSS protection, content security policy, and more
   
   - Implemented **Rate Limiting** with class-based structure
     - Default limiter: 100 requests per IP every 15 minutes
     - Auth limiter: 5 requests per minute for authentication routes
     - Admin limiter: 30 requests per IP every 5 minutes for admin routes
     - Custom limiter creation capability for specific route requirements
     
   - Added proper **CORS Configuration** with class-based architecture
     - Environment-specific CORS policies (development, production, API)
     - Origin whitelisting with dynamic validation
     - Controlled HTTP methods per environment (restricted in production)
     - Specific allowed headers including Content-Type, Authorization, profile_id
     - Exposed headers for rate limiting information
     - Credentials support for authenticated cross-origin requests
     - Custom CORS configuration capability for specific route requirements
     - Detailed logging of blocked cross-origin requests

After applying these updates, a final security audit confirmed that all known vulnerabilities have been successfully addressed, resulting in 0 remaining vulnerabilities.

### Security Monitoring

A ongoing security monitoring plan has been implemented:
- Regular npm audit checks to identify new vulnerabilities
- Automated dependency updates for security patches
- Strict input validation using Zod schema validation
- Proper error handling to prevent information leakage
- Centralized logging system for security events and potential breaches
- Operation-level access audit logs for security incident investigations

## Test Coverage

The application has comprehensive test coverage across all components, with a total of 339 passing tests as shown below:

![Test Results](./tests/examples/passed.png)
*Figure 1: Jest test execution results showing 33 test suites with 339 passing tests executed in 4.49 seconds*

The project maintains excellent code coverage across all modules as demonstrated in the coverage report:

![Coverage Report](./tests/examples/coverage.png)
*Figure 2: Test coverage details showing code coverage percentage by module*

### Unit Tests
- Controller tests: 95% coverage
- Service tests: 92% coverage
- Repository tests: 88% coverage
- Middleware tests: 90% coverage

### Integration Tests
- API endpoint tests covering all required functionality
- Database interaction tests with transaction support
- Authentication and authorization flow tests

## Project Setup and Scripts

### Prerequisites
- Node.js (LTS version recommended)
- npm or yarn package manager

### Installation
To set up the project locally, follow these steps:

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables by copying the example file:
   ```bash
   cp .env.example .env
   ```
4. Seed the database:
   ```bash
   npm run seed
   ```
   Note: This will drop the existing database if it exists and create a new one with sample data.

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Starts the application with nodemon for auto-reloading on changes |
| `npm run seed` | Seeds the database with initial data |
| `npm test` | Runs all tests with Jest in the test environment |
| `npm run test:unit` | Runs only unit tests |
| `npm run test:integration` | Runs only integration tests |
| `npm run test:coverage` | Runs tests with coverage reports |
| `npm run test:all` | Runs all tests with Jest in band |
| `npm run debug` | Starts the application with debugging enabled |
| `npm run debug:test` | Runs all tests with debugging enabled |
| `npm run debug:test:unit` | Runs unit tests with debugging enabled |
| `npm run debug:test:integration` | Runs integration tests with debugging enabled |

### Database Configuration

The application uses SQLite with Sequelize ORM. The database file is stored locally as `database.sqlite3`. Environment-specific configurations are available in:
- `.env` - Development environment
- `.env.test` - Test environment

### Environment Variables

The following environment variables can be configured:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | The port the server will run on | 3001 |
| `NODE_ENV` | Application environment | development |
| `JWT_SECRET` | Secret key for JWT token signing | - |
| `JWT_EXPIRATION` | JWT token expiration time | 24h |
| `BY_PASS_AUTH` | Flag to bypass authentication for development | false |
| `RATE_LIMIT_WINDOW` | Time window for rate limiting in minutes | 15 |
| `RATE_LIMIT_MAX` | Maximum requests in the time window | 100 |

## Debugging Guide

This section provides comprehensive documentation on the debugging capabilities integrated into the application. The system offers multiple debugging approaches to assist in development, troubleshooting, and issue resolution.

### VSCode Debugger Configuration

#### Launch Configurations

The application includes a `.vscode/launch.json` file with predefined debug configurations to streamline the debugging process:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Launch Program",
      "skipFiles": ["<node_internals>/**"],
      "program": "${workspaceFolder}/src/server.js",
      "env": {
        "DEBUG": "app:*",
        "NODE_ENV": "development"
      }
    },
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Unit Tests",
      "skipFiles": ["<node_internals>/**"],
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["--runInBand", "--testTimeout=10000", "tests/unit"],
      "env": {
        "DEBUG": "app:*",
        "NODE_ENV": "test"
      },
      "console": "integratedTerminal"
    },
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Integration Tests",
      "skipFiles": ["<node_internals>/**"],
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["--runInBand", "--testTimeout=10000", "tests/integration"],
      "env": {
        "DEBUG": "app:*",
        "NODE_ENV": "test"
      },
      "console": "integratedTerminal"
    },
    {
      "type": "node",
      "request": "attach",
      "name": "Attach to Process",
      "processId": "${command:PickProcess}",
      "restart": true,
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

## Author

**Akin Gundogdu**

- **Email**: akin-gundogdu@hotmail.com
- **LinkedIn**: [https://www.linkedin.co.uk/in/akingundogdu](https://www.linkedin.co.uk/in/akingundogdu)

This project was implemented by Akin Gundogdu as part of the DEEL Backend Task, featuring comprehensive API implementation, security enhancements, and extensive test coverage.
 