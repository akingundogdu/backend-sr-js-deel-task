const BaseRepository = require('../../../../src/core/repositories/BaseRepository');

describe('BaseRepository', () => {
  let repository;
  let mockModel;
  let mockSequelize;
  let mockTransaction;
  let mockRecord;
  
  beforeEach(() => {
    // Mock the record returned by findByPk
    mockRecord = {
      id: 1,
      name: 'Test',
      update: jest.fn().mockImplementation(async (data) => {
        return { ...mockRecord, ...data };
      }),
      destroy: jest.fn().mockResolvedValue(true)
    };
    
    // Create mock model with all required methods
    mockModel = {
      findByPk: jest.fn().mockResolvedValue(mockRecord),
      findAll: jest.fn().mockResolvedValue([mockRecord]),
      create: jest.fn().mockImplementation(async (data) => {
        return { id: 1, ...data };
      })
    };
    
    // Create mock transaction
    mockTransaction = { commit: jest.fn(), rollback: jest.fn() };
    
    // Create mock Sequelize instance
    mockSequelize = {
      transaction: jest.fn().mockResolvedValue(mockTransaction)
    };
    
    // Initialize repository with mocks
    repository = new BaseRepository(mockModel, mockSequelize);
  });
  
  afterEach(() => {
    jest.clearAllMocks();
  });
  
  describe('constructor', () => {
    it('should initialize with model and sequelize', () => {
      expect(repository.model).toBe(mockModel);
      expect(repository.sequelize).toBe(mockSequelize);
    });
  });
  
  describe('beginTransaction', () => {
    it('should return a transaction from sequelize', async () => {
      const result = await repository.beginTransaction();
      
      expect(mockSequelize.transaction).toHaveBeenCalled();
      expect(result).toBe(mockTransaction);
    });
  });
  
  describe('findById', () => {
    it('should call findByPk with correct id', async () => {
      const id = 1;
      const result = await repository.findById(id);
      
      expect(mockModel.findByPk).toHaveBeenCalledWith(id, {});
      expect(result).toBe(mockRecord);
    });
    
    it('should pass options to findByPk', async () => {
      const id = 1;
      const options = { transaction: mockTransaction };
      
      await repository.findById(id, options);
      
      expect(mockModel.findByPk).toHaveBeenCalledWith(id, options);
    });
    
    it('should return null when record not found', async () => {
      mockModel.findByPk.mockResolvedValue(null);
      
      const result = await repository.findById(999);
      
      expect(result).toBeNull();
    });
  });
  
  describe('findAll', () => {
    it('should call findAll with empty criteria by default', async () => {
      const result = await repository.findAll();
      
      expect(mockModel.findAll).toHaveBeenCalledWith({
        where: {}
      });
      expect(result).toEqual([mockRecord]);
    });
    
    it('should call findAll with provided criteria and options', async () => {
      const criteria = { status: 'active' };
      const options = { 
        transaction: mockTransaction,
        order: [['createdAt', 'DESC']]
      };
      
      await repository.findAll(criteria, options);
      
      expect(mockModel.findAll).toHaveBeenCalledWith({
        where: criteria,
        order: [['createdAt', 'DESC']],
        transaction: mockTransaction
      });
    });
  });
  
  describe('create', () => {
    it('should call create with provided data', async () => {
      const data = { name: 'New Record' };
      
      const result = await repository.create(data);
      
      expect(mockModel.create).toHaveBeenCalledWith(data, {});
      expect(result).toEqual({ id: 1, name: 'New Record' });
    });
    
    it('should pass options to create', async () => {
      const data = { name: 'New Record' };
      const options = { transaction: mockTransaction };
      
      await repository.create(data, options);
      
      expect(mockModel.create).toHaveBeenCalledWith(data, options);
    });
  });
  
  describe('update', () => {
    it('should find record and update it with provided data', async () => {
      const id = 1;
      const data = { name: 'Updated' };
      
      const result = await repository.update(id, data);
      
      expect(mockModel.findByPk).toHaveBeenCalledWith(id, {});
      expect(mockRecord.update).toHaveBeenCalledWith(data, {});
      expect(result).toEqual({ ...mockRecord, ...data });
    });
    
    it('should return null if record not found', async () => {
      mockModel.findByPk.mockResolvedValue(null);
      
      const result = await repository.update(999, { name: 'Updated' });
      
      expect(result).toBeNull();
      expect(mockRecord.update).not.toHaveBeenCalled();
    });
    
    it('should pass options to findByPk and update', async () => {
      const id = 1;
      const data = { name: 'Updated' };
      const options = { transaction: mockTransaction };
      
      await repository.update(id, data, options);
      
      expect(mockModel.findByPk).toHaveBeenCalledWith(id, options);
      expect(mockRecord.update).toHaveBeenCalledWith(data, options);
    });
  });
  
  describe('delete', () => {
    it('should find record and destroy it', async () => {
      const id = 1;
      
      const result = await repository.delete(id);
      
      expect(mockModel.findByPk).toHaveBeenCalledWith(id, {});
      expect(mockRecord.destroy).toHaveBeenCalledWith({});
      expect(result).toBe(true);
    });
    
    it('should return false if record not found', async () => {
      mockModel.findByPk.mockResolvedValue(null);
      
      const result = await repository.delete(999);
      
      expect(result).toBe(false);
      expect(mockRecord.destroy).not.toHaveBeenCalled();
    });
    
    it('should pass options to findByPk and destroy', async () => {
      const id = 1;
      const options = { transaction: mockTransaction };
      
      await repository.delete(id, options);
      
      expect(mockModel.findByPk).toHaveBeenCalledWith(id, options);
      expect(mockRecord.destroy).toHaveBeenCalledWith(options);
    });
  });
}); 