const adminValidations = require('../../../../../src/modules/admin/validations/admin.validations');

describe('Admin Validations', () => {
  describe('validateBestProfessionQuery', () => {
    it('should validate valid date parameters', () => {
      // Arrange
      const data = {
        start: '2020-01-01',
        end: '2020-12-31'
      };
      
      // Act
      const result = adminValidations.validateBestProfessionQuery(data);
      
      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toEqual(data);
    });
    
    it('should return error for invalid start date', () => {
      // Arrange
      const data = {
        start: 'invalid-date',
        end: '2020-12-31'
      };
      
      // Act
      const result = adminValidations.validateBestProfessionQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('Start date must be a valid date format (yyyy-mm-dd)');
    });
    
    it('should return error for invalid end date', () => {
      // Arrange
      const data = {
        start: '2020-01-01',
        end: 'invalid-date'
      };
      
      // Act
      const result = adminValidations.validateBestProfessionQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('End date must be a valid date format (yyyy-mm-dd)');
    });
    
    it('should return error for missing start date', () => {
      // Arrange
      const data = {
        end: '2020-12-31'
      };
      
      // Act
      const result = adminValidations.validateBestProfessionQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('Start date is required. Please provide a valid start date (yyyy-mm-dd)');
    });
    
    it('should return error for missing end date', () => {
      // Arrange
      const data = {
        start: '2020-01-01'
      };
      
      // Act
      const result = adminValidations.validateBestProfessionQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('End date is required. Please provide a valid end date (yyyy-mm-dd)');
    });
  });
  
  describe('validateBestClientsQuery', () => {
    it('should validate valid date parameters with limit', () => {
      // Arrange
      const data = {
        start: '2020-01-01',
        end: '2020-12-31',
        limit: '5'
      };
      
      // Act
      const result = adminValidations.validateBestClientsQuery(data);
      
      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        start: '2020-01-01',
        end: '2020-12-31',
        limit: 5
      });
    });
    
    it('should use default limit when not provided', () => {
      // Arrange
      const data = {
        start: '2020-01-01',
        end: '2020-12-31'
      };
      
      // Act
      const result = adminValidations.validateBestClientsQuery(data);
      
      // Assert
      expect(result.success).toBe(true);
      expect(result.data.limit).toBe(2);
    });
    
    it('should return error for invalid limit', () => {
      // Arrange
      const data = {
        start: '2020-01-01',
        end: '2020-12-31',
        limit: 'invalid'
      };
      
      // Act
      const result = adminValidations.validateBestClientsQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('Limit must be a positive number');
    });
    
    it('should return error for negative limit', () => {
      // Arrange
      const data = {
        start: '2020-01-01',
        end: '2020-12-31',
        limit: '-5'
      };
      
      // Act
      const result = adminValidations.validateBestClientsQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('Limit must be a positive number');
    });
    
    it('should return error for missing start date even with valid limit', () => {
      // Arrange
      const data = {
        end: '2020-12-31',
        limit: '5'
      };
      
      // Act
      const result = adminValidations.validateBestClientsQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('Start date is required. Please provide a valid start date (yyyy-mm-dd)');
    });
    
    it('should return error for missing end date even with valid limit', () => {
      // Arrange
      const data = {
        start: '2020-01-01',
        limit: '5'
      };
      
      // Act
      const result = adminValidations.validateBestClientsQuery(data);
      
      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBe('End date is required. Please provide a valid end date (yyyy-mm-dd)');
    });
  });
}); 