const port = Number(process.env.PORT) || 3000;

const db = {
  user: process.env.DB_USER || 'BANK_APP',
  password: process.env.DB_PASSWORD || 'change_me_bank',
  connectString:
    process.env.DB_CONNECT_STRING || 'localhost:1521/FREEPDB1',
};

const app = {
  port,
};

module.exports = { port, db, app };