const { z } = require('zod');

/**
 * Validation schemas for contract routes
 */
const validations = {
  /**
   * Validates parameters for the getContractById route
   * @param {Object} data - Route params
   * @returns {Object} Validation result
   */
  validateGetContractById: (data) => {
    const schema = z.object({
      id: z.string()
        .transform(val => Number(val))
        .refine(val => !isNaN(val) && val > 0, {
          message: 'Contract ID must be a positive number'
        })
    });
    
    return performValidation(schema, data);
  }
};

/**
 * Helper function to perform validation with a schema
 * @param {Object} schema - Zod schema
 * @param {Object} data - Data to validate
 * @returns {Object} Validation result
 */
function performValidation(schema, data) {
  const result = schema.safeParse(data);
  
  if (!result.success) {
    return { 
      success: false, 
      error: result.error.issues[0].message
    };
  }
  
  return { success: true, data: result.data };
}

module.exports = validations; 