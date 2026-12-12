const db = require('../../lib/db');
const {
  lowerKeys,
  clean,
  numberOrNull,
  money,
  friendlyError,
  redirectMessage,
} = require('../../lib/utils');

/**
 * Render the accounts page with data.
 * Corresponds to renderAccountsPage from root app.js.
 */
async function renderAccountsPage(req, res, options = {}) {
  const editId = options.editId || null;
  const formData = options.formData || null;
  const formError = options.formError || null;

  const accounts = (await db.query(`
    SELECT a.account_no, a.iban, a.balance, a.currency, a.account_type,
           a.account_status, a.created_date, a.client_ssn, a.branch_no,
           c.fname || ' ' || c.lname AS client_name,
           b.branch_address,
            (SELECT COUNT(*) FROM Card x WHERE x.account_no = a.account_no) AS card_count
    FROM Account a
    JOIN Client c ON c.ssn = a.client_ssn
    JOIN Branch b ON b.branch_no = a.branch_no
    ORDER BY a.account_no
  `)).rows;

  const clients = (await db.query(`
    SELECT ssn, fname || ' ' || lname AS full_name FROM Client ORDER BY fname, lname
  `)).rows;

  const branches = (await db.query(`
    SELECT branch_no, branch_address FROM Branch ORDER BY branch_no
  `)).rows;

  let record = null;
  let prev = null;
  let next = null;

  if (editId) {
    record = (await db.query('SELECT * FROM Account WHERE account_no = :id', { id: editId })).rows[0] || null;
    if (record) {
      const pn = await prevNext('Account', 'Account_No', record.account_no);
      prev = pn.prev;
      next = pn.next;
    } else {
      formError = formError || 'Account not found.';
    }
  }

  if (formData) record = formData;

  res.render('accounts', {
    title: 'Accounts',
    active: 'accounts',
    accounts,
    clients,
    branches,
    record,
    prev,
    next,
    isEdit: Boolean(editId),
    formError
  });
}

/** GET /accounts */
async function list(req, res) {
  await renderAccountsPage(req, res, { editId: numberOrNull(req.query.edit) });
}

/** POST /accounts/save */
async function save(req, res) {
  const body = lowerKeys(req.body);
  const id = numberOrNull(body.account_no);
  const iban = clean(body.iban).toUpperCase();
  const balance = numberOrNull(body.balance);
  const currency = clean(body.currency).toUpperCase();
  const accountType = clean(body.account_type);
  const accountStatus = clean(body.account_status);
  const createdDate = clean(body.created_date);
  const clientSsn = clean(body.client_ssn);
  const branchNo = numberOrNull(body.branch_no);

  let formError = null;
  if (!/^[A-Z]{2}[0-9]{2}[A-Za-z0-9]{11,30}$/.test(iban)) formError = 'IBAN format is invalid.';
  else if (balance === null || balance < 0) formError = 'Balance must be zero or greater.';
  else if (!/^[A-Z]{3}$/.test(currency)) formError = 'Currency must be a 3-letter code.';
  else if (!['Savings', 'Current', 'Fixed_Deposit'].includes(accountType)) formError = 'Select a valid account type.';
  else if (!['Active', 'Frozen', 'Closed'].includes(accountStatus)) formError = 'Select a valid account status.';
  else if (!clientSsn) formError = 'Client is required.';
  else if (!branchNo) formError = 'Branch is required.';
  else if (accountStatus === 'Closed' && balance !== 0) formError = 'A closed account must have a zero balance.';

  if (formError) {
    return renderAccountsPage(req, res, { editId: id, formData: body, formError });
  }

  try {
    if (id) {
      await db.query(
        `UPDATE Account
         SET iban = :iban, balance = :balance, currency = :currency,
             account_type = :account_type, account_status = :account_status,
             created_date = NVL(TO_DATE(:created_date, 'YYYY-MM-DD'), created_date),
             client_ssn = :client_ssn, branch_no = :branch_no
         WHERE account_no = :id`,
        {
          iban,
          balance,
          currency,
          account_type: accountType,
          account_status: accountStatus,
          created_date: createdDate || null,
          client_ssn: clientSsn,
          branch_no: branchNo,
          id
        },
        { autoCommit: true }
      );
    } else {
      await db.query(
        `INSERT INTO Account
           (iban, balance, currency, account_type, account_status,
            created_date, client_ssn, branch_no)
         VALUES
            (:iban, :balance, :currency, :account_type, :account_status,
             NVL(TO_DATE(:created_date, 'YYYY-MM-DD'), SYSDATE), :client_ssn, :branch_no)`,
        {
          iban,
          balance,
          currency,
          account_type: accountType,
          account_status: accountStatus,
          created_date: createdDate || null,
          client_ssn: clientSsn,
          branch_no: branchNo
        },
        { autoCommit: true }
      );
    }
    redirectMessage(res, '/accounts', 'success', 'Account saved successfully.');
  } catch (error) {
    await renderAccountsPage(req, res, {
      editId: id,
      formData: body,
      formError: friendlyError(error)
    });
  }
}

/** POST /accounts/delete */
async function del(req, res) {
  try {
    await db.query(
      'DELETE FROM Account WHERE account_no = :id',
      { id: numberOrNull(req.body.account_no) },
      { autoCommit: true }
    );
    redirectMessage(res, '/accounts', 'success', 'Account deleted.');
  } catch (error) {
    redirectMessage(res, '/accounts', 'error', friendlyError(error));
  }
}

module.exports = {
  list,
  save,
  del,
};