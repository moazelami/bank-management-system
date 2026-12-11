# Bank Database Design

## Project Description

This project presents the design of a relational database for a bank system. It includes the Entity-Relationship Diagram, Relational Mapping, and Normalization. The goal is to solve the limitations of traditional file-based systems, such as data redundancy, inconsistency, slow data retrieval, and limited security.

The database consists of **seven tables**: `BRANCH`, `BRANCH_PHONE`, `EMPLOYEE`, `CLIENT`, `ACCOUNT`, `CARD`, and `TRANSACTIONS`. `BRANCH_PHONE` handles the multivalued branch phone attribute, and the design has no many-to-many relationship tables.

The design is implemented in SQL under the [database](database) folder, with sample data, views, stored procedures, functions, and triggers.

## Project Objectives

1. Design a clear ER diagram for a bank system
2. Convert the ER diagram to relational tables (mapping)
3. Apply normalization up to 3NF
4. Reduce redundancy and improve data consistency
5. Implement the database using SQL
6. Populate the database with sample data that respects all relationships
7. Create views, stored procedures, functions, and triggers for common banking operations

## Tools used

1. **Miro**
2. **SQL Developer**
3. **Oracle Database**
4. **Docker and Docker Compose**

## ER Diagram

The ER diagram illustrates the structure of a banking database system and how its main entities are related.

The diagram includes:

- Seven entities representing the main components
- Eight relationships:
  - Seven one-to-many relationships
  - One one-to-one relationship

```mermaid
erDiagram
    BRANCH {
        int branch_no PK "IDENTITY"
        varchar(255) branch_address "NOT NULL"
        int manager_e_id FK, UK "NULL allowed"
    }

    BRANCH_PHONE {
        int branch_no PK, FK "ON DELETE CASCADE"
        varchar(20) phone PK "CHECK 8-15 digits"
    }

    EMPLOYEE {
        int e_id PK "IDENTITY"
        char(14) ssn UK "NOT NULL, CHECK 14 digits"
        varchar(50) fname "NOT NULL"
        varchar(50) mname
        varchar(50) lname "NOT NULL"
        varchar(255) address
        varchar(20) phone "NOT NULL, CHECK 8-15 digits"
        varchar(255) email UK "NOT NULL, CHECK email format"
        date dob "NOT NULL, CHECK age 18 or more"
        char(1) gender "NOT NULL, CHECK M or F"
        varchar(50) nationality "NOT NULL"
        varchar(50) position "NOT NULL"
        number(12,2) salary "NOT NULL, CHECK above 0"
        int branch_no FK "NOT NULL"
    }

    CLIENT {
        char(14) ssn PK "CHECK 14 digits"
        varchar(50) fname "NOT NULL"
        varchar(50) mname
        varchar(50) lname "NOT NULL"
        varchar(100) city "NOT NULL"
        varchar(150) street "NOT NULL"
        varchar(20) phone "NOT NULL, CHECK 8-15 digits"
        varchar(255) email UK "CHECK email format"
        date dob "NOT NULL, CHECK age 18 or more"
        char(1) gender "NOT NULL, CHECK M or F"
        varchar(50) nationality "NOT NULL"
    }

    ACCOUNT {
        bigint account_no PK "IDENTITY"
        varchar(34) iban UK "NOT NULL, CHECK IBAN format"
        number(15,2) balance "NOT NULL, DEFAULT 0, CHECK >= 0"
        char(3) currency "NOT NULL, DEFAULT EGP"
        varchar(20) account_type "NOT NULL, CHECK Savings, Current, Fixed_Deposit"
        varchar(20) account_status "NOT NULL, DEFAULT Active, CHECK Active, Frozen, Closed"
        date created_date "NOT NULL, DEFAULT today"
        char(14) client_ssn FK "NOT NULL"
        int branch_no FK "NOT NULL"
    }

    CARD {
        int card_id PK "IDENTITY"
        varchar(255) card_token UK "NOT NULL"
        char(4) card_last4 "NOT NULL, CHECK 4 digits"
        varchar(20) card_type "NOT NULL, CHECK Debit, Credit, Prepaid"
        date exp_date "NOT NULL"
        bigint account_no FK "NOT NULL, ON DELETE CASCADE"
    }

    TRANSACTIONS {
        bigint transaction_no PK "IDENTITY"
        varchar(20) transaction_type "NOT NULL, CHECK Deposit, Withdraw, Transfer"
        timestamp_with_time_zone transaction_date "NOT NULL, DEFAULT current timestamp"
        number(15,2) transaction_amount "NOT NULL, CHECK above 0"
        bigint from_account FK "NULL in Deposit"
        bigint to_account FK "NULL in Withdraw"
    }

    EMPLOYEE |o--|| BRANCH : "Manage (1:1)"
    BRANCH ||--|{ EMPLOYEE : "Work_In (1:N)"
    BRANCH ||--o{ BRANCH_PHONE : "Has (1:N)"
    BRANCH ||--o{ ACCOUNT : "Opened_At (1:N)"
    CLIENT ||--o{ ACCOUNT : "Has (1:N)"
    ACCOUNT ||--o{ CARD : "Has_Card (1:N)"
    ACCOUNT |o--o{ TRANSACTIONS : "From (1:N)"
    ACCOUNT |o--o{ TRANSACTIONS : "To (1:N)"
```

