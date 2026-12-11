#!/usr/bin/env bash
set -euo pipefail

SERVICE_NAME="${ORACLE_SERVICE_NAME:-FREEPDB1}"
DB_CONNECT="${APP_USER}/\"${APP_USER_PASSWORD}\"@//127.0.0.1:1521/${SERVICE_NAME}"

output=$(sqlplus -s -L "$DB_CONNECT" <<'SQL'
WHENEVER SQLERROR EXIT FAILURE
SET HEADING OFF
SET FEEDBACK OFF
SET PAGESIZE 0
SET TRIMSPOOL ON
SELECT CASE WHEN
  (SELECT COUNT(*) FROM user_tables) = 7
  AND (SELECT COUNT(*) FROM user_views) = 3
  AND (SELECT COUNT(*) FROM user_objects WHERE object_type = 'PROCEDURE') = 3
  AND (SELECT COUNT(*) FROM user_objects WHERE object_type = 'FUNCTION') = 3
  AND (SELECT COUNT(*) FROM user_triggers) = 7
  AND (SELECT COUNT(*) FROM user_objects WHERE status = 'INVALID') = 0
THEN 'READY' ELSE 'NOT_READY' END
FROM dual;
EXIT
SQL
) || exit 1

printf '%s\n' "$output" | grep -q 'READY'
