const { z } = require('zod');

/**
 * Validation schemas for profile routes
 */
const validations = {
  /**
   * Validates parameters for the depositMoney route
   * @param {Object} data - Request body
   * @returns {Object} Validation result
   */
  validateDepositMoney: (data) => {
    const schema = z.object({
      amount: z.number()
        .or(z.string().transform(val => Number(val)))
        .refine(val => !isNaN(val), {
          message: 'Amount must be a number'
        })
        .refine(val => val > 0, {
          message: 'Amount must be greater than 0'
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