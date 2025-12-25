const { getProfile } = require('../../../src/middleware/getProfile');
const ResponseContract = require('../../../src/core/common/ResponseContract');

// Mock dependencies
jest.mock('../../../src/core/common/ResponseContract', () => {
  return {
    unauthorized: jest.fn().mockReturnValue({ status: 401, success: false, message: '', errors: null }),
    send: jest.fn()
  };
});

// Mock the DI container
jest.mock('../../../src/di', () => {
  return {
    profileController: {
      service: {
        findById: jest.fn()
      }
    }
  };
});

describe('getProfile Middleware', () => {
  let req;
  let res;
  let next;
  const di = require('../../../src/di');
  
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create mock request
    req = {
      get: jest.fn()
    };
    
    // Create mock response
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    
    // Create mock next function
    next = jest.fn();
  });
  
  it('should call next when profile is found', async () => {
    // Arrange
    const profileId = '1';
    const profile = { id: 1, firstName: 'Test', lastName: 'User' };
    
    req.get.mockReturnValue(profileId);
    di.profileController.service.findById.mockResolvedValue(profile);
    
    // Act
    await getProfile(req, res, next);
    
    // Assert
    expect(req.get).toHaveBeenCalledWith('profile_id');
    expect(di.profileController.service.findById).toHaveBeenCalledWith(profileId);
    expect(req.profile).toBe(profile);
    expect(next).toHaveBeenCalled();
    expect(ResponseContract.send).not.toHaveBeenCalled();
  });
  
  it('should return 401 when profile_id header is missing', async () => {
    // Arrange
    req.get.mockReturnValue(null);
    
    // Act
    await getProfile(req, res, next);
    
    // Assert
    expect(req.get).toHaveBeenCalledWith('profile_id');
    expect(di.profileController.service.findById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(ResponseContract.unauthorized).toHaveBeenCalledWith('Authentication required: Missing or invalid profile_id');
    expect(ResponseContract.send).toHaveBeenCalled();
  });
  
  it('should return 401 when profile_id is not numeric', async () => {
    // Arrange
    req.get.mockReturnValue('abc');
    
    // Act
    await getProfile(req, res, next);
    
    // Assert
    expect(req.get).toHaveBeenCalledWith('profile_id');
    expect(di.profileController.service.findById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(ResponseContract.unauthorized).toHaveBeenCalledWith('Authentication required: Missing or invalid profile_id');
    expect(ResponseContract.send).toHaveBeenCalled();
  });
  
  it('should return 401 when profile is not found', async () => {
    // Arrange
    const profileId = '1';
    req.get.mockReturnValue(profileId);
    di.profileController.service.findById.mockResolvedValue(null);
    
    // Act
    await getProfile(req, res, next);
    
    // Assert
    expect(req.get).toHaveBeenCalledWith('profile_id');
    expect(di.profileController.service.findById).toHaveBeenCalledWith(profileId);
    expect(next).not.toHaveBeenCalled();
    expect(ResponseContract.unauthorized).toHaveBeenCalledWith('Authentication failed: Profile not found');
    expect(ResponseContract.send).toHaveBeenCalled();
  });
  
  it('should handle service errors gracefully', async () => {
    // Arrange
    const profileId = '1';
    const errorMessage = 'Service error';
    req.get.mockReturnValue(profileId);
    di.profileController.service.findById.mockRejectedValue(new Error(errorMessage));
    
    // Act
    await getProfile(req, res, next);
    
    // Assert
    expect(req.get).toHaveBeenCalledWith('profile_id');
    expect(di.profileController.service.findById).toHaveBeenCalledWith(profileId);
    expect(next).not.toHaveBeenCalled();
    expect(ResponseContract.unauthorized).toHaveBeenCalledWith('Authentication failed: ' + errorMessage);
    expect(ResponseContract.send).toHaveBeenCalled();
  });
}); 