ALTER SESSION SET CURRENT_SCHEMA = bank;


CREATE SEQUENCE seq_txn START WITH 21 INCREMENT BY 1;


CREATE OR REPLACE PROCEDURE sp_log_transaction (
    p_type     IN VARCHAR2,
    p_amount   IN NUMBER,
    p_currency IN VARCHAR2,
    p_sender   IN VARCHAR2,
    p_receiver IN VARCHAR2,
    p_branch   IN VARCHAR2 DEFAULT NULL
) AS
    v_txn_no VARCHAR2(12);
    v_ssn    VARCHAR2(9);
BEGIN
    v_txn_no := 'TXN' || LPAD(seq_txn.NEXTVAL, 9, '0');

    INSERT INTO Transaction (Transaction_NO, Transaction_Type, Transaction_Date,
                             Transaction_Amount, Currency, Sender_account, Receiver_account)
    VALUES (v_txn_no, p_type, SYSDATE, p_amount, p_currency, p_sender, p_receiver);

  
    SELECT Client_SSN INTO v_ssn FROM Account WHERE Account_NO = NVL(p_sender, p_receiver);
    INSERT INTO Client_Makes_Transactions VALUES (v_ssn, v_txn_no);

    IF p_branch IS NOT NULL THEN
        INSERT INTO Branch_Offers_Transactions VALUES (p_branch, v_txn_no);
    END IF;
END;
/

CREATE OR REPLACE PROCEDURE sp_deposit (
    p_account_no IN VARCHAR2,
    p_amount     IN NUMBER,
    p_branch     IN VARCHAR2 DEFAULT NULL
) AS
    v_currency VARCHAR2(3);
    v_status   VARCHAR2(8);
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Amount must be greater than zero');
    END IF;

    SELECT Currency, Account_Status INTO v_currency, v_status
    FROM Account WHERE Account_NO = p_account_no FOR UPDATE;

    IF v_status <> 'Active' THEN
        RAISE_APPLICATION_ERROR(-20002, 'Account is not active');
    END IF;

    UPDATE Account SET Balance = Balance + p_amount WHERE Account_NO = p_account_no;
    sp_log_transaction('Deposit', p_amount, v_currency, NULL, p_account_no, p_branch);
    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/

CREATE OR REPLACE PROCEDURE sp_withdraw (
    p_account_no IN VARCHAR2,
    p_amount     IN NUMBER,
    p_branch     IN VARCHAR2 DEFAULT NULL
) AS
    v_currency VARCHAR2(3);
    v_status   VARCHAR2(8);
    v_balance  NUMBER;
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Amount must be greater than zero');
    END IF;

    SELECT Currency, Account_Status, Balance INTO v_currency, v_status, v_balance
    FROM Account WHERE Account_NO = p_account_no FOR UPDATE;

    IF v_status <> 'Active' THEN
        RAISE_APPLICATION_ERROR(-20002, 'Account is not active');
    END IF;
    IF v_balance < p_amount THEN
        RAISE_APPLICATION_ERROR(-20004, 'Insufficient balance');
    END IF;

    UPDATE Account SET Balance = Balance - p_amount WHERE Account_NO = p_account_no;
    sp_log_transaction('Withdraw', p_amount, v_currency, p_account_no, NULL, p_branch);
    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/


CREATE OR REPLACE PROCEDURE sp_transfer (
    p_from   IN VARCHAR2,
    p_to     IN VARCHAR2,
    p_amount IN NUMBER,
    p_branch IN VARCHAR2 DEFAULT NULL
) AS
    v_from_cur    VARCHAR2(3);
    v_from_status VARCHAR2(8);
    v_from_bal    NUMBER;
    v_to_cur      VARCHAR2(3);
    v_to_status   VARCHAR2(8);
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Amount must be greater than zero');
    END IF;
    IF p_from = p_to THEN
        RAISE_APPLICATION_ERROR(-20005, 'Cannot transfer to the same account');
    END IF;

    SELECT Currency, Account_Status, Balance INTO v_from_cur, v_from_status, v_from_bal
    FROM Account WHERE Account_NO = p_from FOR UPDATE;

    SELECT Currency, Account_Status INTO v_to_cur, v_to_status
    FROM Account WHERE Account_NO = p_to FOR UPDATE;

    IF v_from_status <> 'Active' OR v_to_status <> 'Active' THEN
        RAISE_APPLICATION_ERROR(-20002, 'Both accounts must be active');
    END IF;
    IF v_from_cur <> v_to_cur THEN
        RAISE_APPLICATION_ERROR(-20006, 'Accounts have different currencies');
    END IF;
    IF v_from_bal < p_amount THEN
        RAISE_APPLICATION_ERROR(-20004, 'Insufficient balance');
    END IF;

    UPDATE Account SET Balance = Balance - p_amount WHERE Account_NO = p_from;
    UPDATE Account SET Balance = Balance + p_amount WHERE Account_NO = p_to;
    sp_log_transaction('Transfer', p_amount, v_from_cur, p_from, p_to, p_branch);
    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/

EXEC sp_deposit('1000200030000001', 500, '01');
EXEC sp_withdraw('1000200030000001', 200);
EXEC sp_transfer('1000200030000001', '1000200030000002', 1000);
EXEC sp_withdraw('1000200030000001', 99999999);   
SELECT * FROM v_client_transactions ORDER BY Transaction_NO DESC;