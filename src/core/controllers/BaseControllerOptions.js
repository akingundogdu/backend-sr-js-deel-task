/**
 * Configuration options for the base controller
 * Allows enabling/disabling specific CRUD operations and setting role-based access
 */

/**
 * @typedef {Object} BaseControllerOptions
 * @property {boolean} enableFindAll - Enable the findAll method
 * @property {boolean} enableFindById - Enable the findById method
 * @property {boolean} enableCreate - Enable the create method
 * @property {boolean} enableUpdate - Enable the update method
 * @property {boolean} enableDelete - Enable the delete method
 * @property {string[]} [rolesForFindAll] - Roles that can access findAll (undefined = all authenticated users)
 * @property {string[]} [rolesForFindById] - Roles that can access findById (undefined = all authenticated users)
 * @property {string[]} [rolesForCreate] - Roles that can access create (undefined = all authenticated users)
 * @property {string[]} [rolesForUpdate] - Roles that can access update (undefined = all authenticated users)
 * @property {string[]} [rolesForDelete] - Roles that can access delete (undefined = all authenticated users)
 */

/**
 * Default options for the base controller (all methods enabled, no role restrictions)
 * @type {BaseControllerOptions}
 */
const DEFAULT_CONTROLLER_OPTIONS = {
  enableFindAll: true,
  enableFindById: true,
  enableCreate: true,
  enableUpdate: true,
  enableDelete: true,
  // By default, no role restrictions (undefined = all authenticated users)
  rolesForFindAll: undefined,
  rolesForFindById: undefined,
  rolesForCreate: undefined,
  rolesForUpdate: undefined,
  rolesForDelete: undefined
};

/**
 * Read-only controller options (only GET methods enabled)
 * @type {BaseControllerOptions}
 */
const READ_ONLY_CONTROLLER_OPTIONS = {
  enableFindAll: true,
  enableFindById: true,
  enableCreate: false,
  enableUpdate: false,
  enableDelete: false
};

/**
 * Admin-only controller options (all methods enabled, but only for admin role)
 * @type {BaseControllerOptions}
 */
const ADMIN_ONLY_CONTROLLER_OPTIONS = {
  enableFindAll: true,
  enableFindById: true,
  enableCreate: true,
  enableUpdate: true,
  enableDelete: true,
  rolesForFindAll: ['admin'],
  rolesForFindById: ['admin'],
  rolesForCreate: ['admin'],
  rolesForUpdate: ['admin'],
  rolesForDelete: ['admin']
};

module.exports = {
  DEFAULT_CONTROLLER_OPTIONS,
  READ_ONLY_CONTROLLER_OPTIONS,
  ADMIN_ONLY_CONTROLLER_OPTIONS
}; 