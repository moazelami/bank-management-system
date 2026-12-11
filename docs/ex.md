# Bank Management System: Database Documentation

مشروع قاعدة بيانات بنك على **Oracle** (شغال في Docker). الملف ده بيشرح كل ملف في فولدر `<span>database/</span>` وكل Object جواه.

## هيكل المشروع

```
bank-management-system/
├── database/
│   ├── 01_schema.sql       ← الجداول والـ Constraints
│   ├── 02_data.sql         ← البيانات التجريبية
│   ├── 03_views.sql        ← الـ Views
│   ├── 04_procedures.sql   ← الـ Sequence والـ Procedures
│   ├── 05_functions.sql    ← الـ Functions
│   └── 06_triggers.sql     ← الـ Triggers (لسه)
├── backend/                ← Express + oracledb (لسه)
├── frontend/               ← الـ Forms والـ Reports (لسه)
├── docs/                   ← صورة الـ ER والـ Relational Mapping
└── README.md
```

## ترتيب التشغيل

الملفات لازم تتشغل بالترتيب، لأن كل ملف بيعتمد على اللي قبله:

1. `<span>01_schema.sql</span>`
2. `<span>02_data.sql</span>`
3. `<span>03_views.sql</span>`
4. `<span>04_procedures.sql</span>`
5. `<span>05_functions.sql</span>`
6. `<span>06_triggers.sql</span>`

شغّل كل ملف كـ **Script** (F5 في SQL Developer)، من connection بـ user `<span>bank</span>`. ولو الـ connection على user تاني، ابدأ بـ:

```sql
ALTER SESSION SET CURRENT_SCHEMA = bank;
```

---

## 1. `<span>01_schema.sql</span>`: الجداول

بيعمل **11 جدول**. الـ Constraints المستخدمة: `<span>PRIMARY KEY</span>` و `<span>FOREIGN KEY</span>` و `<span>NOT NULL</span>` و `<span>UNIQUE</span>` و `<span>CHECK</span>` و `<span>DEFAULT</span>`. أنواع البيانات: `<span>NUMBER</span>` و `<span>VARCHAR2</span>` و `<span>CHAR</span>` و `<span>DATE</span>` و `<span>INTEGER</span>`.

### الجداول الأساسية


