const { start } = require('./src/server');
const app = require('./src/app');

if (require.main === module) {
  start();
}

module.exports = app;