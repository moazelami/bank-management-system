const db = require('../../lib/db');
const {
  lowerKeys,
  clean,
  numberOrNull,
  friendlyError,
  redirectMessage,
} = require('../../lib/utils');

/**
 * Render the cards page with data.
 * Corresponds to renderCardsPage from root app.js.
 */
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
      const pn = await prevNext('Card', 'Card_Id', record.card_id);
      prev = pn.prev;
      next = pn.next;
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

/** GET /cards */
async function list(req, res) {
  await renderCardsPage(req, res, { editId: numberOrNull(req.query.edit) });
}

/** POST /cards/save */
async function save(req, res) {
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
}

/** POST /cards/delete */
async function del(req, res) {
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
}

module.exports = {
  list,
  save,
  del,
};