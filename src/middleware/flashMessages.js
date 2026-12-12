/**
 * Flash messages from query params.
 * Extracts success/error from req.query and stores in res.locals,
 * matching the behavior of the inline middleware in root app.js.
 */
module.exports = (req, res, next) => {
  res.locals.success = req.query.success || null;
  res.locals.error = req.query.error || null;
  next();
};