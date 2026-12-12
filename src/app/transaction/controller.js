const db = require('../../lib/db');
const {
  lowerKeys,
  clean,
  numberOrNull,
  money,
  friendlyError,
  redirectMessage,
} = require('../../lib/utils');
const { deposit, withdraw, transfer } = require('../../app/transaction/service');

 /** GET /transactions */
async function list(req, res) {
  res.render('transactions', {
    title: 'Transactions',
    active: 'transactions',
    transactions: [],
    accounts: [],
    focus: null,
    prev: null,
    next: null,
    filters: {},
    formError: null,
    formType: 'deposit'
  });
}

/** POST /transactions/deposit */
async function depositHandler(req, res) {
  const accountNo = numberOrNull(req.body.account_no);
  const amount = numberOrNull(req.body.amount);

  if (!accountNo || amount === null || amount <= 0) {
    return renderTransactionsPage(req, res, {
      formType: 'deposit',
      formError: 'Select an account and enter an amount greater than zero.'
    });
  }

  try {
    await deposit(accountNo, amount);
    redirectMessage(res, '/transactions', 'success', 'Deposit completed.');
  } catch (error) {
    // render the focus view for the account that had the error
    // for now, re-render the form
    await renderTransactionsPage(req, res, {
      formType: 'deposit',
      formError: friendlyError(error)
    });
  }
}

/** POST /transactions/withdraw */
async function withdrawHandler(req, res) {
  const accountNo = numberOrNull(req.body.account_no);
  const amount = numberOrNull(req.body.amount);

  if (!accountNo || amount === null || amount <= 0) {
    return renderTransactionsPage(req, res, {
      formType: 'withdraw',
      formError: 'Select an account and enter an amount greater than zero.'
    });
  }

  try {
    await withdraw(accountNo, amount);
    redirectMessage(res, '/transactions', 'success', 'Withdrawal completed.');
  } catch (error) {
    await renderTransactionsPage(req, res, {
      formType: 'withdraw',
      formError: friendlyError(error)
    });
  }
}

/** POST /transactions/transfer */
async function transferHandler(req, res) {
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

  try {
    await transfer(fromAccount, toAccount, amount);
    redirectMessage(res, '/transactions', 'success', 'Transfer completed.');
  } catch (error) {
    await renderTransactionsPage(req, res, {
      formType: 'transfer',
      formError: friendlyError(error)
    });
  }
}

module.exports = {
  list,
  deposit: depositHandler,
  withdraw: withdrawHandler,
  transfer: transferHandler,
};