## Mapping

The relational mapping converts the ER diagram into the following tables:

| Relation | Primary Key | Foreign Keys |
| --- | --- | --- |
| `BRANCH` | `branch_no` | `manager_e_id` → `EMPLOYEE(e_id)` |
| `BRANCH_PHONE` | `(branch_no, phone)` | `branch_no` → `BRANCH(branch_no)` |
| `EMPLOYEE` | `e_id` | `branch_no` → `BRANCH(branch_no)` |
| `CLIENT` | `ssn` | — |
| `ACCOUNT` | `account_no` | `client_ssn` → `CLIENT(ssn)`, `branch_no` → `BRANCH(branch_no)` |
| `CARD` | `card_id` | `account_no` → `ACCOUNT(account_no)` |
| `TRANSACTIONS` | `transaction_no` | `from_account` → `ACCOUNT(account_no)`, `to_account` → `ACCOUNT(account_no)` |

Key mapping decisions:

- `BRANCH` and `EMPLOYEE` reference each other. `manager_e_id` is nullable and unique, and its foreign key is added after both tables are created.
- `BRANCH_PHONE` represents the multivalued phone attribute, with `branch_no` and `phone` forming a composite primary key.
- `ACCOUNT` stores both its owning client and the branch where it was opened.
- `CARD` stores only an opaque `card_token` and the last four digits (`card_last4`); full card numbers, PINs, and CVCs are not stored.
- `TRANSACTIONS.from_account` is `NULL` for deposits, and `to_account` is `NULL` for withdrawals. A check constraint enforces the correct shape for each transaction type.

## Normalization

The design follows normalization rules up to **3NF**:

- **1NF** — every attribute is atomic, and repeating groups are removed. The multivalued branch phone attribute is stored in its own relation, `BRANCH_PHONE`.
- **2NF** — every non-key attribute depends on the whole primary key. This only affects the composite key of `BRANCH_PHONE (branch_no, phone)`, which has no non-key attributes.
- **3NF** — there are no transitive dependencies: branch details are stored once in `BRANCH`, client details once in `CLIENT`, and `ACCOUNT` references `branch_no` and `client_ssn` instead of duplicating those details.

The tables below show the resulting normalized relations with illustrative sample rows.

**🔴 Note: The data used in the normalization tables are not real and is used for illustration purposes.**

### BRANCH

| branch_no | branch_address | manager_e_id |
| --- | --- | --- |
| 10 | 10 Wall Street, NY | 1001 |
| 12 | 55 Broadway, NY | 1002 |
| 14 | 200 5th Avenue, NY | 1003 |

### BRANCH_PHONE

| branch_no | phone |
| --- | --- |
| 10 | 12125550110 |
| 10 | 13055550199 |
| 12 | 14155550192 |
| 14 | 16465550188 |

