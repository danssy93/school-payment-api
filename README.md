# Global Kids Academy: School Financial Management System (SFMS)

Backend API for managing student records, class enrollment, fees, invoices and payments for a single school (Global Kids Academy, 2000+ students, one campus).

**Stack:** NestJS · TypeScript · TypeORM · PostgreSQL · JWT · Swagger

> Scope: single school only. Multi-school (SaaS) support is deliberately deferred.

---

## 1. What This System Does

- Keeps the **single source of truth** for students, guardians, classes and enrollment history.
- Defines **what each class owes** per term (fee structures, discounts, scholarships).
- Generates **invoices** per student per term.
- Records **payments** that the bursary staff confirm manually (POS or bank transfer), with receipts.
- Tracks a **ledger**, produces **reports**, and keeps an **audit trail** of every financial action.

### Core principle

> **No payment exists until a bursary staff member enters it into the system.**
> There is no automatic confirmation. POS and bank transfers are verified by a human first.

---

## 2. Status

| # | Module | Status |
|---|--------|--------|
| 1 | Auth (JWT login via username/email/phone) | Done |
| 2 | User (staff accounts, roles) | Done |
| 3 | Class (classes + arms) | Done |
| 4 | Academic Session (sessions + terms) | Done |
| 5 | Staff Assignment (teacher/bursar to arm) | Done |
| 6 | Student + Guardian + Enrollment | Done (bulk upload parsing pending) |
| 7 | Fee (categories, structures, discounts) | Done |
| 8 | Invoice | In progress (entities + `generateInvoice` drafted) |
| 9 | Payment + Receipt | Not started |
| 10 | Wallet / Transaction ledger | Not started |
| 11 | Report | Not started |
| 12 | Notification | Not started (deferred by design) |
| 13 | Audit | Not started |

---

## 3. Roles and Permissions

| Role | Created by | Notes |
|------|-----------|-------|
| `super_admin` | Seeder only | Never created through the API. Only one exists. |
| `admin` | Super Admin promotes a Bursar | Same as bursar plus destructive/structural actions. |
| `bursar` | Super Admin | Records payments, prints receipts, registers/enrolls students, handles day-to-day finance. |
| `teacher` | Super Admin | **Read-only**, own class only: sees paid/unpaid/balance. |

| Action | Super Admin | Admin | Bursar | Teacher |
|---|:-:|:-:|:-:|:-:|
| Create bursar/teacher | Yes | No | No | No |
| Promote/demote admin | Yes | No | No | No |
| Create fee categories/structures | Yes | Yes | No | No |
| Apply discounts/scholarships | Yes | Yes | No | No |
| Register/enroll/classify students | Yes | Yes | Yes | No |
| Promote students, change arm | Yes | Yes | Yes | No |
| Change student status | Yes | Yes | No | No |
| Record payments, print receipts | Yes | Yes | Yes | No |
| View own class + fee status | Yes | Yes | Yes | Yes |

Staff assignment: a **teacher** can be form teacher of **one** arm at a time. A **bursar** can be assigned to **many** arms (projections, weekly reports, debtor lists, fee drives per arm).

---

## 4. Domain Model

```
Student ──< StudentEnrollment >── ClassArm >── Class
                    │
                    └── AcademicSession / Term

Guardian ──< Student            (one guardian per student, many students per guardian)

FeeCategory ──< FeeStructure >── Class / ClassArm / Term / Session
FeeStructure ──< FeeDiscount >── Student

Invoice ──< InvoiceItem >── FeeStructure
Invoice >── Student / Term / Session / ClassArm

User ──< StaffClassAssignment >── ClassArm  (type: teacher | bursar)
```

### Key rules

**Enrollment**
- A student **never belongs directly to a class**. The enrollment record links student + class arm + session.
- New students are admitted into the class's `new_admission` arm, then **classified** into a real arm (Mercury, Venus, Mars, Jupiter, Earth).
- Promotion is **manual** (bulk promotion supported at end of session). Promotion deactivates the old enrollment and creates a new one for the new session.
- A student can repeat a class, change arm, be withdrawn, suspended, expelled, or return.
- Only one active enrollment per student per session (enforced by a partial unique index).

**Student status:** `active`, `graduated`, `withdrawn`, `suspended`, `expelled`, `alumni`. Graduating moves the student to `alumni` (still searchable, never deleted).

