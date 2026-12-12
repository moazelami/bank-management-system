#!/usr/bin/env bash
set -euo pipefail

if [ "${APP_USER:-}" != "BANK_APP" ]; then
  echo "DB_USER must be 'BANK_APP' so the SQL scripts run in the application schema."
  exit 1
fi

SQL_DIR="/opt/bank/sql"
SERVICE_NAME="${ORACLE_SERVICE_NAME:-FREEPDB1}"
DB_CONNECT="${APP_USER}/\"${APP_USER_PASSWORD}\"@//127.0.0.1:1521/${SERVICE_NAME}"

run_sql() {
  local file="$1"

  echo "Initializing ${file##*/}..."
  sqlplus -s -L "$DB_CONNECT" <<SQL
WHENEVER SQLERROR EXIT FAILURE
WHENEVER OSERROR EXIT FAILURE
SET ECHO OFF
SET FEEDBACK OFF
@"${file}"
EXIT
SQL
  echo "Finished ${file##*/}."
}

run_procedures() {
  local file="$1"
  local output
  local errors
  local unexpected

  echo "Initializing ${file##*/}..."
  output=$(sqlplus -s -L "$DB_CONNECT" <<SQL
WHENEVER SQLERROR CONTINUE
WHENEVER OSERROR EXIT FAILURE
SET ECHO OFF
SET FEEDBACK OFF
@"${file}"
EXIT
SQL
) || {
    printf '%s\n' "$output"
    echo "SQL*Plus failed while running ${file##*/}."
    return 1
  }

  printf '%s\n' "$output"

  errors=$(printf '%s\n' "$output" | grep -E '^(ORA|PLS|SP2)-[0-9]+' || true)
  if [ -n "$errors" ]; then
    unexpected=$(printf '%s\n' "$output" \
      | grep -E '^(ORA|PLS|SP2)-[0-9]+' \
      | grep -vE '^ORA-(20004|06512)' || true)

    if [ -n "$unexpected" ] || ! printf '%s\n' "$output" | grep -q '^ORA-20004: Insufficient balance'; then
      echo "SQL initialization failed in ${file##*/}."
      return 1
    fi

    echo "Expected demo error ORA-20004 from ${file##*/} was observed and ignored."
  fi

  echo "Finished ${file##*/}."
}

verify_schema() {
  local output

  echo "Verifying the initialized schema..."
  output=$(sqlplus -s -L "$DB_CONNECT" <<'SQL'
WHENEVER SQLERROR EXIT FAILURE
WHENEVER OSERROR EXIT FAILURE
SET HEADING OFF
SET FEEDBACK OFF
SET PAGESIZE 0
DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM user_tables;
  IF v_count <> 7 THEN
    RAISE_APPLICATION_ERROR(-20090, 'Expected 7 tables but found ' || v_count);
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM user_constraints
  WHERE constraint_type = 'R' AND status = 'ENABLED';
  IF v_count <> 8 THEN
    RAISE_APPLICATION_ERROR(-20102, 'Expected 8 enabled foreign keys but found ' || v_count);
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM user_constraints
  WHERE constraint_name IN ('FK_EMPLOYEE_BRANCH', 'FK_BRANCH_MANAGER')
    AND constraint_type = 'R' AND status = 'ENABLED';
  IF v_count <> 2 THEN
    RAISE_APPLICATION_ERROR(-20103, 'Branch/employee foreign keys are missing or disabled');
  END IF;

  SELECT COUNT(*) INTO v_count FROM user_tab_identity_cols;
  IF v_count <> 5 THEN
    RAISE_APPLICATION_ERROR(-20104, 'Expected 5 identity columns but found ' || v_count);
  END IF;

  SELECT COUNT(*) INTO v_count FROM user_views;
  IF v_count <> 3 THEN
    RAISE_APPLICATION_ERROR(-20091, 'Expected 3 views but found ' || v_count);
  END IF;

  SELECT COUNT(*) INTO v_count FROM user_objects WHERE object_type = 'PROCEDURE';
  IF v_count <> 3 THEN
    RAISE_APPLICATION_ERROR(-20092, 'Expected 3 procedures but found ' || v_count);
  END IF;

  SELECT COUNT(*) INTO v_count FROM user_objects WHERE object_type = 'FUNCTION';
  IF v_count <> 3 THEN
    RAISE_APPLICATION_ERROR(-20093, 'Expected 3 functions but found ' || v_count);
  END IF;

  SELECT COUNT(*) INTO v_count FROM user_triggers;
  IF v_count <> 7 THEN
    RAISE_APPLICATION_ERROR(-20094, 'Expected 7 triggers but found ' || v_count);
  END IF;

  SELECT COUNT(*) INTO v_count FROM user_objects WHERE status = 'INVALID';
  IF v_count <> 0 THEN
    RAISE_APPLICATION_ERROR(-20095, 'Schema contains ' || v_count || ' invalid objects');
  END IF;

  SELECT COUNT(*) INTO v_count FROM Client;
  IF v_count < 10 THEN
    RAISE_APPLICATION_ERROR(-20096, 'Client sample data is missing');
  END IF;

  SELECT COUNT(*) INTO v_count FROM Branch;
  IF v_count < 3 THEN
    RAISE_APPLICATION_ERROR(-20097, 'Branch sample data is missing');
  END IF;

  SELECT COUNT(*) INTO v_count FROM Employee;
  IF v_count < 8 THEN
    RAISE_APPLICATION_ERROR(-20098, 'Employee sample data is missing');
  END IF;

  SELECT COUNT(*) INTO v_count FROM Account;
  IF v_count < 12 THEN
    RAISE_APPLICATION_ERROR(-20099, 'Account sample data is missing');
  END IF;

  SELECT COUNT(*) INTO v_count FROM Card;
  IF v_count < 10 THEN
    RAISE_APPLICATION_ERROR(-20100, 'Card sample data is missing');
  END IF;

  SELECT COUNT(*) INTO v_count FROM Transactions;
  IF v_count < 20 THEN
    RAISE_APPLICATION_ERROR(-20101, 'Transaction sample data is missing');
  END IF;
END;
/
EXIT
SQL
) || {
    printf '%s\n' "$output"
    echo "Schema verification failed."
    return 1
  }

  echo "Schema verification passed."
}

