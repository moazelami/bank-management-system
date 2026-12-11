const oracledb = require('oracledb');
require('dotenv').config();

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

let pool = null;

async function initPool() {
  if (pool) return pool;

  pool = await oracledb.createPool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectString: process.env.DB_CONNECT_STRING,
    poolMin: 1,
    poolMax: 10,
    poolIncrement: 1
  });

  return pool;
}

async function getConnection() {
  if (!pool) await initPool();
  return pool.getConnection();
}

function normalizeRow(row) {
  if (!row) return row;
  const result = {};
  for (const key of Object.keys(row)) {
    result[key.toLowerCase()] = row[key];
  }
  return result;
}

async function query(sql, binds = {}, options = {}) {
  const connection = await getConnection();
  try {
    const result = await connection.execute(sql, binds, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      ...options
    });

    if (result.rows) {
      result.rows = result.rows.map(normalizeRow);
    }

    return result;
  } finally {
    await connection.close();
  }
}

async function closePool() {
  if (pool) {
    await pool.close(10);
    pool = null;
  }
}

module.exports = {
  oracledb,
  initPool,
  getConnection,
  query,
  normalizeRow,
  closePool
};