### EMPLOYEE

| e_id | ssn | fname | mname | lname | address | phone | email | dob | gender | nationality | position | salary | branch_no |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1001 | 12345678901234 | John | Michael | Smith | 12 Madison Avenue, New York | 12125550101 | johnsmith@example.com | 1990-04-25 | M | American | Branch Manager | 9000.00 | 10 |
| 1002 | 11234567890123 | Emily | Rose | Johnson | 45 Park Avenue, New York | 12125550123 | emilyrose@example.com | 1995-09-12 | F | American | Customer Service Representative | 7500.00 | 12 |
| 1003 | 11123456789012 | David | Allen | Brown | 78 Lexington Avenue, New York | 12125550145 | davidbrown@example.com | 1988-07-18 | M | American | Financial Analyst | 11000.00 | 14 |

### CLIENT

| ssn | fname | mname | lname | city | street | phone | email | dob | gender | nationality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 98765432101234 | Sarah | Jane | Williams | NY | 33 7th Avenue | 12125550188 | sarahjane@example.com | 1999-01-01 | F | American |
| 99876543210987 | Robert | James | Davis | NY | 150 Columbus Circle | 12125550176 | robertdavis@example.com | 2000-07-19 | M | British |
| 99987654321098 | Olivia | Grace | Miller | NY | 90 Wall Street | 12125550159 | oliviamiller@example.com | 1980-04-30 | F | British |

### ACCOUNT

| account_no | iban | balance | currency | account_type | account_status | created_date | client_ssn | branch_no |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1000000001 | EG380019000500000000263180002 | 5000.00 | EGP | Savings | Active | 2020-03-29 | 99876543210987 | 10 |
| 1000000002 | EG380019000500000000263180003 | 12000.00 | USD | Current | Active | 2022-05-15 | 99876543210987 | 12 |
| 1000000003 | EG380019000500000000263180004 | 1500.00 | EGP | Fixed_Deposit | Frozen | 2018-06-11 | 99987654321098 | 14 |

### CARD

| card_id | card_token | card_last4 | card_type | exp_date | account_no |
| --- | --- | --- | --- | --- | --- |
| 1 | tok_4f8a2c1e9b7d | 8300 | Debit | 2027-09-30 | 1000000001 |
| 2 | tok_a91d3f6c2e40 | 8090 | Credit | 2026-12-31 | 1000000001 |
| 3 | tok_77b5e0d4c318 | 4202 | Prepaid | 2028-03-31 | 1000000002 |

### TRANSACTIONS

| transaction_no | transaction_type | transaction_date | transaction_amount | from_account | to_account |
| --- | --- | --- | --- | --- | --- |
| 9000000001 | Withdraw | 2025-01-01 10:15:00+02:00 | 1000.00 | 1000000001 | NULL |
| 9000000002 | Deposit | 2024-01-30 14:20:00+02:00 | 400.00 | NULL | 1000000002 |
| 9000000003 | Transfer | 2025-01-02 09:05:00+02:00 | 2350.00 | 1000000002 | 1000000003 |

## Docker Installation

Docker Compose runs Oracle Database Free, initializes the `bank` schema from the existing SQL scripts, and starts the stack after Oracle is healthy.

### Prerequisites

- Docker Engine or Docker Desktop with Docker Compose v2 or newer.
- At least **4 GB of memory** available to Docker. Oracle Database Free needs at least 2 GB; 4 GB is recommended.
- About **10 GB of free disk space** for the Oracle image and database volume.
- Port `3000` available on the host, or a different `APP_PORT` in `.env`.
- The Oracle port is **not published to the host by default**, so there is no conflict with another local Oracle instance.

The Compose stack was tested on Linux `x86_64`. The `gvenzl/oracle-free` image also publishes an `arm64` variant, but only `amd64` was verified.

### 1. Configure environment variables

Copy the example file and change the passwords:

```bash
cp .env.example .env
```

`.env`:

