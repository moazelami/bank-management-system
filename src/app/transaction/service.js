const db = require('../../lib/db');

/**
 * Deposit: calls stored procedure sp_deposit.
 * Acquires a connection, executes the procedure, and closes the connection.
 */
async function deposit(accountNo, amount) {
  const connection = await db.getConnection();
  try {
    await connection.execute(
      'BEGIN sp_deposit(:account_no, :amount); END;',
      { account_no: accountNo, amount },
      { autoCommit: true }
    );
  } catch (error) {
    throw error;
  } finally {
    await connection.close();
  }
}

/**
 * Withdraw: calls stored procedure sp_withdraw.
 * Acquires a connection, executes the procedure, and closes the connection.
 */
async function withdraw(accountNo, amount) {
  const connection = await db.getConnection();
  try {
    await connection.execute(
      'BEGIN sp_withdraw(:account_no, :amount); END;',
      { account_no: accountNo, amount },
      { autoCommit: true }
    );
  } catch (error) {
    throw error;
  } finally {
    await connection.close();
  }
}

/**
 * Transfer: calls stored procedure sp_transfer.
 * Acquires a connection, executes the procedure, and closes the connection.
 */
async function transfer(fromAccount, toAccount, amount) {
  const connection = await db.getConnection();
  try {
    await connection.execute(
      'BEGIN sp_transfer(:from_account, :to_account, :amount); END;',
      { from_account: fromAccount, to_account: toAccount, amount },
      { autoCommit: true }
    );
  } catch (error) {
    throw error;
  } finally {
    await connection.close();
  }
}

module.exports = {
  deposit,
  withdraw,
  transfer
};