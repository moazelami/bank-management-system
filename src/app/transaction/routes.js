const asyncRoute = require('../../middleware/asyncRoute');
const controller = require('./controller');

module.exports = (router) => {
  router.get('/', asyncRoute(controller.list));
  router.post('/deposit', asyncRoute(controller.deposit));
  router.post('/withdraw', asyncRoute(controller.withdraw));
  router.post('/transfer', asyncRoute(controller.transfer));
};