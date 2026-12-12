const db = require('../../lib/db');

/** GET / */
async function index(req, res) {
  const stats = (await db.query(`
    SELECT
      (SELECT COUNT(*) FROM Branch)       AS branches,
      (SELECT COUNT(*) FROM Employee)     AS employees,
      (SELECT COUNT(*) FROM Client)       AS clients,
      (SELECT COUNT(*) FROM Account)      AS accounts,
      (SELECT COUNT(*) FROM Card)         AS cards,
      (SELECT COUNT(*) FROM Transactions) AS transactions
    FROM dual
  `)).rows;

  const recent = (await db.query(`
    SELECT t.transaction_no, t.transaction_type, t.transaction_date,
           t.transaction_amount, t.from_account, t.to_account
    FROM Transactions t
    ORDER BY t.transaction_no DESC
    FETCH FIRST 6 ROWS ONLY
  `)).rows;

  res.render('dashboard', {
    title: 'Dashboard',
    active: 'dashboard',
    stats,
    recent
  });
}

module.exports = {
  index
};