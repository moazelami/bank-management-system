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
 * Render the employees page with data.
 * Corresponds to renderEmployeesPage from root app.js.
 */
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

  const branches = (await db.query(`
    SELECT branch_no, branch_address FROM Branch ORDER BY branch_no
  `)).rows;

  let record = null;
  let prev = null;
  let next = null;

  if (editId) {
    record = (await db.query('SELECT * FROM Employee WHERE e_id = :id', { id: editId })).rows[0] || null;
    if (record) {
      const pn = await prevNext('Employee', 'E_Id', record.e_id);
      prev = pn.prev;
      next = pn.next;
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

/** GET /employees */
async function list(req, res) {
  await renderEmployeesPage(req, res, { editId: numberOrNull(req.query.edit) });
}

/** POST /employees/save */
async function save(req, res) {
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
}

/** POST /employees/delete */
async function del(req, res) {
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
}

module.exports = {
  list,
  save,
  del,
};