**Admission number:** `GKA/<year>/<0001>`, auto-generated, permanent.

**Fees**
- Everyone in the same class pays the same amount; differences come only from discounts/scholarships.
- `class_arm_id` null means the fee applies to the whole class; set means that arm only (relevant for SS).
- Categories: School Fee, Transport, Hostel, Uniform, Books, PTA, ICT, Transcript, Sportswear (extensible).
- Optional fees (Transport, Hostel, Uniform) are **not auto-assigned**; they apply only when a parent subscribes.

**Discounts:** percentage or fixed; reasons include staff child, scholarship, early payment, lost parent, special consideration. Scholarships: 100%, 50%, or fixed amount.

**Invoices**
- One invoice per student per term. Status: `unpaid`, `partial`, `paid`, `overdue`.
- `balance = total_amount - amount_paid` (computed, not stored).
- Invoice items snapshot the fee name/amounts at generation time.
- Debts from a previous session stay on their own invoices; the dashboard shows the **combined outstanding**.

**Payments (planned)**
- Methods now: POS, bank transfer. Later: Paystack, Flutterwave.
- Installments allowed; one payment can cover several fees; one fee can be paid by several payments.
- Each payment is **allocated** to specific fee items (e.g. 140k to School Fee, 8k to PTA, 2k to Lesson).
- Receipts are never deleted, only **voided** (`status`, `voided_by`, `voided_at`, `void_reason`), and the ledger is reversed.
- Refunds happen outside the system, but are **recorded** here for the audit trail.

---

## 5. Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 15+ (create a database, e.g. `school_payment`)

### Install

```bash
npm install
```

### Environment (`.env`)

```env
APP_NAME="SCHOOL-PAYMENT APP"
API_URL=http://localhost:3000
APP_DEBUG=true
APP_TIMEZONE='Africa/Lagos'
APP_PORT=3000
APP_ENV=develop
APP_SECRET=change-me

DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your-password
DB_NAME=school_payment
```

Never commit `.env`.

### Database

```bash
# apply all migrations
npm run migration:run

# seed the Super Admin (safe to re-run: skips if one exists)
npm run seed
```

Seed data lives in `src/database/seeder/data/super-admin.json`. Use enum **values** (`super_admin`, `active`), not keys.

### Run

```bash
npm run start:dev
```

API base: `http://localhost:3000/api/v1`
Swagger: `http://localhost:3000/api`

---

## 6. Migration Workflow

```bash
# 1. change an entity
# 2. generate
npm run migration:generate -- src/database/migrations/DescribeTheChange
# 3. READ the generated file before running it
# 4. run
npm run migration:run
# 5. verify
npx ts-node -r tsconfig-paths/register node_modules/typeorm/cli.js migration:show -d src/database/datasources.ts
```

Notes learned the hard way:
- Adding a `NOT NULL` column to a table with rows will fail. Add as nullable, backfill, then set `NOT NULL`.
- Use string enum values, not numeric (readable in the database).
- If queries fail with no clear error, run `migration:show` first. A pending migration is the usual cause.
- `synchronize` stays `false`.

---

## 7. Project Structure

```
src/
├── common/            # decorators, guards, filters, utils (ResponseFormat), AppError
├── database/
│   ├── entities/      # TypeORM entities (extend AbstractEntity)
│   ├── enums/
│   ├── migrations/
│   ├── repository/    # BaseRepository + one repository per entity
│   ├── seeder/
│   ├── datasources.ts
│   └── database.module.ts
├── lib/               # CONFIGURATION (reads .env)
└── modules/
    ├── auth/
    ├── user/
    ├── class/
    ├── session/
    ├── assign_staff/
    ├── student/       # students, guardians, enrollment
    ├── fee/
    └── invoice/
```

### Conventions

- Entities extend `AbstractEntity` (`id` uuid, `created_at`, `updated_at`, soft-delete `deleted_at`).
- Every entity exposes `toPayload()` for API responses.
- Controllers: guards + `@Roles()` at **controller level**, plural route names, unique path per method, `@Param` name must match the route.
- Role checks live in controllers/guards, **never** in services.
- Services throw `AppError(message, HttpStatus)`; the global filter shapes the response.
- Decimal columns come back from Postgres as **strings**. Always wrap in `Number()` before arithmetic.
- Dates in DTOs: `@IsDateString` with `string` type.
- Relations in `find` options use the object form: `{ relations: { arms: true } }`.
- Table names are explicit, plural, snake_case. Never use SQL reserved words (`user`, `class`) as table names.

