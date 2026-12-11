ALTER SESSION SET CURRENT_SCHEMA = bank;


CREATE OR REPLACE FUNCTION fn_account_balance (p_account_no IN NUMBER)
RETURN NUMBER AS
    v_balance Account.Balance%TYPE;
BEGIN
    SELECT Balance INTO v_balance FROM Account WHERE Account_No = p_account_no;
    RETURN v_balance;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'Account not found');
END;
/


CREATE OR REPLACE FUNCTION fn_client_total_balance (p_ssn IN VARCHAR2)
RETURN NUMBER AS
    v_total NUMBER;
BEGIN
    SELECT NVL(SUM(Balance), 0) INTO v_total
    FROM Account WHERE Client_SSN = p_ssn;
    RETURN v_total;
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

SELECT fn_account_balance(1000000001) FROM dual;
SELECT fn_account_balance(1000000002) FROM dual;
SELECT fn_client_total_balance('29001010100001') FROM dual;
SELECT fn_client_age('29001010100001') FROM dual;
SELECT SSN, Fname, fn_client_age(SSN) AS Age FROM Client;