| الجدول               | وظيفته                    | أهم الـ Constraints                                                                                                                                                                                                                                                                                                  |
| -------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<span>Client</span>`      | بيانات العملاء     | `<span>SSN</span>`PK،`<span>Gender</span>`CHECK (`<span>M</span>`/`<span>F</span>`)                                                                                                                                                                                                                                       |
| `<span>Account</span>`     | حسابات العملاء     | `<span>Client_SSN</span>`FK مع`<span>ON DELETE CASCADE</span>`،`<span>IBAN</span>`UNIQUE،`<span>Account_Status</span>`CHECK (`<span>Active</span>`/`<span>Inactive</span>`)،`<span>Account_Type</span>`CHECK (`<span>Savings</span>`/`<span>Current</span>`/`<span>Business</span>`)،`<span>Balance</span>`DEFAULT 0 |
| `<span>Card</span>`        | كروت العملاء         | `<span>Card_Type</span>`CHECK (`<span>Debit</span>`/`<span>Credit</span>`/`<span>Prepaid</span>`)،`<span>PIN</span>`بين 1000 و 9999،`<span>CVC</span>`بين 100 و 999                                                                                                                                              |
| `<span>Loan</span>`        | القروض                    | `<span>Loan_Amount > 0</span>`،`<span>Repayment_term_Month > 0</span>`،`<span>Loan_Status</span>`CHECK (`<span>Active</span>`/`<span>Completed</span>`)،`<span>Loan_Type</span>`CHECK (4 أنواع)                                                                                                                    |
| `<span>Transaction</span>` | العمليات المالية | `<span>Transaction_Type</span>`CHECK (`<span>Withdraw</span>`/`<span>Deposit</span>`/`<span>Transfer</span>`)،`<span>Transaction_Amount > 0</span>`،`<span>Sender_account</span>`و`<span>Receiver_account</span>`FK على`<span>Account</span>`وممكن يكونوا`<span>NULL</span>`                              |
| `<span>Employee</span>`    | الموظفين                | `<span>SSN</span>`و`<span>Email</span>`UNIQUE،`<span>Salary > 0</span>`،`<span>Branch_NO</span>`FK على`<span>Branch</span>`                                                                                                                                                                                          |
| `<span>Branch</span>`      | الفروع                    | `<span>Mgr_Id</span>`FK على`<span>Employee</span>`(nullable)                                                                                                                                                                                                                                                            |

### جداول الربط


| الجدول                              | بيربط إيه                                     | النوع                                                                                      |
| ----------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `<span>Branch_Phone</span>`               | تليفونات الفرع                           | PK مركّب (`<span>Branch_NO</span>`,`<span>Phone</span>`)،`<span>ON DELETE CASCADE</span>` |
| `<span>Branch_Offers_Loans</span>`        | الفرع بالقروض اللي بيقدمها     | M:N                                                                                             |
| `<span>Branch_Offers_Transactions</span>` | الفرع بالعمليات اللي بيعملها | M:N                                                                                             |
| `<span>Client_Makes_Transactions</span>`  | العميل بالعمليات اللي عملها   | M:N                                                                                             |

### العلاقات

* `<span>Client</span>` 1:N `<span>Account</span>`، و `<span>Client</span>` 1:N `<span>Card</span>`، و `<span>Client</span>` 1:N `<span>Loan</span>`
* `<span>Branch</span>` 1:N `<span>Employee</span>`
* `<span>Branch.Mgr_Id</span>` يشاور على `<span>Employee.Emp_ID</span>` (مدير الفرع)
* `<span>Transaction</span>` بتشاور على `<span>Account</span>` مرتين (المُرسل والمستلم)

### ملاحظات تصميم

* **`<span>Branch</span>` و `<span>Employee</span>` بيشاوروا على بعض:** الفرع محتاج مدير والموظف محتاج فرع. الحل إن `<span>Mgr_Id</span>` يبقى nullable، وإن الـ FK بتاع `<span>Employee.Branch_NO</span>` يتضاف بعد إنشاء الجدولين بـ `<span>ALTER TABLE</span>`.
* **`<span>Sender_account</span>` و `<span>Receiver_account</span>` nullable:** الإيداع ملوش مُرسل، والسحب ملوش مستلم.
* **`<span>PIN</span>` و `<span>CVC</span>` أرقام:** القيد بيرفض الأرقام اللي بتبدأ بصفر (زي `0123`). ده قيد معروف في التصميم.

---

## 2. `<span>02_data.sql</span>`: البيانات التجريبية

بيدخل بيانات واقعية بترتيب يحترم الـ Foreign Keys:


| الجدول                              | عدد الصفوف |
| ----------------------------------------- | ------------------- |
| `<span>Client</span>`                     | 10                  |
| `<span>Branch</span>`                     | 3                   |
| `<span>Employee</span>`                   | 8                   |
| `<span>Branch_Phone</span>`               | 4                   |
| `<span>Account</span>`                    | 12                  |
| `<span>Card</span>`                       | 10                  |
| `<span>Loan</span>`                       | 8                   |
| `<span>Transaction</span>`                | 20                  |
| `<span>Branch_Offers_Loans</span>`        | 8                   |
| `<span>Branch_Offers_Transactions</span>` | 20                  |
| `<span>Client_Makes_Transactions</span>`  | 20                  |

**ترتيب الإدخال:**`<span>Client</span>` ثم `<span>Branch</span>` (مع `<span>Mgr_Id = NULL</span>`) ثم `<span>Employee</span>` ثم `<span>UPDATE Branch</span>` لتعيين المديرين، وبعدها باقي الجداول. بينتهي بـ `<span>COMMIT</span>`.

---

## 3. `<span>03_views.sql</span>`: الـ Views

الـ View هو Query متسجل باسم، بيتعامل معاه كأنه جدول. بنستخدمهم عشان نخبي الـ JOINs المعقدة ونقدم بيانات جاهزة للـ Forms والـ Reports.


| الـ View                          | بيعرض إيه                                                                          | التقنية                                                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<span>v_client_accounts</span>`     | لكل عميل: الاسم الكامل وعدد حساباته ومجموع أرصدته | `<span>LEFT JOIN</span>`+`<span>GROUP BY</span>`+`<span>NVL</span>`(العميل اللي ملوش حساب بيظهر بصفر)                        |
| `<span>v_active_loans</span>`        | القروض`<span>Active</span>`مع اسم العميل وعنوان الفرع          | `<span>JOIN</span>`على 4 جداول                                                                                                                  |
| `<span>v_branch_transactions</span>` | لكل فرع وعملة: عدد العمليات ومجموع المبالغ              | `<span>JOIN</span>`+`<span>GROUP BY</span>`، وبيفصل العملات عشان`<span>EGP</span>`و`<span>USD</span>`ما يتجمعوش مع بعض |
| `<span>v_branch_info</span>`         | لكل فرع: اسم المدير وعدد الموظفين ومجموع المرتبات | `<span>LEFT JOIN</span>`+ Subqueries                                                                                                                    |
| `<span>v_client_transactions</span>` | كل عملية مع اسم العميل اللي عملها                               | `<span>JOIN</span>`على 3 جداول                                                                                                                  |

