#!/usr/bin/env bash
set -euo pipefail

if [ "${APP_USER:-}" != "bank" ]; then
  echo "DB_USER must be 'bank' because the SQL scripts target the bank schema."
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

run_sql "${SQL_DIR}/schema.sql"
run_sql "${SQL_DIR}/data.sql"
run_sql "${SQL_DIR}/functions.sql"
run_sql "${SQL_DIR}/views.sql"
run_procedures "${SQL_DIR}/procedures.sql"
run_sql "${SQL_DIR}/triggers.sql"
verify_schema

echo "Bank schema initialization completed successfully."
