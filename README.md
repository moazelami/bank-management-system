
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
- Six entities representing the main components
- Six relationships:
  - Five one-to-many relationships
  - One one-to-one relationship

```mermaid
erDiagram
    BRANCH {
        int Branch_NO PK
        string Branch_Address
        string Phone "multivalued"
        int Manager_E_ID FK "unique, Manage 1:1"
    }
    EMPLOYEE {
        int E_ID PK
        string SSN UK
        string FName
        string MName
        string LName
        string Address
        string Phone
        string Email
        date DOB
        string Gender
        string Nationality
        string Position
        decimal Salary
        int Branch_NO FK "Work_In"
    }
    CLIENT {
        string SSN PK
        string FName
        string MName
        string LName
        string City
        string Street
        string Phone
        string Email
        date DOB
        string Gender
        string Nationality
    }
    ACCOUNT {
        int Account_NO PK
        string IBAN UK
        decimal Balance
        string Currency
        string Account_Type
        string Account_Status
        date Created_Date
        string Client_SSN FK "Has"
        int Branch_NO FK "Opened_At"
    }
    CARD {
        int Card_NO PK
        string Card_Type
        date Exp_Date
        int Account_NO FK "Has_Card"
    }
    TRANSACTION {
        int Transaction_NO PK
        string Transaction_Type
        date Transaction_Date
        decimal Transaction_Amount
        int Account_NO FK "Perform"
    }

    EMPLOYEE |o--|| BRANCH : "Manage (1:1)"
    BRANCH ||--|{ EMPLOYEE : "Work_In (1:N)"
    BRANCH ||--o{ ACCOUNT : "Opened_At (1:N)"
    CLIENT ||--o{ ACCOUNT : "Has (1:N)"
    ACCOUNT ||--o{ CARD : "Has_Card (1:N)"
    ACCOUNT ||--o{ TRANSACTION : "Perform (1:N)"
```

## Mapping 
The relational mapping shows how the ER diagram is converted into database tables.  

![Mapping](docs/BankDB-Relational-Mapping.jpg)  

## Normalization
The design follows normalization rules up to 3NF.  

**🔴 Note: The data used in the normalization pictures are not real and its used for illustration purposes.**

![Normalization](docs/BankDB-Normalization-Picture1.jpg)
![Normalization](docs/BankDB-Normalization-Picture2.jpg)  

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
- [BankDB-Relational-Mapping.jpg](docs/BankDB-Relational-Mapping.jpg)
- [BankDB-Normalization-Picture1.jpg](docs/BankDB-Normalization-Picture1.jpg)
- [BankDB-Normalization-Picture2.jpg](docs/BankDB-Normalization-Picture2.jpg)

## Authors
- Moaz Elimy
- Yousuf Mahmoud
- Yousuf Sameh
- Yousuf Abdullah
