const asyncRoute = require('../../middleware/asyncRoute');
const controller = require('./controller');

module.exports = (router) => {
  router.get('/', asyncRoute(controller.list));
  router.post('/save', asyncRoute(controller.save));
  router.post('/delete', asyncRoute(controller.delete));
  router.post('/phone/save', asyncRoute(controller.phoneSave));
  router.post('/phone/delete', asyncRoute(controller.phoneDelete));
};