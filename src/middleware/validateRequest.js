/**
 * Middleware that validates request data using the controller's validate method
 * @param {Function} controllerMethod - The controller method reference
 * @param {String} source - The source of data to validate ('query', 'body', 'params')
 * @returns {Function} Express middleware function
 */
const validateRequest = (controllerMethod, source = 'query') => {
  const ResponseContract = require('../core/common/ResponseContract');
  
  return (req, res, next) => {
    // Get the controller from the route
    const controller = req.app.get('controllers')[req.route.path];
    if (!controller) {
      return next();
    }

    // If the controller doesn't have a validate method, skip validation
    if (typeof controller.validate !== 'function') {
      return next();
    }

    // Get method name from the controller method reference
    const methodName = controllerMethod.name;

    // Validate the request data
    const dataToValidate = req[source];
    const result = controller.validate(methodName, dataToValidate);

    if (!result.success) {
      return ResponseContract.send(
        res, 
        ResponseContract.badRequest(result.error)
      );
    }

    // Store the validated data in the request
    req.validated = req.validated || {};
    req.validated[source] = result.data;

    next();
  };
};

module.exports = validateRequest; 