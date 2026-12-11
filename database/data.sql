-- ============================================================
-- Bank Management System - Sample Data
-- Run after schema.sql
-- ============================================================

-- ========== Client ==========
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100001','Ahmed','Mohamed','Hassan','Cairo','Tahrir St','201001234501','ahmed.hassan@example.com',DATE '1995-03-12','M','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100002','Sara','Ali','Ibrahim','Giza','Haram St','201001234502','sara.ibrahim@example.com',DATE '1998-07-25','F','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100003','Omar','Khaled','Mahmoud','Alexandria','Corniche Rd','201001234503','omar.mahmoud@example.com',DATE '1992-11-02','M','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100004','Mona','Hassan','Salem','Mansoura','El Gomhoria St','201001234504','mona.salem@example.com',DATE '1990-01-18','F','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100005','Youssef','Adel','Nabil','Tanta','El Geish St','201001234505','youssef.nabil@example.com',DATE '2000-05-30','M','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100006','Nour','Samir','Fathy','Cairo','Nasr City Rd','201001234506','nour.fathy@example.com',DATE '1997-09-09','F','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100007','Karim','Tarek','Zaki','Giza','Dokki St','201001234507','karim.zaki@example.com',DATE '1988-12-21','M','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100008','Hana','Mostafa','Gamal','Alexandria','Smouha St','201001234508','hana.gamal@example.com',DATE '1993-04-14','F','Jordanian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100009','Mahmoud','Ashraf','Saad','Aswan','Corniche St','201001234509','mahmoud.saad@example.com',DATE '1985-08-03','M','Egyptian');
INSERT INTO Client (SSN, Fname, Mname, Lname, City, Street, Phone, Email, DOB, Gender, Nationality) VALUES
('29001010100010','Laila','Wael','Fouad','Luxor','Karnak St','201001234510','laila.fouad@example.com',DATE '1996-02-27','F','Egyptian');

-- ========== Branch ==========
INSERT INTO Branch (Branch_No, Branch_Address, Manager_E_Id) VALUES (1, '12 Tahrir Square, Cairo', NULL);
INSERT INTO Branch (Branch_No, Branch_Address, Manager_E_Id) VALUES (2, '45 Corniche Road, Alexandria', NULL);
INSERT INTO Branch (Branch_No, Branch_Address, Manager_E_Id) VALUES (3, '8 El Gomhoria St, Mansoura', NULL);

-- ========== Employee ==========
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1001,'28001000100001','Hossam','Ibrahim','Farouk','Cairo','201112345001','hossam.farouk@bank.com',DATE '1980-02-10','M','Egyptian','Branch Manager',25000,1);
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1002,'28001000100002','Dina','Samy','Lotfy','Giza','201112345002','dina.lotfy@bank.com',DATE '1992-06-15','F','Egyptian','Teller',9000,1);
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1003,'28001000100003','Amr','Fathy','Rashad','Cairo','201112345003','amr.rashad@bank.com',DATE '1989-09-23','M','Egyptian','Account Officer',12000,1);
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1004,'28001000100004','Rania','Hany','Mounir','Alexandria','201112345004','rania.mounir@bank.com',DATE '1983-04-05','F','Egyptian','Branch Manager',24000,2);
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1005,'28001000100005','Tamer','Nader','Sobhy','Alexandria','201112345005','tamer.sobhy@bank.com',DATE '1994-12-01','M','Egyptian','Teller',8500,2);
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1006,'28001000100006','Yara','Essam','Kamal','Alexandria','201112345006','yara.kamal@bank.com',DATE '1996-08-19','F','Egyptian','Customer Service',8000,2);
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1007,'28001000100007','Walid','Gamal','Helmy','Mansoura','201112345007','walid.helmy@bank.com',DATE '1981-11-11','M','Egyptian','Branch Manager',23000,3);
INSERT INTO Employee (E_Id, SSN, Fname, Mname, Lname, Address, Phone, Email, DOB, Gender, Nationality, Position, Salary, Branch_No) VALUES
(1008,'28001000100008','Salma','Reda','Anwar','Mansoura','201112345008','salma.anwar@bank.com',DATE '1995-03-30','F','Egyptian','Teller',8700,3);

