ALTER SESSION SET CURRENT_SCHEMA = bank;


CREATE OR REPLACE FUNCTION fn_account_balance (p_account_no IN VARCHAR2)
RETURN NUMBER AS
    v_balance Account.Balance%TYPE;
BEGIN
    SELECT Balance INTO v_balance FROM Account WHERE Account_NO = p_account_no;
    RETURN v_balance;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/


CREATE OR REPLACE FUNCTION fn_monthly_installment (p_loan_no IN INTEGER)
RETURN NUMBER AS
    v_installment NUMBER;
BEGIN
    SELECT ROUND(Loan_Amount / Repayment_term_Month, 2) INTO v_installment
    FROM Loan WHERE Loan_NO = p_loan_no;
    RETURN v_installment;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20007, 'Loan not found');
END;
/


CREATE OR REPLACE FUNCTION fn_client_age (p_ssn IN VARCHAR2)
RETURN NUMBER AS
    v_dob Client.DOB%TYPE;
BEGIN
    SELECT DOB INTO v_dob FROM Client WHERE SSN = p_ssn;
    RETURN TRUNC(MONTHS_BETWEEN(SYSDATE, v_dob) / 12);
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20008, 'Client not found');
END;
/

SELECT fn_account_balance('1000200030000001') FROM dual;
SELECT fn_account_balance('1000200030000002') FROM dual;
SELECT fn_monthly_installment(1) FROM dual;
SELECT fn_client_age('290010101') FROM dual;
SELECT SSN, Fname, fn_client_age(SSN) AS Age FROM Client;