trigger_privilege_count=$(sqlplus -s -L "$DB_CONNECT" <<'SQL'
WHENEVER SQLERROR EXIT FAILURE
WHENEVER OSERROR EXIT FAILURE
SET HEADING OFF
SET FEEDBACK OFF
SET PAGESIZE 0
SELECT COUNT(*) FROM session_privs WHERE privilege = 'CREATE TRIGGER';
EXIT
SQL
) || {
  echo "Could not verify BANK_APP's trigger privilege."
  exit 1
}
trigger_privilege_count=$(printf '%s' "$trigger_privilege_count" | tr -d '[:space:]')

if [[ ! "$trigger_privilege_count" =~ ^[0-9]+$ ]] || [ "$trigger_privilege_count" -lt 1 ]; then
  echo "BANK_APP needs the CREATE TRIGGER system privilege before initialization."
  echo "Have a DBA run: GRANT CREATE TRIGGER TO BANK_APP;"
  exit 1
fi

schema_object_count=$(sqlplus -s -L "$DB_CONNECT" <<'SQL'
WHENEVER SQLERROR EXIT FAILURE
WHENEVER OSERROR EXIT FAILURE
SET HEADING OFF
SET FEEDBACK OFF
SET PAGESIZE 0
SELECT COUNT(*) FROM user_objects;
EXIT
SQL
) || {
  echo "Could not inspect the BANK_APP schema before initialization."
  exit 1
}
schema_object_count=$(printf '%s' "$schema_object_count" | tr -d '[:space:]')

if [[ ! "$schema_object_count" =~ ^[0-9]+$ ]]; then
  echo "Could not determine whether the BANK_APP schema is empty."
  exit 1
fi

if [ "$schema_object_count" -gt 0 ]; then
  if verify_schema; then
    echo "BANK_APP is already initialized; skipping DDL and sample data."
    exit 0
  fi

  echo "BANK_APP contains existing objects but does not pass schema verification."
  echo "Initialization stopped without changing any existing objects or data."
  exit 1
fi

run_sql "${SQL_DIR}/schema.sql"
run_sql "${SQL_DIR}/data.sql"
run_sql "${SQL_DIR}/functions.sql"
run_sql "${SQL_DIR}/views.sql"
run_procedures "${SQL_DIR}/procedures.sql"
run_sql "${SQL_DIR}/triggers.sql"
verify_schema

echo "Bank schema initialization completed successfully."
