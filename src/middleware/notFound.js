/**
 * 404 not-found handler.
 * Renders error.ejs with status 404.
 */
module.exports = (req, res, next) => {
  res.status(404).render('error', {
    title: 'Page not found',
    active: '',
    statusCode: 404,
    message: 'The page you requested does not exist.'
  });
};