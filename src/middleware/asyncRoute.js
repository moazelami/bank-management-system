/**
 * Async route wrapper.
 * Wraps an async handler so errors are passed to Express error middleware
 * via next(err) instead of crashing the process.
 */
module.exports = (handler) => {
  return (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);
};