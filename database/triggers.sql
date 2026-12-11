ALTER SESSION SET CURRENT_SCHEMA = bank;

-- Oracle does not allow SYSDATE in CHECK constraints, so the
-- "age 18 or more" rule is enforced with triggers instead.

CREATE OR REPLACE TRIGGER trg_client_age
BEFORE INSERT OR UPDATE OF DOB ON Client
FOR EACH ROW
BEGIN
    IF :NEW.DOB > ADD_MONTHS(TRUNC(SYSDATE), -216) THEN
        RAISE_APPLICATION_ERROR(-20010, 'Client must be at least 18 years old');
    END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_employee_age
BEFORE INSERT OR UPDATE OF DOB ON Employee
FOR EACH ROW
BEGIN
    IF :NEW.DOB > ADD_MONTHS(TRUNC(SYSDATE), -216) THEN
        RAISE_APPLICATION_ERROR(-20011, 'Employee must be at least 18 years old');
    END IF;
END;
/
