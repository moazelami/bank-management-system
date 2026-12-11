ALTER SESSION SET CURRENT_SCHEMA = bank;


CREATE OR REPLACE VIEW v_client_accounts AS
SELECT
    c.SSN,
    c.Fname || ' ' || c.Mname || ' ' || c.Lname AS Full_Name,
    COUNT(a.Account_No)       AS Accounts_Count,
    NVL(SUM(a.Balance), 0)    AS Total_Balance
FROM Client c
LEFT JOIN Account a ON a.Client_SSN = c.SSN
GROUP BY c.SSN, c.Fname, c.Mname, c.Lname;


CREATE OR REPLACE VIEW v_account_cards AS
SELECT
    c.Card_Id,
    c.Card_Last4,
    c.Card_Type,
    c.Exp_Date,
    a.Account_No,
    a.IBAN,
    cl.SSN AS Client_SSN,
    cl.Fname || ' ' || cl.Lname AS Client_Name,
    b.Branch_No,
    b.Branch_Address
FROM Card c
JOIN Account a ON a.Account_No = c.Account_No
JOIN Client cl ON cl.SSN = a.Client_SSN
JOIN Branch b  ON b.Branch_No = a.Branch_No;


CREATE OR REPLACE VIEW v_branch_transactions AS
SELECT
    b.Branch_No,
    b.Branch_Address,
    a.Currency,
    COUNT(t.Transaction_No)   AS Transactions_Count,
    SUM(t.Transaction_Amount) AS Total_Amount
FROM Transactions t
JOIN Account a ON a.Account_No = NVL(t.From_Account, t.To_Account)
JOIN Branch b  ON b.Branch_No = a.Branch_No
GROUP BY b.Branch_No, b.Branch_Address, a.Currency;


CREATE OR REPLACE VIEW v_branch_info AS
SELECT
    b.Branch_No,
    b.Branch_Address,
    m.Fname || ' ' || m.Lname AS Manager_Name,
    (SELECT COUNT(*) FROM Employee e WHERE e.Branch_No = b.Branch_No)              AS Employees_Count,
    (SELECT NVL(SUM(e.Salary), 0) FROM Employee e WHERE e.Branch_No = b.Branch_No) AS Total_Salaries
FROM Branch b
LEFT JOIN Employee m ON m.E_Id = b.Manager_E_Id;


CREATE OR REPLACE VIEW v_client_transactions AS
SELECT
    t.Transaction_No,
    t.Transaction_Type,
    t.Transaction_Date,
    t.Transaction_Amount,
    cf.SSN AS From_Client_SSN,
    cf.Fname || ' ' || cf.Lname AS From_Client_Name,
    ct.SSN AS To_Client_SSN,
    ct.Fname || ' ' || ct.Lname AS To_Client_Name
FROM Transactions t
LEFT JOIN Account af ON af.Account_No = t.From_Account
LEFT JOIN Client cf  ON cf.SSN = af.Client_SSN
LEFT JOIN Account at ON at.Account_No = t.To_Account
LEFT JOIN Client ct  ON ct.SSN = at.Client_SSN;


SELECT * FROM v_client_accounts;
SELECT * FROM v_account_cards;
SELECT * FROM v_branch_transactions;
SELECT * FROM v_branch_info;
SELECT * FROM v_client_transactions ORDER BY Transaction_No;
