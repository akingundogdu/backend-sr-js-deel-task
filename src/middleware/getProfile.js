const ResponseContract = require('../core/common/ResponseContract');
const di = require('../di');

/**
 * Middleware to get and attach the user profile to the request object
 * Uses ProfileService from DI container
 */
const getProfile = async (req, res, next) => {
    // Just want to mention that in the real world scenario, the profile_id should not be sent in the header, 
    // instead, the profile_id should be sent in JWT and we should use the JWT to get the profile_id
    // For now, we are using the header to get the profile_id
    // just because this is the home task
    const profileId = req.get('profile_id');
    
    // Check if profile_id is missing or non-numeric
    if (!profileId || isNaN(parseInt(profileId))) {
        return ResponseContract.send(
            res, 
            ResponseContract.unauthorized('Authentication required: Missing or invalid profile_id')
        );
    }
    
    try {
        // Get profile using service from DI container
        const profile = await di.profileController.service.findById(profileId);
        
        if (!profile) {
            return ResponseContract.send(
                res, 
                ResponseContract.unauthorized('Authentication failed: Profile not found')
            );
        }
        
        req.profile = profile;
        next();
    } catch (error) {
        return ResponseContract.send(
            res,
            ResponseContract.unauthorized('Authentication failed: ' + error.message)
        );
    }
}

module.exports = { getProfile };