-- ========== Assign branch managers ==========
UPDATE Branch SET Manager_E_Id = 1001 WHERE Branch_No = 1;
UPDATE Branch SET Manager_E_Id = 1004 WHERE Branch_No = 2;
UPDATE Branch SET Manager_E_Id = 1007 WHERE Branch_No = 3;

-- ========== Branch_Phone ==========
INSERT INTO Branch_Phone (Branch_No, Phone) VALUES (1, '20225550101');
INSERT INTO Branch_Phone (Branch_No, Phone) VALUES (1, '20225550102');
INSERT INTO Branch_Phone (Branch_No, Phone) VALUES (2, '20335550201');
INSERT INTO Branch_Phone (Branch_No, Phone) VALUES (3, '20505550301');

-- ========== Account ==========
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000001,'EG380019000500000000263180001',15000.50,'EGP','Savings','Active',DATE '2024-01-15','29001010100001',1);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000002,'EG380019000500000000263180002',8200.00,'EGP','Current','Active',DATE '2024-02-10','29001010100001',1);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000003,'EG380019000500000000263180003',32000.75,'EGP','Savings','Active',DATE '2023-11-05','29001010100002',1);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000004,'EG380019000500000000263180004',4500.00,'EGP','Current','Active',DATE '2022-06-20','29001010100003',2);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000005,'EG380019000500000000263180005',120000.00,'EGP','Current','Active',DATE '2022-09-01','29001010100003',2);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000006,'EG380019000500000000263180006',56000.00,'EGP','Savings','Active',DATE '2021-03-18','29001010100004',1);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000007,'EG380019000500000000263180007',0.00,'EGP','Current','Frozen',DATE '2023-08-12','29001010100005',2);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000008,'EG380019000500000000263180008',2500.25,'USD','Savings','Active',DATE '2024-05-30','29001010100006',1);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000009,'EG380019000500000000263180009',250000.00,'EGP','Fixed_Deposit','Active',DATE '2020-10-10','29001010100007',3);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000010,'EG380019000500000000263180010',18000.00,'EGP','Current','Active',DATE '2024-07-07','29001010100008',2);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000011,'EG380019000500000000263180011',78000.00,'EGP','Savings','Active',DATE '2019-12-25','29001010100009',3);
INSERT INTO Account (Account_No, IBAN, Balance, Currency, Account_Type, Account_Status, Created_Date, Client_SSN, Branch_No) VALUES
(1000000012,'EG380019000500000000263180012',100.00,'EGP','Savings','Closed',DATE '2022-04-04','29001010100010',3);

-- ========== Card ==========
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(1,'tok_4f8a2c1e9b7d','8300','Debit',DATE '2028-01-31',1000000001);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(2,'tok_a91d3f6c2e40','8090','Credit',DATE '2029-06-30',1000000001);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(3,'tok_77b5e0d4c318','4202','Debit',DATE '2027-11-30',1000000003);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(4,'tok_0c6f1a8b3d52','1104','Debit',DATE '2028-09-30',1000000004);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(5,'tok_9e2b7c4d1f60','9876','Credit',DATE '2027-03-31',1000000006);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(6,'tok_3d8e5a2f7b14','1357','Prepaid',DATE '2026-12-31',1000000007);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(7,'tok_6b1c9e4a2d83','2468','Debit',DATE '2029-05-31',1000000008);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(8,'tok_e5a7d3f0c1b9','3579','Credit',DATE '2028-10-31',1000000009);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(9,'tok_2f4b8d6a0e71','1590','Debit',DATE '2029-07-31',1000000010);
INSERT INTO Card (Card_Id, Card_Token, Card_Last4, Card_Type, Exp_Date, Account_No) VALUES
(10,'tok_c8a0e6b2d5f3','7531','Debit',DATE '2027-12-31',1000000011);

