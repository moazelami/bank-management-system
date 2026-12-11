const path = require('path');
const express = require('express');
const db = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));

function lowerKeys(object) {
  const result = {};
  for (const [key, value] of Object.entries(object || {})) {
    result[key.toLowerCase()] = value;
  }
  return result;
}

function clean(value) {
  return value === undefined || value === null ? '' : String(value).trim();
}

function numberOrNull(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function isDigits(value, min, max) {
  return new RegExp(`^[0-9]{${min},${max}}$`).test(value);
}

function isEmail(value) {
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
}

function dateInput(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function formatDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB');
}

function formatDateTime(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

const ORA_MESSAGES = {
  'ORA-00001': 'A record with the same unique value already exists.',
  'ORA-01400': 'A required field is missing.',
  'ORA-01722': 'A number field contains invalid characters.',
  'ORA-01861': 'A date field has an invalid format.',
  'ORA-02290': 'The data violates a database check constraint.',
  'ORA-02291': 'The selected related record does not exist.',
  'ORA-02292': 'This record cannot be deleted because other records depend on it.',
  'ORA-12899': 'A value is too long.',
  'ORA-20001': 'Amount must be greater than zero.',
  'ORA-20002': 'The account is not active.',
  'ORA-20003': 'Account not found.',
  'ORA-20004': 'Insufficient balance.',
  'ORA-20005': 'Cannot transfer to the same account.',
  'ORA-20006': 'The accounts use different currencies.',
  'ORA-20010': 'Client must be at least 18 years old.',
  'ORA-20011': 'Employee must be at least 18 years old.',
  'ORA-20012': 'The manager must work in the branch they manage.',
  'ORA-20013': 'Manager employee not found.',
  'ORA-20014': 'A closed account must have a zero balance.',
  'ORA-20015': 'Card expiry date must be in the future.',
  'ORA-20016': 'Cannot issue a card for a closed account.',
  'ORA-20017': 'Card account not found.',
  'ORA-20018': 'Source account is not active.',
  'ORA-20019': 'Destination account is not active.',
  'ORA-20020': 'Transfer accounts must have the same currency.',
  'ORA-20021': 'Transaction account not found.'
};

function friendlyError(error) {
  const match = String(error && error.message).match(/ORA-\d{5}/);
  if (match) return ORA_MESSAGES[match[0]] || 'The database rejected this operation.';
  if (String(error && error.message).includes('NJS-')) {
    return 'Could not connect to the database. Check the server configuration.';
  }
  return 'The operation could not be completed. Please check the entered data.';
}

function redirectMessage(res, pathname, type, message) {
  const separator = pathname.includes('?') ? '&' : '?';
  res.redirect(`${pathname}${separator}${type}=${encodeURIComponent(message)}`);
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

async function prevNext(table, primaryKey, id) {
  const previous = await db.query(
    `SELECT MAX(${primaryKey}) AS prev_id FROM ${table} WHERE ${primaryKey} < :id`,
    { id }
  );
  const next = await db.query(
    `SELECT MIN(${primaryKey}) AS next_id FROM ${table} WHERE ${primaryKey} > :id`,
    { id }
  );

  return {
    prev: previous.rows[0] ? previous.rows[0].prev_id : null,
    next: next.rows[0] ? next.rows[0].next_id : null
  };
}

app.locals.dateInput = dateInput;
app.locals.formatDate = formatDate;
app.locals.formatDateTime = formatDateTime;
app.locals.money = money;

app.use((req, res, next) => {
  res.locals.success = req.query.success || null;
  res.locals.error = req.query.error || null;
  next();
});

app.get('/', asyncRoute(async (req, res) => {
  const stats = (await db.query(`
    SELECT
      (SELECT COUNT(*) FROM Branch)       AS branches,
      (SELECT COUNT(*) FROM Employee)     AS employees,
      (SELECT COUNT(*) FROM Client)       AS clients,
      (SELECT COUNT(*) FROM Account)      AS accounts,
      (SELECT COUNT(*) FROM Card)         AS cards,
      (SELECT COUNT(*) FROM Transactions) AS transactions
    FROM dual
  `)).rows[0];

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
}));

async function renderBranchesPage(req, res, options = {}) {
  const editId = options.editId || null;
  const formData = options.formData || null;
  const formError = options.formError || null;

  const branches = (await db.query(`
    SELECT b.branch_no, b.branch_address, b.manager_e_id,
           e.fname || ' ' || e.lname AS manager_name,
           (SELECT COUNT(*) FROM Employee x WHERE x.branch_no = b.branch_no)     AS employee_count,
           (SELECT COUNT(*) FROM Account x WHERE x.branch_no = b.branch_no)      AS account_count,
           (SELECT COUNT(*) FROM Branch_Phone x WHERE x.branch_no = b.branch_no) AS phone_count
    FROM Branch b
    LEFT JOIN Employee e ON e.e_id = b.manager_e_id
    ORDER BY b.branch_no
  `)).rows;

  let record = null;
  let phones = [];
  let employees = [];
  let prev = null;
  let next = null;
  let isEdit = false;

  if (editId) {
    const found = (await db.query('SELECT * FROM Branch WHERE branch_no = :id', { id: editId })).rows[0];
    if (found) {
      record = found;
      isEdit = true;
      ({ prev, next } = await prevNext('Branch', 'Branch_No', found.branch_no));
      phones = (await db.query(
        'SELECT branch_no, phone FROM Branch_Phone WHERE branch_no = :id ORDER BY phone',
        { id: found.branch_no }
      )).rows;
      employees = (await db.query(
        `SELECT e_id, fname || ' ' || lname AS full_name
         FROM Employee WHERE branch_no = :id ORDER BY e_id`,
        { id: found.branch_no }
      )).rows;
    } else {
      formError = formError || 'Branch not found.';
    }
  }

  if (formData) record = formData;

  res.render('branches', {
    title: 'Branches',
    active: 'branches',
    branches,
    record,
    phones,
    employees,
    prev,
    next,
    isEdit,
    formError
  });
}

app.get('/branches', asyncRoute(async (req, res) => {
  await renderBranchesPage(req, res, {
    editId: numberOrNull(req.query.edit)
  });
}));

app.post('/branches/save', asyncRoute(async (req, res) => {
  const body = lowerKeys(req.body);
  const id = numberOrNull(body.branch_no);
  const address = clean(body.branch_address);

  if (!address) {
    return renderBranchesPage(req, res, {
      editId: id,
      formData: body,
      formError: 'Branch address is required.'
    });
  }

  try {
    if (id) {
      await db.query(
        `UPDATE Branch SET branch_address = :address, manager_e_id = :manager
         WHERE branch_no = :id`,
        {
          address,
          manager: numberOrNull(body.manager_e_id),
          id
        },
        { autoCommit: true }
      );
    } else {
      await db.query(
        'INSERT INTO Branch (branch_address, manager_e_id) VALUES (:address, NULL)',
        { address },
        { autoCommit: true }
      );
    }
    redirectMessage(res, '/branches', 'success', 'Branch saved successfully.');
  } catch (error) {
    await renderBranchesPage(req, res, {
      editId: id,
      formData: body,
      formError: friendlyError(error)
    });
  }
}));

app.post('/branches/delete', asyncRoute(async (req, res) => {
  try {
    await db.query(
      'DELETE FROM Branch WHERE branch_no = :id',
      { id: numberOrNull(req.body.branch_no) },
      { autoCommit: true }
    );
    redirectMessage(res, '/branches', 'success', 'Branch deleted.');
  } catch (error) {
    redirectMessage(res, '/branches', 'error', friendlyError(error));
  }
}));

app.post('/branches/phone/save', asyncRoute(async (req, res) => {
  const branchNo = numberOrNull(req.body.branch_no);
  const phone = clean(req.body.phone).replace(/\D/g, '');
  const oldPhone = clean(req.body.old_phone);
  const back = `/branches?edit=${branchNo}`;

  if (!branchNo || !isDigits(phone, 8, 15)) {
    return redirectMessage(res, back, 'error', 'Phone must contain 8 to 15 digits.');
  }

  try {
    if (oldPhone) {
      await db.query(
        `UPDATE Branch_Phone SET phone = :phone
         WHERE branch_no = :branch_no AND phone = :old_phone`,
        { phone, branch_no: branchNo, old_phone: oldPhone },
        { autoCommit: true }
      );
    } else {
      await db.query(
        'INSERT INTO Branch_Phone (branch_no, phone) VALUES (:branch_no, :phone)',
        { branch_no: branchNo, phone },
        { autoCommit: true }
      );
    }
    redirectMessage(res, back, 'success', 'Branch phone saved.');
  } catch (error) {
    redirectMessage(res, back, 'error', friendlyError(error));
  }
}));

app.post('/branches/phone/delete', asyncRoute(async (req, res) => {
  const branchNo = numberOrNull(req.body.branch_no);
  const phone = clean(req.body.phone);
  try {
    await db.query(
      'DELETE FROM Branch_Phone WHERE branch_no = :branch_no AND phone = :phone',
      { branch_no: branchNo, phone },
      { autoCommit: true }
    );
    redirectMessage(res, `/branches?edit=${branchNo}`, 'success', 'Branch phone deleted.');
  } catch (error) {
    redirectMessage(res, `/branches?edit=${branchNo}`, 'error', friendlyError(error));
  }
}));

async function renderEmployeesPage(req, res, options = {}) {
  const editId = options.editId || null;
  const formData = options.formData || null;
  const formError = options.formError || null;

  const employees = (await db.query(`
    SELECT e.e_id, e.ssn, e.fname, e.mname, e.lname, e.address, e.phone,
           e.email, e.dob, e.gender, e.nationality, e.position, e.salary,
           e.branch_no, b.branch_address
    FROM Employee e
    JOIN Branch b ON b.branch_no = e.branch_no
    ORDER BY e.e_id
  `)).rows;

  const branches = (await db.query(
    'SELECT branch_no, branch_address FROM Branch ORDER BY branch_no'
  )).rows;

  let record = null;
  let prev = null;
  let next = null;

  if (editId) {
    record = (await db.query('SELECT * FROM Employee WHERE e_id = :id', { id: editId })).rows[0] || null;
    if (record) {
      ({ prev, next } = await prevNext('Employee', 'E_Id', record.e_id));
    } else {
      formError = formError || 'Employee not found.';
    }
  }

  if (formData) record = formData;

  res.render('employees', {
    title: 'Employees',
    active: 'employees',
    employees,
    branches,
    record,
    prev,
    next,
    isEdit: Boolean(editId),
    formError
  });
}

app.get('/employees', asyncRoute(async (req, res) => {
  await renderEmployeesPage(req, res, { editId: numberOrNull(req.query.edit) });
}));

app.post('/employees/save', asyncRoute(async (req, res) => {
  const body = lowerKeys(req.body);
  const id = numberOrNull(body.e_id);
  const ssn = clean(body.ssn);
  const fname = clean(body.fname);
  const lname = clean(body.lname);
  const phone = clean(body.phone).replace(/\D/g, '');
  const email = clean(body.email);
  const dob = clean(body.dob);
  const position = clean(body.position);
  const salary = numberOrNull(body.salary);
  const branchNo = numberOrNull(body.branch_no);

  let formError = null;
  if (!isDigits(ssn, 14, 14)) formError = 'SSN must be exactly 14 digits.';
  else if (!fname || !lname) formError = 'First name and last name are required.';
  else if (!isDigits(phone, 8, 15)) formError = 'Phone must contain 8 to 15 digits.';
  else if (!isEmail(email)) formError = 'A valid email address is required.';
  else if (!dob) formError = 'Date of birth is required.';
  else if (!position) formError = 'Position is required.';
  else if (salary === null || salary <= 0) formError = 'Salary must be greater than zero.';
  else if (!branchNo) formError = 'Branch is required.';

  if (formError) {
    return renderEmployeesPage(req, res, { editId: id, formData: body, formError });
  }

  try {
    if (id) {
      await db.query(
        `UPDATE Employee
         SET ssn = :ssn, fname = :fname, mname = :mname, lname = :lname,
             address = :address, phone = :phone, email = :email,
             dob = TO_DATE(:dob, 'YYYY-MM-DD'), gender = :gender,
             nationality = :nationality, position = :position,
             salary = :salary, branch_no = :branch_no
         WHERE e_id = :id`,
        {
          ssn,
          fname,
          mname: clean(body.mname) || null,
          lname,
          address: clean(body.address) || null,
          phone,
          email,
          dob,
          gender: clean(body.gender) || 'M',
          nationality: clean(body.nationality) || 'Egyptian',
          position,
          salary,
          branch_no: branchNo,
          id
        },
        { autoCommit: true }
      );
    } else {
      await db.query(
        `INSERT INTO Employee
           (ssn, fname, mname, lname, address, phone, email, dob, gender,
            nationality, position, salary, branch_no)
         VALUES
           (:ssn, :fname, :mname, :lname, :address, :phone, :email,
            TO_DATE(:dob, 'YYYY-MM-DD'), :gender, :nationality, :position,
            :salary, :branch_no)`,
        {
          ssn,
          fname,
          mname: clean(body.mname) || null,
          lname,
          address: clean(body.address) || null,
          phone,
          email,
          dob,
          gender: clean(body.gender) || 'M',
          nationality: clean(body.nationality) || 'Egyptian',
          position,
          salary,
          branch_no: branchNo
        },
        { autoCommit: true }
      );
    }
    redirectMessage(res, '/employees', 'success', 'Employee saved successfully.');
  } catch (error) {
    await renderEmployeesPage(req, res, {
      editId: id,
      formData: body,
      formError: friendlyError(error)
    });
  }
}));

app.post('/employees/delete', asyncRoute(async (req, res) => {
  try {
    await db.query(
      'DELETE FROM Employee WHERE e_id = :id',
      { id: numberOrNull(req.body.e_id) },
      { autoCommit: true }
    );
    redirectMessage(res, '/employees', 'success', 'Employee deleted.');
  } catch (error) {
    redirectMessage(res, '/employees', 'error', friendlyError(error));
  }
}));

async function renderClientsPage(req, res, options = {}) {
  const editId = options.editId || null;
  const formData = options.formData || null;
  const formError = options.formError || null;

  const clients = (await db.query(`
    SELECT c.*, (SELECT COUNT(*) FROM Account a WHERE a.client_ssn = c.ssn) AS account_count
    FROM Client c
    ORDER BY c.ssn
  `)).rows;

  let record = null;
  let prev = null;
  let next = null;

  if (editId) {
    record = (await db.query('SELECT * FROM Client WHERE ssn = :ssn', { ssn: editId })).rows[0] || null;
    if (record) {
      ({ prev, next } = await prevNext('Client', 'SSN', record.ssn));
    } else {
      formError = formError || 'Client not found.';
    }
  }

  if (formData) record = formData;

  res.render('clients', {
    title: 'Clients',
    active: 'clients',
    clients,
    record,
    prev,
    next,
    isEdit: Boolean(editId),
    formError
  });
}

app.get('/clients', asyncRoute(async (req, res) => {
  await renderClientsPage(req, res, { editId: clean(req.query.edit) || null });
}));

app.post('/clients/save', asyncRoute(async (req, res) => {
  const body = lowerKeys(req.body);
  const originalSsn = clean(body.original_ssn);
  const ssn = originalSsn || clean(body.ssn);
  const fname = clean(body.fname);
  const lname = clean(body.lname);
  const phone = clean(body.phone).replace(/\D/g, '');
  const email = clean(body.email);
  const dob = clean(body.dob);
  const city = clean(body.city);
  const street = clean(body.street);

  let formError = null;
  if (!isDigits(ssn, 14, 14)) formError = 'SSN must be exactly 14 digits.';
  else if (!fname || !lname) formError = 'First name and last name are required.';
  else if (!city || !street) formError = 'City and street are required.';
  else if (!isDigits(phone, 8, 15)) formError = 'Phone must contain 8 to 15 digits.';
  else if (email && !isEmail(email)) formError = 'Email address is not valid.';
  else if (!dob) formError = 'Date of birth is required.';

  if (formError) {
    return renderClientsPage(req, res, {
      editId: originalSsn || null,
      formData: body,
      formError
    });
  }

  try {
    if (originalSsn) {
      await db.query(
        `UPDATE Client
         SET fname = :fname, mname = :mname, lname = :lname, city = :city,
             street = :street, phone = :phone, email = :email,
             dob = TO_DATE(:dob, 'YYYY-MM-DD'), gender = :gender,
             nationality = :nationality
         WHERE ssn = :ssn`,
        {
          fname,
          mname: clean(body.mname) || null,
          lname,
          city,
          street,
          phone,
          email: email || null,
          dob,
          gender: clean(body.gender) || 'M',
          nationality: clean(body.nationality) || 'Egyptian',
          ssn
        },
        { autoCommit: true }
      );
    } else {
      await db.query(
        `INSERT INTO Client
           (ssn, fname, mname, lname, city, street, phone, email, dob, gender, nationality)
         VALUES
           (:ssn, :fname, :mname, :lname, :city, :street, :phone, :email,
            TO_DATE(:dob, 'YYYY-MM-DD'), :gender, :nationality)`,
        {
          ssn,
          fname,
          mname: clean(body.mname) || null,
          lname,
          city,
          street,
          phone,
          email: email || null,
          dob,
          gender: clean(body.gender) || 'M',
          nationality: clean(body.nationality) || 'Egyptian'
        },
        { autoCommit: true }
      );
    }
    redirectMessage(res, '/clients', 'success', 'Client saved successfully.');
  } catch (error) {
    await renderClientsPage(req, res, {
      editId: originalSsn || null,
      formData: body,
      formError: friendlyError(error)
    });
  }
}));

app.post('/clients/delete', asyncRoute(async (req, res) => {
  try {
    await db.query(
      'DELETE FROM Client WHERE ssn = :ssn',
      { ssn: clean(req.body.ssn) },
      { autoCommit: true }
    );
    redirectMessage(res, '/clients', 'success', 'Client deleted.');
  } catch (error) {
    redirectMessage(res, '/clients', 'error', friendlyError(error));
  }
}));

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

  const clients = (await db.query(
    'SELECT ssn, fname || \' \' || lname AS full_name FROM Client ORDER BY fname, lname'
  )).rows;

  const branches = (await db.query(
    'SELECT branch_no, branch_address FROM Branch ORDER BY branch_no'
  )).rows;

  let record = null;
  let prev = null;
  let next = null;

  if (editId) {
    record = (await db.query('SELECT * FROM Account WHERE account_no = :id', { id: editId })).rows[0] || null;
    if (record) {
      ({ prev, next } = await prevNext('Account', 'Account_No', record.account_no));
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

app.get('/accounts', asyncRoute(async (req, res) => {
  await renderAccountsPage(req, res, { editId: numberOrNull(req.query.edit) });
}));

app.post('/accounts/save', asyncRoute(async (req, res) => {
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
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(iban)) formError = 'IBAN format is invalid.';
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
}));

app.post('/accounts/delete', asyncRoute(async (req, res) => {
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
}));

async function renderCardsPage(req, res, options = {}) {
  const editId = options.editId || null;
  const formData = options.formData || null;
  const formError = options.formError || null;

  const cards = (await db.query(`
    SELECT c.card_id, c.card_last4, c.card_type, c.exp_date, c.account_no,
           a.iban, a.currency, a.account_status,
           cl.fname || ' ' || cl.lname AS client_name,
           b.branch_address
    FROM Card c
    JOIN Account a ON a.account_no = c.account_no
    JOIN Client cl ON cl.ssn = a.client_ssn
    JOIN Branch b ON b.branch_no = a.branch_no
    ORDER BY c.card_id
  `)).rows;

  const accounts = (await db.query(`
    SELECT a.account_no, a.iban, a.currency, a.account_status,
           c.fname || ' ' || c.lname AS client_name
    FROM Account a
    JOIN Client c ON c.ssn = a.client_ssn
    WHERE a.account_status <> 'Closed'
    ORDER BY a.account_no
  `)).rows;

  let record = null;
  let prev = null;
  let next = null;

  if (editId) {
    record = (await db.query(
      'SELECT card_id, card_last4, card_type, exp_date, account_no FROM Card WHERE card_id = :id',
      { id: editId }
    )).rows[0] || null;
    if (record) {
      ({ prev, next } = await prevNext('Card', 'Card_Id', record.card_id));
    } else {
      formError = formError || 'Card not found.';
    }
  }

  if (formData) record = formData;

  res.render('cards', {
    title: 'Cards',
    active: 'cards',
    cards,
    accounts,
    record,
    prev,
    next,
    isEdit: Boolean(editId),
    formError
  });
}

app.get('/cards', asyncRoute(async (req, res) => {
  await renderCardsPage(req, res, { editId: numberOrNull(req.query.edit) });
}));

app.post('/cards/save', asyncRoute(async (req, res) => {
  const body = lowerKeys(req.body);
  const id = numberOrNull(body.card_id);
  const token = clean(body.card_token);
  const last4 = clean(body.card_last4);
  const cardType = clean(body.card_type);
  const expDate = clean(body.exp_date);
  const accountNo = numberOrNull(body.account_no);

  let formError = null;
  if (!id && !token) formError = 'Card token is required.';
  else if (!isDigits(last4, 4, 4)) formError = 'Last 4 digits must be exactly 4 digits.';
  else if (!['Debit', 'Credit', 'Prepaid'].includes(cardType)) formError = 'Select a valid card type.';
  else if (!expDate) formError = 'Expiry date is required.';
  else if (!accountNo) formError = 'Account is required.';

  if (formError) {
    return renderCardsPage(req, res, { editId: id, formData: body, formError });
  }

  try {
    if (id) {
      await db.query(
        `UPDATE Card
         SET card_token = NVL(:token, card_token), card_last4 = :last4,
             card_type = :card_type, exp_date = TO_DATE(:exp_date, 'YYYY-MM-DD'),
             account_no = :account_no
         WHERE card_id = :id`,
        {
          token: token || null,
          last4,
          card_type: cardType,
          exp_date: expDate,
          account_no: accountNo,
          id
        },
        { autoCommit: true }
      );
    } else {
      await db.query(
        `INSERT INTO Card (card_token, card_last4, card_type, exp_date, account_no)
         VALUES (:token, :last4, :card_type, TO_DATE(:exp_date, 'YYYY-MM-DD'), :account_no)`,
        {
          token,
          last4,
          card_type: cardType,
          exp_date: expDate,
          account_no: accountNo
        },
        { autoCommit: true }
      );
    }
    redirectMessage(res, '/cards', 'success', 'Card saved successfully.');
  } catch (error) {
    await renderCardsPage(req, res, {
      editId: id,
      formData: body,
      formError: friendlyError(error)
    });
  }
}));

app.post('/cards/delete', asyncRoute(async (req, res) => {
  try {
    await db.query(
      'DELETE FROM Card WHERE card_id = :id',
      { id: numberOrNull(req.body.card_id) },
      { autoCommit: true }
    );
    redirectMessage(res, '/cards', 'success', 'Card deleted.');
  } catch (error) {
    redirectMessage(res, '/cards', 'error', friendlyError(error));
  }
}));

async function renderTransactionsPage(req, res, options = {}) {
  const filters = {
    type: clean(req.query.type),
    account: clean(req.query.account),
    focus: numberOrNull(req.query.focus)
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

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const transactions = (await db.query(`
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
    FETCH FIRST 200 ROWS ONLY
  `, binds)).rows;

  let focus = null;
  let prev = null;
  let next = null;

  if (filters.focus) {
    focus = (await db.query(
      `SELECT t.transaction_no, t.transaction_type, t.transaction_date,
              t.transaction_amount, t.from_account, t.to_account,
              cf.fname || ' ' || cf.lname AS from_client_name,
              ct.fname || ' ' || ct.lname AS to_client_name
       FROM Transactions t
       LEFT JOIN Account af ON af.account_no = t.from_account
       LEFT JOIN Client cf ON cf.ssn = af.client_ssn
       LEFT JOIN Account at ON at.account_no = t.to_account
       LEFT JOIN Client ct ON ct.ssn = at.client_ssn
       WHERE t.transaction_no = :id`,
      { id: filters.focus }
    )).rows[0] || null;

    if (focus) {
      ({ prev, next } = await prevNext('Transactions', 'Transaction_No', focus.transaction_no));
    }
  }

  const accounts = (await db.query(`
    SELECT a.account_no, a.iban, a.currency, a.balance,
           c.fname || ' ' || c.lname AS client_name
    FROM Account a
    JOIN Client c ON c.ssn = a.client_ssn
    WHERE a.account_status = 'Active'
    ORDER BY a.account_no
  `)).rows;

  res.render('transactions', {
    title: 'Transactions',
    active: 'transactions',
    transactions,
    accounts,
    focus,
    prev,
    next,
    filters,
    formError: options.formError || null,
    formType: options.formType || 'deposit'
  });
}

app.get('/transactions', asyncRoute(async (req, res) => {
  await renderTransactionsPage(req, res);
}));

app.post('/transactions/deposit', asyncRoute(async (req, res) => {
  const accountNo = numberOrNull(req.body.account_no);
  const amount = numberOrNull(req.body.amount);
  const formData = lowerKeys(req.body);

  if (!accountNo || amount === null || amount <= 0) {
    return renderTransactionsPage(req, res, {
      formType: 'deposit',
      formError: 'Select an account and enter an amount greater than zero.'
    });
  }

  const connection = await db.getConnection();
  try {
    await connection.execute(
      'BEGIN sp_deposit(:account_no, :amount); END;',
      { account_no: accountNo, amount },
      { autoCommit: true }
    );
    redirectMessage(res, '/transactions', 'success', 'Deposit completed.');
  } catch (error) {
    await renderTransactionsPage(req, res, {
      formType: 'deposit',
      formError: friendlyError(error)
    });
  } finally {
    await connection.close();
  }
}));

app.post('/transactions/withdraw', asyncRoute(async (req, res) => {
  const accountNo = numberOrNull(req.body.account_no);
  const amount = numberOrNull(req.body.amount);

  if (!accountNo || amount === null || amount <= 0) {
    return renderTransactionsPage(req, res, {
      formType: 'withdraw',
      formError: 'Select an account and enter an amount greater than zero.'
    });
  }

  const connection = await db.getConnection();
  try {
    await connection.execute(
      'BEGIN sp_withdraw(:account_no, :amount); END;',
      { account_no: accountNo, amount },
      { autoCommit: true }
    );
    redirectMessage(res, '/transactions', 'success', 'Withdrawal completed.');
  } catch (error) {
    await renderTransactionsPage(req, res, {
      formType: 'withdraw',
      formError: friendlyError(error)
    });
  } finally {
    await connection.close();
  }
}));

app.post('/transactions/transfer', asyncRoute(async (req, res) => {
  const fromAccount = numberOrNull(req.body.from_account);
  const toAccount = numberOrNull(req.body.to_account);
  const amount = numberOrNull(req.body.amount);

  if (!fromAccount || !toAccount || amount === null || amount <= 0) {
    return renderTransactionsPage(req, res, {
      formType: 'transfer',
      formError: 'Select both accounts and enter an amount greater than zero.'
    });
  }

  if (fromAccount === toAccount) {
    return renderTransactionsPage(req, res, {
      formType: 'transfer',
      formError: 'Source and destination accounts must be different.'
    });
  }

  const connection = await db.getConnection();
  try {
    await connection.execute(
      'BEGIN sp_transfer(:from_account, :to_account, :amount); END;',
      { from_account: fromAccount, to_account: toAccount, amount },
      { autoCommit: true }
    );
    redirectMessage(res, '/transactions', 'success', 'Transfer completed.');
  } catch (error) {
    await renderTransactionsPage(req, res, {
      formType: 'transfer',
      formError: friendlyError(error)
    });
  } finally {
    await connection.close();
  }
}));

async function renderReportsPage(req, res) {
  const report = req.query.report === 'transactions' ? 'transactions' : 'customers';
  const branches = (await db.query(
    'SELECT branch_no, branch_address FROM Branch ORDER BY branch_no'
  )).rows;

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

  const accounts = (await db.query(
    'SELECT account_no, iban FROM Account ORDER BY account_no'
  )).rows;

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

app.get('/reports', asyncRoute(renderReportsPage));

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Page not found',
    active: '',
    statusCode: 404,
    message: 'The page you requested does not exist.'
  });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).render('error', {
    title: 'Server error',
    active: '',
    statusCode: 500,
    message: friendlyError(error)
  });
});

const DB_CONNECT_ATTEMPTS = Number(process.env.DB_CONNECT_ATTEMPTS) || 30;
const DB_CONNECT_DELAY_MS = Number(process.env.DB_CONNECT_DELAY_MS) || 3000;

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

module.exports = app;