---

## 4. `<span>04_procedures.sql</span>`: الـ Sequence والـ Procedures

الـ Procedure هو كود PL/SQL متسجل بيتنادى باسمه. بنستخدمه للعمليات اللي فيها أكتر من خطوة لازم يتموا مع بعض (تعديل الرصيد + تسجيل العملية).

### `<span>seq_txn</span>` (Sequence)

عداد بيدي رقم جديد لكل Transaction، بيبدأ من 21 لأن عندنا 20 عملية في الداتا. رقم العملية بيتركّب كده: `<span>'TXN' || LPAD(seq_txn.NEXTVAL, 9, '0')</span>` (12 حرف).

### `<span>sp_log_transaction</span>`: Procedure مساعد

بيتنادى من باقي الـ Procedures، مش من المستخدم مباشرة. بيعمل 3 حاجات:

1. يسجل العملية في `<span>Transaction</span>`
2. يربطها بالعميل في `<span>Client_Makes_Transactions</span>` (صاحب حساب المُرسل، ولو مفيش مُرسل فصاحب المستلم)
3. يربطها بالفرع في `<span>Branch_Offers_Transactions</span>` لو الفرع اتبعت


| Parameter                                         | الوصف                                                             |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| `<span>p_type</span>`                             | نوع العملية                                                  |
| `<span>p_amount</span>`                           | المبلغ                                                           |
| `<span>p_currency</span>`                         | العملة                                                           |
| `<span>p_sender</span>`/`<span>p_receiver</span>` | حساب المُرسل / المستلم (ممكن`<span>NULL</span>`) |
| `<span>p_branch</span>`                           | رقم الفرع (اختياري)                                     |

### `<span>sp_deposit(p_account_no, p_amount, p_branch)</span>`: إيداع

1. يتأكد إن المبلغ أكبر من صفر
2. يقفل صف الحساب (`<span>FOR UPDATE</span>`) ويقرأ العملة والحالة
3. يتأكد إن الحساب `<span>Active</span>`
4. يزود الرصيد
5. يسجل العملية ويعمل `<span>COMMIT</span>`

### `<span>sp_withdraw(p_account_no, p_amount, p_branch)</span>`: سحب

نفس خطوات الإيداع، لكن بيتأكد كمان إن **الرصيد يكفي**، وبينقص الرصيد بدل ما يزوده.

### `<span>sp_transfer(p_from, p_to, p_amount, p_branch)</span>`: تحويل

