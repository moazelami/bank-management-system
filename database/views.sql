ALTER SESSION SET CURRENT_SCHEMA = bank;


CREATE OR REPLACE VIEW v_client_accounts AS
SELECT
    c.SSN,
    c.Fname || ' ' || c.Mname || ' ' || c.Lname AS Full_Name,
    COUNT(a.Account_NO)       AS Accounts_Count,
    NVL(SUM(a.Balance), 0)    AS Total_Balance
FROM Client c
LEFT JOIN Account a ON a.Client_SSN = c.SSN
GROUP BY c.SSN, c.Fname, c.Mname, c.Lname;


CREATE OR REPLACE VIEW v_active_loans AS
SELECT
    l.Loan_NO,
    c.Fname || ' ' || c.Lname AS Client_Name,
    l.Loan_Type,
    l.Loan_Amount,
    l.Start_Date,
    l.Due_Date,
    b.Branch_NO,
    b.Branch_Address
FROM Loan l
JOIN Client c              ON c.SSN = l.Client_SSN
JOIN Branch_Offers_Loans bl ON bl.Loan_NO = l.Loan_NO
JOIN Branch b              ON b.Branch_NO = bl.Branch_NO
WHERE l.Loan_Status = 'Active';


CREATE OR REPLACE VIEW v_branch_transactions AS
SELECT
    b.Branch_NO,
    b.Branch_Address,
    t.Currency,
    COUNT(t.Transaction_NO)      AS Transactions_Count,
    SUM(t.Transaction_Amount)    AS Total_Amount
FROM Branch b
JOIN Branch_Offers_Transactions bt ON bt.Branch_NO = b.Branch_NO
JOIN Transaction t                 ON t.Transaction_NO = bt.Transaction_NO
GROUP BY b.Branch_NO, b.Branch_Address, t.Currency;


CREATE OR REPLACE VIEW v_branch_info AS
SELECT
    b.Branch_NO,
    b.Branch_Address,
    m.Fname || ' ' || m.Lname AS Manager_Name,
    (SELECT COUNT(*) FROM Employee e WHERE e.Branch_NO = b.Branch_NO)              AS Employees_Count,
    (SELECT NVL(SUM(e.Salary), 0) FROM Employee e WHERE e.Branch_NO = b.Branch_NO) AS Total_Salaries
FROM Branch b
LEFT JOIN Employee m ON m.Emp_ID = b.Mgr_Id;


CREATE OR REPLACE VIEW v_client_transactions AS
SELECT
    c.SSN,
    c.Fname || ' ' || c.Lname AS Client_Name,
    t.Transaction_NO,
    t.Transaction_Type,
    t.Transaction_Date,
    t.Transaction_Amount,
    t.Currency
FROM Client c
JOIN Client_Makes_Transactions cm ON cm.Client_SSN = c.SSN
JOIN Transaction t                ON t.Transaction_NO = cm.Transaction_NO;




SELECT * FROM v_client_accounts;       
SELECT * FROM v_active_loans;          
SELECT * FROM v_branch_transactions;  
SELECT * FROM v_branch_info;          
SELECT * FROM v_client_transactions; 