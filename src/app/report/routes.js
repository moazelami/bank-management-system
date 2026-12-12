const router = require('express').Router();
const controller = require('./controller');

router.get('/', async (req, res) => {
  controller.renderReportsPage(req, res);
});

module.exports = router;