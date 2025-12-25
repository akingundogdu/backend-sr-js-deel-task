/**
 * Defines the available API versions for the application
 */
const ApiVersions = {
  V1: 'v1',
  V2: 'v2',
  LATEST: 'v1', // Define which version is considered the latest
  
  /**
   * Get available versions as an array
   * @returns {string[]} Array of available versions
   */
  getVersions() {
    return [this.V1, this.V2];
  },

  /**
   * Check if a version is valid
   * @param {string} version - Version to check
   * @returns {boolean} Whether the version is valid
   */
  isValidVersion(version) {
    return this.getVersions().includes(version);
  }
};

module.exports = ApiVersions; 