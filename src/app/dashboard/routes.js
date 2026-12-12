const asyncRoute = require('../../middleware/asyncRoute');
const controller = require('./controller');

module.exports = (router) => {
  router.get('/', asyncRoute(controller.index));
};