1. يتأكد إن المبلغ صالح وإن الحسابين مختلفين
2. يقفل الحسابين ويقرأ بياناتهم
3. يتأكد إن الحسابين `<span>Active</span>` وإن **عملتهم واحدة** وإن رصيد المُرسل كافي
4. يخصم من الأول ويضيف للتاني
5. يسجل العملية ويعمل `<span>COMMIT</span>`

### أكواد الأخطاء


| الكود            | المعنى                                        |
| --------------------- | --------------------------------------------------- |
| `<span>-20001</span>` | المبلغ لازم يكون أكبر من صفر |
| `<span>-20002</span>` | الحساب غير نشط                          |
| `<span>-20003</span>` | الحساب غير موجود                      |
| `<span>-20004</span>` | الرصيد غير كافي                        |
| `<span>-20005</span>` | التحويل لنفس الحساب                |
| `<span>-20006</span>` | الحسابين بعملات مختلفة          |

### ملاحظات تصميم

* **الرصيد بيتعدل جوه الـ Procedures بس.** الـ Triggers هتستخدم للـ validation والـ audit، مش لتعديل الرصيد، عشان ما يتعدلش مرتين.
* لو حصل error في نص العملية، مفيش `<span>COMMIT</span>` فالتعديل ما بيتثبتش.
* **`<span>FOR UPDATE</span>`** بيمنع عمليتين في نفس اللحظة من إنهم يبوّظوا الرصيد.

---

## 5. `<span>05_functions.sql</span>`: الـ Functions

الـ Function بترجّع قيمة (`<span>RETURN</span>`) وبتتنادى جوه `<span>SELECT</span>`. الـ Procedure بتنفذ شغل ومش بترجّع قيمة.


| الـ Function                       | Parameter                   | بترجّع إيه                                                                                                                                      |
| ------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<span>fn_account_balance</span>`     | `<span>p_account_no</span>` | رصيد الحساب. لو الحساب مش موجود:`<span>-20003</span>`                                                                           |
| `<span>fn_monthly_installment</span>` | `<span>p_loan_no</span>`    | القسط الشهري =`<span>Loan_Amount / Repayment_term_Month</span>`مقرّب لرقمين. لو القرض مش موجود:`<span>-20007</span>` |
| `<span>fn_client_age</span>`          | `<span>p_ssn</span>`        | عمر العميل بالسنين =`<span>TRUNC(MONTHS_BETWEEN(SYSDATE, DOB) / 12)</span>`. لو العميل مش موجود:`<span>-20008</span>`     |

أمثلة الاستخدام:

```sql
SELECT fn_account_balance('1000200030000001') FROM dual;
SELECT fn_monthly_installment(1) FROM dual;
SELECT SSN, Fname, fn_client_age(SSN) AS Age FROM Client;
```

---

## 6. `<span>06_triggers.sql</span>`: الـ Triggers

*لسه ما اتعملش.* الخطة: Trigger لكل جدول (11)، للـ validation والـ audit، من غير ما تعدّل الرصيد.

---

## حالة المتطلبات


| #  | المتطلب                    | الحالة          |
| -- | --------------------------------- | --------------------- |
| 1  | DB Design                         | ✅                    |
| 2  | Normalization                     | ✅                    |
| 3  | Create + Real Data                | ✅                    |
| 4  | All Constraints                   | ✅                    |
| 5  | Data Types                        | ✅                    |
| 6  | Views                             | ✅ (5)                |
| 7  | Procedures                        | ✅ (3 + 1 مساعد) |
| 8  | Functions                         | ✅ (3)                |
| 9  | Trigger لكل جدول           | ⏳                    |
| 10 | 2 Reports                         | ⏳                    |
| 11 | GUI                               | ⏳                    |
| 12 | Form لكل جدول              | ⏳                    |
| 13 | Back & Next                       | ⏳                    |
| 14 | Insert / Update / Delete / Select | ⏳                    |
| 15 | LOV                               | ⏳                    |
| 16 | View report using form            | ⏳                    |
