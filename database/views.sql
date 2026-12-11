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
SELECT * FROM v_branch_transactions;
SELECT * FROM v_client_transactions ORDER BY Transaction_No;
