const app = require('./app');
const db = require('../db');
const config = require('./config');

const DB_CONNECT_ATTEMPTS = process.env.DB_CONNECT_ATTEMPTS ? Number(process.env.DB_CONNECT_ATTEMPTS) : 30;
const DB_CONNECT_DELAY_MS = process.env.DB_CONNECT_DELAY_MS ? Number(process.env.DB_CONNECT_DELAY_MS) : 3000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForDatabase() {
  for (let attempt = 1; attempt <= DB_CONNECT_ATTEMPTS; attempt += 1) {
    try {
      await db.initPool();
      const connection = await db.getConnection();
      try {
        await connection.execute('SELECT 1 FROM dual');
      } finally {
        await connection.close();
      }
      return;
    } catch (error) {
      if (attempt === DB_CONNECT_ATTEMPTS) {
        throw error;
      }
      console.error(
        `Database not ready (attempt ${attempt}/${DB_CONNECT_ATTEMPTS}): ${error.message}`
      );
      await sleep(DB_CONNECT_DELAY_MS);
    }
  }
}

async function start() {
  try {
    await waitForDatabase();
    app.listen(PORT, () => {
      console.log(`Bank Management System running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start the application:');
    console.error(error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received, closing the database pool.`);
  try {
    await db.closePool();
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  start();
}

module.exports = { start, shutdown, app };