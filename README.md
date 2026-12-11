
# Bank Database Design 

## Project Description
This project presents the design of a relational database for a bank system. It includes Entity-Relationship Diagram, Relational Mapping, and Normalization. The goal of this project is to solve the limitations of the traditional file-based systems, such as data redundancy, inconsistency, slow data retrieval, and limited security.  

The database consists of **seven main tables**: Employee, Client, Account, Transaction, Loan, Card, and Branch. In addition, **Three associative tables** are created from many-to-many relationships. There is also an **additional table** used to handle a multivalued attribute.

The design is implemented in SQL under the [database](database) folder, with sample data, views, stored procedures, and functions. The design documents and diagrams are available under the [docs](docs) folder.

## Project Objectives
1. Design a clear ER diagram for a bank system
2. Convert the ER diagram to relational tables (mapping)
3. Apply normalization up to 3NF
4. Reduce redundancy and improve data consistency 
5. Implement the database using SQL
6. Populate the database with sample data that respects all relationships
7. Create views, stored procedures, and functions for common banking operations

## Tools used
1. **Miro**
2. **SQL Developer**
3. **Oracle Database**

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
The relational mapping shows how the ER diagram is converted into database tables.  

![Mapping](docs/BankDB-Relational-Mapping.jpg)  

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
| 10 | +1 212-555-0110 |
| 10 | +1 305-555-0199 |
| 12 | +1 415-555-0192 |
| 14 | +1 646-555-0188 |

### EMPLOYEE
| e_id | ssn | fname | mname | lname | address | phone | email | dob | gender | nationality | position | salary | branch_no |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1001 | 12345678901234 | John | Michael | Smith | 12 Madison Avenue, New York | +1 212-555-0101 | johnsmith@example.com | 1990-04-25 | M | American | Branch Manager | 9000.00 | 10 |
| 1002 | 11234567890123 | Emily | Rose | Johnson | 45 Park Avenue, New York | +1 212-555-0123 | emilyrose@example.com | 1995-09-12 | F | American | Customer Service Representative | 7500.00 | 12 |
| 1003 | 11123456789012 | David | Allen | Brown | 78 Lexington Avenue, New York | +1 212-555-0145 | davidbrown@example.com | 1988-07-18 | M | American | Financial Analyst | 11000.00 | 14 |

### CLIENT
| ssn | fname | mname | lname | city | street | phone | email | dob | gender | nationality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 98765432101234 | Sarah | Jane | Williams | NY | 33 7th Avenue | +1 212-555-0188 | sarahjane@example.com | 1999-01-01 | F | American |
| 99876543210987 | Robert | James | Davis | NY | 150 Columbus Circle | +1 212-555-0176 | robertdavis@example.com | 2000-07-19 | M | British |
| 99987654321098 | Olivia | Grace | Miller | NY | 90 Wall Street | +1 212-555-0159 | oliviamiller@example.com | 1980-04-30 | F | British |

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

## SQL Implementation
The database was implemented using **Oracle SQL**. The SQL scripts are available in the [database](database) folder, and should be run in order: [schema.sql](database/schema.sql), [data.sql](database/data.sql), [views.sql](database/views.sql), [procedures.sql](database/procedures.sql), [functions.sql](database/functions.sql), then [triggers.sql](database/triggers.sql). The scripts are run as the `bank` user, or the current schema is set with `ALTER SESSION SET CURRENT_SCHEMA = bank;`.

- **Schema** — [schema.sql](database/schema.sql) includes:
  - Creation of all main entities:
    - Client
    - Account
    - Card
    - Loan
    - Transaction
    - Employee
    - Branch
  - Creation of relationship tables to handle:
    - Many-to-many relationships:
      - Branch_Offers_Loans
      - Branch_Offers_Transactions
      - Client_Makes_Transactions
    - Multivalued attributes:
      - Branch_Phone
  - Use of constraints such as:
    - PRIMARY KEY
    - FOREIGN KEY
    - NOT NULL
    - UNIQUE
    - CHECK
    - DEFAULT
  - In total, the schema creates **eleven tables**: the seven main tables, the three associative tables, and Branch_Phone. It also handles the circular relationship between Branch and Employee, where `Branch.Mgr_Id` references `Employee.Emp_ID` and `Employee.Branch_NO` references Branch. The sender and receiver accounts in Transaction are nullable, because a deposit has no sender and a withdrawal has no receiver.

- **Sample data** — [data.sql](database/data.sql) includes:
  - Sample data inserted in an order that respects the foreign keys, ending with a `COMMIT`
  - Client (10), Branch (3), Employee (8), and Branch_Phone (4)
  - Account (12), Card (10), and Loan (8)
  - Transaction (20), Branch_Offers_Loans (8), Branch_Offers_Transactions (20), and Client_Makes_Transactions (20)
  - Branch managers are assigned after the employees are inserted, using `UPDATE` on Branch

- **Views** — [views.sql](database/views.sql) includes:
  - `v_client_accounts`: each client with the full name, number of accounts, and total balance
  - `v_active_loans`: active loans with the client name and offering branch
  - `v_branch_transactions`: number of transactions and total amount per branch and currency
  - `v_branch_info`: each branch with the manager name, number of employees, and total salaries
  - `v_client_transactions`: each transaction with the client who made it

- **Procedures** — [procedures.sql](database/procedures.sql) includes:
  - `seq_txn`: a sequence that generates new transaction numbers
  - `sp_log_transaction`: a helper procedure that logs a transaction and links it to the client and, optionally, the branch
  - `sp_deposit`: deposits an amount into an active account and logs the transaction
  - `sp_withdraw`: withdraws an amount from an active account if the balance is sufficient, and logs the transaction
  - `sp_transfer`: transfers an amount between two active accounts with the same currency, and logs the transaction
  - Validation of the amount, account status, balance, currencies, and that the two accounts in a transfer are different, with account rows locked using `FOR UPDATE`

- **Functions** — [functions.sql](database/functions.sql) includes:
  - `fn_account_balance`: returns the balance of an account
  - `fn_monthly_installment`: returns the monthly installment of a loan
  - `fn_client_age`: returns the age of a client in years

- **Triggers** — [triggers.sql](database/triggers.sql) is currently empty, and is planned for validation and auditing triggers.

Full documentation of every SQL file and database object is available in [docs/ex.md](docs/ex.md).

The design documents are available in the [docs](docs) folder:
- [BankDB-ER-Diagram.jpg](docs/BankDB-ER-Diagram.jpg)
- [BankDB-Relational-Mapping.jpg](docs/BankDB-Relational-Mapping.jpg)

## Authors
- Moaz Elimy
- Yousuf Mahmoud
- Yousuf Sameh
- Yousuf Abdullah
