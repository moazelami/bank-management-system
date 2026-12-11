ALTER SESSION SET CURRENT_SCHEMA = bank;

-- One trigger per table.
-- Oracle does not allow SYSDATE in CHECK constraints, so the
-- "age 18 or more" rule is enforced with triggers instead.

-- ---------- Branch ----------
CREATE OR REPLACE TRIGGER trg_branch_manager
BEFORE INSERT OR UPDATE OF Manager_E_Id ON Branch
FOR EACH ROW
WHEN (NEW.Manager_E_Id IS NOT NULL)
DECLARE
    v_branch_no Branch.Branch_No%TYPE;
BEGIN
    SELECT Branch_No INTO v_branch_no
    FROM Employee WHERE E_Id = :NEW.Manager_E_Id;

    IF v_branch_no <> :NEW.Branch_No THEN
        RAISE_APPLICATION_ERROR(-20012, 'Manager must work in the branch they manage');
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20013, 'Manager employee not found');
END;
/

-- ---------- Branch_Phone ----------
CREATE OR REPLACE TRIGGER trg_branch_phone_normalize
BEFORE INSERT OR UPDATE OF Phone ON Branch_Phone
FOR EACH ROW
BEGIN
    :NEW.Phone := REGEXP_REPLACE(:NEW.Phone, '[^0-9]', '');
END;
/

-- ---------- Client ----------
CREATE OR REPLACE TRIGGER trg_client_age
BEFORE INSERT OR UPDATE OF DOB ON Client
FOR EACH ROW
BEGIN
    IF :NEW.DOB > ADD_MONTHS(TRUNC(SYSDATE), -216) THEN
        RAISE_APPLICATION_ERROR(-20010, 'Client must be at least 18 years old');
    END IF;
END;
/

-- ---------- Employee ----------
CREATE OR REPLACE TRIGGER trg_employee_age
BEFORE INSERT OR UPDATE OF DOB ON Employee
FOR EACH ROW
BEGIN
    IF :NEW.DOB > ADD_MONTHS(TRUNC(SYSDATE), -216) THEN
        RAISE_APPLICATION_ERROR(-20011, 'Employee must be at least 18 years old');
    END IF;
END;
/

-- ---------- Account ----------
CREATE OR REPLACE TRIGGER trg_account_closed_balance
BEFORE INSERT OR UPDATE OF Account_Status, Balance ON Account
FOR EACH ROW
BEGIN
    IF :NEW.Account_Status = 'Closed' AND :NEW.Balance <> 0 THEN
        RAISE_APPLICATION_ERROR(-20014, 'A closed account must have a zero balance');
    END IF;
END;
/

-- ---------- Card ----------
CREATE OR REPLACE TRIGGER trg_card_validity
BEFORE INSERT OR UPDATE OF Exp_Date, Account_No ON Card
FOR EACH ROW
DECLARE
    v_status Account.Account_Status%TYPE;
BEGIN
    IF :NEW.Exp_Date <= TRUNC(SYSDATE) THEN
        RAISE_APPLICATION_ERROR(-20015, 'Card expiry date must be in the future');
    END IF;

    SELECT Account_Status INTO v_status
    FROM Account WHERE Account_No = :NEW.Account_No;

    IF v_status = 'Closed' THEN
        RAISE_APPLICATION_ERROR(-20016, 'Cannot issue a card for a closed account');
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20017, 'Card account not found');
END;
/

-- ---------- Transactions ----------
CREATE OR REPLACE TRIGGER trg_transaction_accounts
BEFORE INSERT OR UPDATE OF From_Account, To_Account, Transaction_Type ON Transactions
FOR EACH ROW
DECLARE
    v_from_status Account.Account_Status%TYPE;
    v_from_cur    Account.Currency%TYPE;
    v_to_status   Account.Account_Status%TYPE;
    v_to_cur      Account.Currency%TYPE;
BEGIN
    IF :NEW.From_Account IS NOT NULL THEN
        SELECT Account_Status, Currency INTO v_from_status, v_from_cur
        FROM Account WHERE Account_No = :NEW.From_Account;

        IF v_from_status <> 'Active' THEN
            RAISE_APPLICATION_ERROR(-20018, 'Source account is not active');
        END IF;
    END IF;

    IF :NEW.To_Account IS NOT NULL THEN
        SELECT Account_Status, Currency INTO v_to_status, v_to_cur
        FROM Account WHERE Account_No = :NEW.To_Account;

        IF v_to_status <> 'Active' THEN
            RAISE_APPLICATION_ERROR(-20019, 'Destination account is not active');
        END IF;
    END IF;

    IF :NEW.Transaction_Type = 'Transfer' AND v_from_cur <> v_to_cur THEN
        RAISE_APPLICATION_ERROR(-20020, 'Transfer accounts must have the same currency');
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20021, 'Transaction account not found');
END;
/