-- ========== Transactions ==========
-- Deposit: From_Account is NULL, To_Account is the credited account.
-- Withdraw: From_Account is the debited account, To_Account is NULL.
-- Transfer: both accounts are set.
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Deposit', TIMESTAMP '2025-01-05 09:30:00 +02:00', 5000.00, NULL, 1000000001);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Withdraw', TIMESTAMP '2025-01-10 11:15:00 +02:00', 1000.00, 1000000001, NULL);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Transfer', TIMESTAMP '2025-02-01 13:45:00 +02:00', 2500.00, 1000000001, 1000000003);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Deposit', TIMESTAMP '2025-02-15 10:00:00 +02:00', 12000.00, NULL, 1000000005);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Withdraw', TIMESTAMP '2025-03-03 16:20:00 +02:00', 700.00, 1000000004, NULL);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Transfer', TIMESTAMP '2025-03-20 12:10:00 +02:00', 3000.00, 1000000006, 1000000004);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Deposit', TIMESTAMP '2025-04-02 08:55:00 +02:00', 200.00, NULL, 1000000008);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Transfer', TIMESTAMP '2025-04-18 15:30:00 +02:00', 15000.00, 1000000009, 1000000005);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Withdraw', TIMESTAMP '2025-05-09 09:05:00 +02:00', 2000.00, 1000000010, NULL);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Deposit', TIMESTAMP '2025-05-25 14:40:00 +02:00', 8000.00, NULL, 1000000011);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Transfer', TIMESTAMP '2025-06-14 10:25:00 +02:00', 1200.00, 1000000002, 1000000010);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Withdraw', TIMESTAMP '2025-07-01 11:50:00 +02:00', 500.00, 1000000003, NULL);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Deposit', TIMESTAMP '2025-07-22 13:05:00 +02:00', 10000.00, NULL, 1000000006);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Transfer', TIMESTAMP '2025-08-08 09:45:00 +02:00', 4500.00, 1000000011, 1000000009);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Withdraw', TIMESTAMP '2025-09-12 16:30:00 +02:00', 150.00, 1000000008, NULL);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Deposit', TIMESTAMP '2025-10-01 10:10:00 +02:00', 3000.00, NULL, 1000000002);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Transfer', TIMESTAMP '2025-10-19 12:35:00 +02:00', 800.00, 1000000003, 1000000001);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Withdraw', TIMESTAMP '2025-11-11 15:20:00 +02:00', 3500.00, 1000000005, NULL);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Deposit', TIMESTAMP '2025-11-28 09:00:00 +02:00', 6000.00, NULL, 1000000009);
INSERT INTO Transactions (Transaction_Type, Transaction_Date, Transaction_Amount, From_Account, To_Account) VALUES
('Transfer', TIMESTAMP '2025-12-05 11:55:00 +02:00', 2200.00, 1000000010, 1000000002);

COMMIT;

-- Keep the identity generators ahead of the explicitly inserted sample IDs.
ALTER TABLE Branch       MODIFY (Branch_No      GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE Employee     MODIFY (E_Id           GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE Account      MODIFY (Account_No     GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE Card         MODIFY (Card_Id        GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE Transactions MODIFY (Transaction_No GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));

ALTER SESSION SET CURRENT_SCHEMA = bank;

SELECT 'Client' t, COUNT(*) c FROM Client
UNION ALL SELECT 'Branch', COUNT(*) FROM Branch
UNION ALL SELECT 'Employee', COUNT(*) FROM Employee
UNION ALL SELECT 'Branch_Phone', COUNT(*) FROM Branch_Phone
UNION ALL SELECT 'Account', COUNT(*) FROM Account
UNION ALL SELECT 'Card', COUNT(*) FROM Card
UNION ALL SELECT 'Transactions', COUNT(*) FROM Transactions;

SELECT Branch_No, Manager_E_Id FROM Branch ORDER BY Branch_No;
