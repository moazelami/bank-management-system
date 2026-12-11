ALTER SESSION SET CURRENT_SCHEMA = bank;


CREATE OR REPLACE PROCEDURE sp_log_transaction (
    p_type     IN VARCHAR2,
    p_amount   IN NUMBER,
    p_sender   IN NUMBER,
    p_receiver IN NUMBER
) AS
    v_txn_no Transactions.Transaction_No%TYPE;
BEGIN
    INSERT INTO Transactions (Transaction_Type, Transaction_Amount, From_Account, To_Account)
    VALUES (p_type, p_amount, p_sender, p_receiver)
    RETURNING Transaction_No INTO v_txn_no;
END;
/

CREATE OR REPLACE PROCEDURE sp_deposit (
    p_account_no IN NUMBER,
    p_amount     IN NUMBER
) AS
    v_status VARCHAR2(20);
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Amount must be greater than zero');
    END IF;

    SELECT Account_Status INTO v_status
    FROM Account WHERE Account_No = p_account_no FOR UPDATE;

    IF v_status <> 'Active' THEN
        RAISE_APPLICATION_ERROR(-20002, 'Account is not active');
    END IF;

    UPDATE Account SET Balance = Balance + p_amount WHERE Account_No = p_account_no;
    sp_log_transaction('Deposit', p_amount, NULL, p_account_no);
    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/

CREATE OR REPLACE PROCEDURE sp_withdraw (
    p_account_no IN NUMBER,
    p_amount     IN NUMBER
) AS
    v_status  VARCHAR2(20);
    v_balance NUMBER(15,2);
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Amount must be greater than zero');
    END IF;

    SELECT Account_Status, Balance INTO v_status, v_balance
    FROM Account WHERE Account_No = p_account_no FOR UPDATE;

    IF v_status <> 'Active' THEN
        RAISE_APPLICATION_ERROR(-20002, 'Account is not active');
    END IF;
    IF v_balance < p_amount THEN
        RAISE_APPLICATION_ERROR(-20004, 'Insufficient balance');
    END IF;

    UPDATE Account SET Balance = Balance - p_amount WHERE Account_No = p_account_no;
    sp_log_transaction('Withdraw', p_amount, p_account_no, NULL);
    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/


CREATE OR REPLACE PROCEDURE sp_transfer (
    p_from   IN NUMBER,
    p_to     IN NUMBER,
    p_amount IN NUMBER
) AS
    v_from_cur    CHAR(3);
    v_from_status VARCHAR2(20);
    v_from_bal    NUMBER(15,2);
    v_to_cur      CHAR(3);
    v_to_status   VARCHAR2(20);
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Amount must be greater than zero');
    END IF;
    IF p_from = p_to THEN
        RAISE_APPLICATION_ERROR(-20005, 'Cannot transfer to the same account');
    END IF;

    SELECT Currency, Account_Status, Balance INTO v_from_cur, v_from_status, v_from_bal
    FROM Account WHERE Account_No = p_from FOR UPDATE;

    SELECT Currency, Account_Status INTO v_to_cur, v_to_status
    FROM Account WHERE Account_No = p_to FOR UPDATE;

    IF v_from_status <> 'Active' OR v_to_status <> 'Active' THEN
        RAISE_APPLICATION_ERROR(-20002, 'Both accounts must be active');
    END IF;
    IF v_from_cur <> v_to_cur THEN
        RAISE_APPLICATION_ERROR(-20006, 'Accounts have different currencies');
    END IF;
    IF v_from_bal < p_amount THEN
        RAISE_APPLICATION_ERROR(-20004, 'Insufficient balance');
    END IF;

    UPDATE Account SET Balance = Balance - p_amount WHERE Account_No = p_from;
    UPDATE Account SET Balance = Balance + p_amount WHERE Account_No = p_to;
    sp_log_transaction('Transfer', p_amount, p_from, p_to);
    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/

EXEC sp_deposit(1000000001, 500);
EXEC sp_withdraw(1000000001, 200);
EXEC sp_transfer(1000000001, 1000000002, 1000);
EXEC sp_withdraw(1000000001, 99999999);
SELECT * FROM v_client_transactions ORDER BY Transaction_No DESC;
