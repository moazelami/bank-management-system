const db = require('../../lib/db');
const {
  lowerKeys,
  clean,
  friendlyError,
} = require('../../lib/utils');

/**
 * Render the reports page with data.
 * Corresponds to renderReportsPage from root app.js.
 * Supports both 'customers' and 'transactions' report types.
 */
async function renderReportsPage(req, res) {
  const report = req.query.report === 'transactions' ? 'transactions' : 'customers';
  const branches = (await db.query(`
    SELECT branch_no, branch_address FROM Branch ORDER BY branch_no
  `)).rows;

  let rows = [];
  let filters = {};

  if (report === 'customers') {
    filters = {
      q: clean(req.query.q),
      type: clean(req.query.type),
      status: clean(req.query.status),
      branch: clean(req.query.branch)
    };

    const conditions = [];
    const binds = {};

    if (filters.q) {
      conditions.push(`(LOWER(c.fname || ' ' || NVL(c.mname, '') || ' ' || c.lname) LIKE :q OR c.ssn LIKE :q)`);
      binds.q = `%${filters.q.toLowerCase()}%`;
    }
    if (filters.type) {
      conditions.push('a.account_type = :type');
      binds.type = filters.type;
    }
    if (filters.status) {
      conditions.push('a.account_status = :status');
      binds.status = filters.status;
    }
    if (filters.branch) {
      conditions.push('a.branch_no = :branch');
      binds.branch = Number(filters.branch);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    rows = (await db.query(`
      SELECT c.ssn, c.fname || ' ' || NVL(c.mname, '') || ' ' || c.lname AS customer_name,
             a.account_no, a.iban, a.account_type, a.balance, a.account_status,
             b.branch_no, b.branch_address
      FROM Client c
      JOIN Account a ON a.client_ssn = c.ssn
      JOIN Branch b ON b.branch_no = a.branch_no
      ${where}
      ORDER BY customer_name, a.account_no
    `, binds)).rows;
  } else {
    filters = {
      type: clean(req.query.type),
      account: clean(req.query.account),
      date_from: clean(req.query.date_from),
      date_to: clean(req.query.date_to)
    };

    const conditions = [];
    const binds = {};

    if (filters.type) {
      conditions.push('t.transaction_type = :type');
      binds.type = filters.type;
    }
    if (filters.account) {
      conditions.push('(t.from_account = :account OR t.to_account = :account)');
      binds.account = Number(filters.account);
    }
    if (filters.date_from) {
      conditions.push(`TRUNC(t.transaction_date) >= TO_DATE(:date_from, 'YYYY-MM-DD')`);
      binds.date_from = filters.date_from;
    }
    if (filters.date_to) {
      conditions.push(`TRUNC(t.transaction_date) <= TO_DATE(:date_to, 'YYYY-MM-DD')`);
      binds.date_to = filters.date_to;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    rows = (await db.query(`
      SELECT t.transaction_no, t.transaction_type, t.transaction_date,
             t.transaction_amount, t.from_account, t.to_account,
             cf.fname || ' ' || cf.lname AS from_client_name,
             ct.fname || ' ' || ct.lname AS to_client_name
      FROM Transactions t
      LEFT JOIN Account af ON af.account_no = t.from_account
      LEFT JOIN Client cf ON cf.ssn = af.client_ssn
      LEFT JOIN Account at ON at.account_no = t.to_account
      LEFT JOIN Client ct ON ct.ssn = at.client_ssn
      ${where}
      ORDER BY t.transaction_no DESC
    `, binds)).rows;
  }

  const accounts = (await db.query(`
    SELECT account_no, iban FROM Account ORDER BY account_no
  `)).rows;

  res.render('reports', {
    title: 'Reports',
    active: 'reports',
    report,
    rows,
    filters,
    branches,
    accounts
  });
}

module.exports = {
  renderReportsPage
};