```dotenv
APP_PORT=3000

DB_USER=bank
DB_PASSWORD=change_me_bank

ORACLE_PASSWORD=change_me_sys
ORACLE_SERVICE_NAME=FREEPDB1
```

| Variable | Purpose |
| --- | --- |
| `APP_PORT` | Host port for the stack |
| `DB_USER` | Oracle application schema user. Keep this as `bank` because the SQL scripts use the `bank` schema. |
| `DB_PASSWORD` | Password for the `bank` application user |
| `ORACLE_PASSWORD` | Password for the Oracle `SYS` and `SYSTEM` users |
| `ORACLE_SERVICE_NAME` | Oracle service name, `FREEPDB1` for Oracle Database Free |
| `ORACLE_HOST_PORT` | Only used if you uncomment the optional Oracle port mapping in `docker-compose.yml` |

`docker-compose.yml` provides local-development defaults when a variable is missing, but you should set your own passwords in `.env`. Never commit `.env`.

### 2. Start the stack

```bash
docker compose up --build
```

Use `-d` to run it in the background:

```bash
docker compose up --build -d
```

The first startup takes longer because Docker pulls the Oracle image and Oracle creates and initializes the database. The application service waits for the Oracle health check, which also waits for the initialization scripts to finish.

Open:

```text
http://localhost:3000
```

If you changed `APP_PORT`, use that port instead.

### Database initialization

The Oracle container uses a named volume for `/opt/oracle/oradata`. The initialization script `docker/init/01-init-bank.sh` runs **only when the volume is first created**, in this order:

1. `schema.sql`
2. `data.sql`
3. `functions.sql`
4. `views.sql`
5. `procedures.sql`
6. `triggers.sql`

Views are loaded before procedures because the final demonstration `SELECT` in `procedures.sql` reads `v_client_transactions`.

The wrapper connects to `FREEPDB1` as the application user, so the existing `ALTER SESSION SET CURRENT_SCHEMA = bank` statements remain valid. It stops the container if a SQL statement fails. The last statements in `procedures.sql` intentionally demonstrate an error (`ORA-20004: Insufficient balance`); the wrapper reports that expected demo error but fails on any other SQL error. After loading the scripts, the wrapper verifies the seven tables, three views, three procedures, three functions, seven triggers, valid object statuses, and the presence of the sample data. If verification fails, startup stops instead of continuing against a partial schema.

### Oracle connection information

From inside the Compose network:

```text
Host: oracle
Port: 1521
Service name: FREEPDB1
Application user: bank
```

From the host, the database is not exposed by default. To connect with SQL*Plus or SQL Developer, uncomment the optional `ports` block in `docker-compose.yml` and set `ORACLE_HOST_PORT` in `.env`:

```yaml
    ports:
      - "${ORACLE_HOST_PORT:-1521}:1521"
```

Then connect to `localhost:1521/FREEPDB1` with the application user or with `SYS`/`SYSTEM` and `ORACLE_PASSWORD`. You can also use the container directly:

```bash
docker compose exec oracle sqlplus bank/change_me_bank@//localhost:1521/FREEPDB1
```

### Stop and restart

Stop the stack while keeping the database:

```bash
docker compose down
```

Start it again:

```bash
docker compose up
```

`docker compose down` preserves the named Oracle volume and all database contents. Do **not** use `docker compose down -v` for a normal shutdown.

View logs:

```bash
docker compose logs -f
docker compose logs -f oracle
docker compose logs -f app
```

### Reset the database (destructive)

> **Warning:** the following commands delete the Oracle volume permanently, including all data and the initialized schema. The initialization scripts will run again on the next startup.

```bash
docker compose down -v
docker compose up --build
```

The project uses the Compose project name `bank-management-system`, so the volume is normally `bank-management-system_oracle-data`. To remove only the volume:

```bash
docker compose down
docker volume rm bank-management-system_oracle-data
docker compose up --build
```

A failed initialization leaves a partial volume behind. Initialization scripts do not rerun on an existing volume, so reset the volume before retrying.

## Authors

- Moaz Elimy
- Yousuf Mahmoud
- Yousuf Sameh
- Yousuf Abdullah
