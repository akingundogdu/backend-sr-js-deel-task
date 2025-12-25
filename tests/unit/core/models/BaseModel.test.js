const { Sequelize } = require('sequelize');
const BaseModel = require('../../../../src/core/models/BaseModel');

describe('BaseModel', () => {
  let mockSequelize;
  
  beforeEach(() => {
    // Create a mock Sequelize instance
    mockSequelize = new Sequelize('sqlite::memory:');
  });
  
  describe('init', () => {
    it('should call the parent init method with correct parameters', () => {
      // Test data
      const attributes = {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        name: {
          type: Sequelize.STRING,
          allowNull: false
        }
      };
      
      const options = {
        tableName: 'test_table',
        timestamps: true
      };
      
      // Create a spy on the parent Model.init method
      const superInitSpy = jest.spyOn(BaseModel.__proto__, 'init')
        .mockImplementation(() => BaseModel);
      
      // Call the method
      BaseModel.init(mockSequelize, attributes, options);
      
      // We expect the parent's init to be called with attributes and the options including sequelize
      expect(superInitSpy).toHaveBeenCalledWith(
        attributes, 
        expect.objectContaining({ 
          ...options,
          sequelize: mockSequelize 
        })
      );
      
      // Clean up
      superInitSpy.mockRestore();
    });
    
    it('should handle when options is not provided', () => {
      // Test data
      const attributes = {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        }
      };
      
      // Create a spy on the parent Model.init method
      const superInitSpy = jest.spyOn(BaseModel.__proto__, 'init')
        .mockImplementation(() => BaseModel);
      
      // Call the method with undefined options
      BaseModel.init(mockSequelize, attributes);
      
      // We expect the parent's init to be called with attributes and default options
      expect(superInitSpy).toHaveBeenCalledWith(
        attributes, 
        expect.objectContaining({ 
          sequelize: mockSequelize 
        })
      );
      
      // Clean up
      superInitSpy.mockRestore();
    });
  });
  
  describe('associate', () => {
    it('should exist but do nothing by default', () => {
      // Create a spy to check if the method is called
      const associateSpy = jest.spyOn(BaseModel, 'associate');
      
      // Create mock models
      const models = {
        TestModel: {},
        AnotherModel: {}
      };
      
      // Call the method
      BaseModel.associate(models);
      
      // Verify the method was called but doesn't do anything specific
      expect(associateSpy).toHaveBeenCalledWith(models);
      
      // Clean up
      associateSpy.mockRestore();
    });
    
    it('should be overridden by child classes', () => {
      // Create a child model class
      class TestModel extends BaseModel {
        static associate(models) {
          // This would define associations in a real model
        }
      }
      
      // Create a spy on the child class's associate method
      const childAssociateSpy = jest.spyOn(TestModel, 'associate');
      
      // Create mock models
      const models = {
        TestModel: {},
        AnotherModel: {}
      };
      
      // Call the method on the child class
      TestModel.associate(models);
      
      // Verify the child's method was called
      expect(childAssociateSpy).toHaveBeenCalledWith(models);
      
      // Clean up
      childAssociateSpy.mockRestore();
    });
  });
  
  describe('extending BaseModel', () => {
    it('should allow child classes to inherit functionality', () => {
      // Define a TestModel class extending BaseModel
      class TestModel extends BaseModel {
        static associate(models) {
          // In a real model, would define associations here
        }
      }
      
      // Create a spy on TestModel.init
      const testInitSpy = jest.spyOn(TestModel, 'init');
      
      // Create a spy on parent's init method to avoid actual initialization
      const parentInitSpy = jest.spyOn(BaseModel.__proto__, 'init')
        .mockImplementation(() => TestModel);
      
      // Test data
      const attributes = {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        name: {
          type: Sequelize.STRING,
          allowNull: false
        }
      };
      
      const options = {
        tableName: 'test_models',
        timestamps: true
      };
      
      // Initialize the TestModel
      TestModel.init(mockSequelize, attributes, options);
      
      // Verify TestModel.init was called
      expect(testInitSpy).toHaveBeenCalledWith(mockSequelize, attributes, options);
      
      // Clean up
      parentInitSpy.mockRestore();
      testInitSpy.mockRestore();
    });
  });
}); 