### Response shape

```json
{ "status": true, "message": "...", "data": {} }
```
Errors: `{ "status": false, "statusCode": 400, "message": "...", "timestamp": "..." }`

---

## 8. API Overview

| Area | Base route |
|------|-----------|
| Auth | `/auth` |
| Users | `/user` |
| Classes + arms | `/classes` |
| Sessions | `/sessions` |
| Terms | `/sessions/:session_id/terms` |
| Staff assignment | `/assign-staff` |
| Guardians | `/guardians` |
| Students | `/students` |
| Fee categories | `/fee-categories` |
| Fee structures | `/fee-structures` |
| Fee discounts | `/fee-discounts` |
| Invoices (planned) | `/invoices` |

Full request/response details are in Swagger.

---

## 9. Roadmap (do in this order)

### A. Finish Invoice (current)
- [ ] Add `InvoiceNumberSequence` entity + migration (atomic `INSERT ... ON CONFLICT DO UPDATE`)
- [ ] Wire `generateInvoice` end to end and test (one student with a discount, one without)
- [ ] `bulkGenerateInvoices` per arm (skip students already invoiced)
- [ ] `getAllInvoices` (filters + pagination), `getStudentInvoices`, `findInvoice`
- [ ] `recalculateInvoice` (called after each payment: amount_paid, status, overdue)
- [ ] Optional fee subscriptions (`student_fee_subscriptions`) so Transport/Hostel can reach invoices

### B. Payment + Receipt
- [ ] Payment entity: method (POS/transfer), reference, amount, recorded_by, date
- [ ] Payment allocation table (payment to invoice item)
- [ ] Receipt: number, student, admission no, class, session, amount, balance, method, cashier, date
- [ ] Void receipt (never delete) + ledger reversal
- [ ] Refund record (money moves outside the system)

### C. Wallet / Transaction ledger
- [ ] Credit/debit entries with balance before/after, linked to payments

### D. Reports
- [ ] Daily income, monthly income, outstanding fees, paid students
- [ ] Revenue by class, revenue by term, payment history, student ledger
- [ ] Per-bursar view: weekly collections and debtor list for assigned arms

### E. Audit
- [ ] Log every financial action (who, what, when, old/new data)

### F. Later
- [ ] Excel bulk upload for students (file parsing with `xlsx` + `multer`)
- [ ] Notifications (email/SMS/WhatsApp), triggered by the bursar
- [ ] Paystack / Flutterwave
- [ ] Multi-school support

---

## 10. Known Gaps and Risks

Fix these before real money touches the system:

1. **Race conditions on number generators.** `generateAdmissionNumber` reads, increments, then saves. Two concurrent requests can issue the same number. Use one atomic SQL statement (same pattern as the invoice number).
2. **No transactions around multi-step writes.** Registration (student + enrollment), promotion (deactivate + create), and bulk promote can half-complete on failure. Wrap them in a `QueryRunner` transaction.
3. **No automated tests.** Money code without tests is a liability. Start with invoice calculation (discounts, rounding) and payment allocation.
4. **Money precision.** Decimals arrive as strings and floats are imprecise. Round to 2 dp consistently and consider integer kobo for payments.
5. **Pagination missing** on most list endpoints (only `GET /students` has it). With 2000+ students this matters.
6. **Optional fees** cannot yet reach an invoice (no subscription model).
7. **Bulk student upload** currently accepts JSON; the Excel parsing layer does not exist yet.
8. **Overdue status** needs a scheduled job (or compute at read time).
9. **Authorization scope for teachers/bursars** (own arms only) must be enforced in services/queries, not just by role.
10. `logging: true` in `datasources.ts` should be off outside development.

---

## 11. Working Agreement (to stay focused)

- One module at a time. Entity, migration, DTO, service, controller, test, then move on.
- Don't redesign a finished module unless it blocks the next one.
- Every change to an entity means a migration; read the generated SQL before running it.
- If an endpoint returns a generic error, check pending migrations and enable query logging before guessing.
- Money rules are written down here first, coded second.