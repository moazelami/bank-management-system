const db = require('../../lib/db');
const {
  lowerKeys,
  clean,
  numberOrNull,
  isDigits,
  friendlyError,
  redirectMessage,
} = require('../../lib/utils');

/**
 * Return prev/next branch IDs for navigation.
 */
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

/**
 * Render the branches page with data.
 * Corresponds to renderBranchesPage from root app.js.
 */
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
      const pn = await prevNext('Branch', 'Branch_No', found.branch_no);
      prev = pn.prev;
      next = pn.next;
      phones = (await db.query(
        'SELECT branch_no, phone FROM Branch_Phone WHERE branch_no = :id ORDER BY phone',
        { id: found.branch_no }
      )).rows;
      employees = (await db.query(`
        SELECT e_id, fname || ' ' || lname AS full_name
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

/** GET /branches */
async function list(req, res) {
  await renderBranchesPage(req, res, {
    editId: numberOrNull(req.query.edit),
  });
}

/** POST /branches/save */
async function save(req, res) {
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
}

/** POST /branches/delete */
async function del(req, res) {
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
}

/** POST /branches/phone/save */
async function phoneSave(req, res) {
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
}

/** POST /branches/phone/delete */
async function phoneDelete(req, res) {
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
}

module.exports = {
  list,
  save,
  del,
  phoneSave,
  phoneDelete,
};