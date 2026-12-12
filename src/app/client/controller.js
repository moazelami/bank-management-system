const db = require('../../lib/db');
const {
  lowerKeys,
  clean,
  numberOrNull,
  isDigits,
  isEmail,
  friendlyError,
  redirectMessage,
} = require('../../lib/utils');

/**
 * Render the clients page with data.
 * Corresponds to renderClientsPage from root app.js.
 */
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
      const pn = await prevNext('Client', 'SSN', record.ssn);
      prev = pn.prev;
      next = pn.next;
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

/** GET /clients */
async function list(req, res) {
  await renderClientsPage(req, res, { editId: clean(req.query.edit) || null });
}

/** POST /clients/save */
async function save(req, res) {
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
}

/** POST /clients/delete */
async function del(req, res) {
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
}

module.exports = {
  list,
  save,
  del,
};