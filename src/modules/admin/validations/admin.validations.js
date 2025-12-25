const { z } = require('zod');

/**
 * Validation schemas for admin routes
 */
const validations = {
  /**
   * Validates query parameters for the best profession route
   * @param {Object} data - Query parameters
   * @returns {Object} Validation result
   */
  validateBestProfessionQuery: (data) => {
    const schema = z.object({
      start: z.string({
        required_error: "Start date is required. Please provide a valid start date (yyyy-mm-dd)"
      })
        .refine(val => !isNaN(new Date(val).getTime()), {
          message: 'Start date must be a valid date format (yyyy-mm-dd)'
        }),
      end: z.string({
        required_error: "End date is required. Please provide a valid end date (yyyy-mm-dd)"
      })
        .refine(val => !isNaN(new Date(val).getTime()), {
          message: 'End date must be a valid date format (yyyy-mm-dd)'
        })
    });
    
    return performValidation(schema, data);
  },
  
  /**
   * Validates query parameters for the best clients route
   * @param {Object} data - Query parameters
   * @returns {Object} Validation result
   */
  validateBestClientsQuery: (data) => {
    const schema = z.object({
      start: z.string({
        required_error: "Start date is required. Please provide a valid start date (yyyy-mm-dd)"
      })
        .refine(val => !isNaN(new Date(val).getTime()), {
          message: 'Start date must be a valid date format (yyyy-mm-dd)'
        }),
      end: z.string({
        required_error: "End date is required. Please provide a valid end date (yyyy-mm-dd)"
      })
        .refine(val => !isNaN(new Date(val).getTime()), {
          message: 'End date must be a valid date format (yyyy-mm-dd)'
        }),
      limit: z.string().optional()
        .transform(val => val === undefined ? 2 : parseInt(val))
        .refine(val => !isNaN(val) && val > 0, {
          message: 'Limit must be a positive number'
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