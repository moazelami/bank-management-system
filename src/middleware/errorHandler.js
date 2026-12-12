/**
 * Centralized 500 error handler.
 * Renders error.ejs with a friendly message derived from ORA error codes.
 */
const { friendlyError } = require('../lib/utils');

module.exports = (error, req, res, next) => {
  console.error(error);
  const statusCode = error.statusCode || 500;
  res.status(statusCode).render('error', {
    title: 'Server error',
    active: '',
    statusCode,
    message: friendlyError(error)
  });
};