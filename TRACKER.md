# Rebuild Tracker — School Fees Payment Verification & Tracking System

The single source of truth for the rebuild. Update the checkboxes and the **Status** column as work lands.
Requirements come from `SCHOOL FEES PAYMENT VERIFICATION AND TRACKING SYSTEM.docx` (referenced below as *Spec Part N*).
That document was written for Node/MongoDB; this rebuild keeps every requirement but moves to **PHP + MySQL**.

**Status legend:** `Not started` · `In progress` · `Blocked` · `Done`

| Phase | Name | Status |
| :-- | :-- | :-- |
| 0 | Decisions, hosting check, repo reset | In progress (waiting on the InfinityFree upload checks) |
| 1 | Foundation: database, PHP API core, auth, design system, app shell | Done locally; deployed. Live admin creation pending |
| 2 | Users, roles & academic setup | Done locally; UI redesign complete (see `docs/design-audit/SUMMARY.md`). Deploy pending |
| 3 | Students | Not started |
| 4 | Fees & billing (assessments, invoices, adjustments) | Not started |
| 5 | Payments, verification workflow & receipts | Not started |
| 6 | Student portal & statements | Not started |
| 7 | Bank statement reconciliation | Not started |
| 8 | Bank / payment-gateway API integration | Not started |
| 9 | Dashboards, reports & exports | Not started |
| 10 | Notifications (in-app, SMS, email) | Not started |
| 11 | Hardening, real-data onboarding & go-live | Not started |

---

## 1. What the system is

An accounts-office system for a Ghanaian nursing training college (tertiary). It:

- bills students per academic year and semester (fee structures, then invoices),
- records payments from banks, mobile money and cards, and only counts them once they are **verified** against a trusted source,
- issues receipts that can be checked publicly,
- reconciles bank statements against system records,
- gives students a read-only view of their own account,
- keeps a tamper-evident audit trail for the auditor.

Currency is **GHS**, stored as integer **pesewas**. The display timezone is **Africa/Accra**.

**Roles** (Spec Part 2): Super Administrator, Head of Accounts, Accounts Officer, Bank Verification Officer (scoped access only), Student, Auditor (read-only).

**Core rules that must never break:**
1. Pending, failed and rejected payments never count as collected money.
2. A button click alone never verifies a payment. Verification needs a trusted source: a bank or gateway response, a statement match, or an authorised officer with evidence.
3. Financial records are never deleted or silently edited. Corrections are new records (reversal, refund, adjustment) that point to the original.
4. A student can only ever see their own records. This is enforced on the server for every request.
5. Balances are **calculated from the ledger**, not stored and incremented.

---

## 2. Target architecture

| Layer | Choice | Notes |
| :-- | :-- | :-- |
| Backend | **PHP 8.2+**, no framework, PDO | Small custom router and front controller. Little or no runtime Composer dependencies, so it deploys by FTP. |
| Database | **MySQL (InnoDB)** on InfinityFree | Foreign keys, unique constraints and transactions do the integrity work. |
| Auth | PHP sessions (HttpOnly, Secure, SameSite=Strict cookies) + CSRF token | Same-origin SPA, so there are no tokens in localStorage. Passwords use `password_hash` (Argon2id if available, else bcrypt). |
| Frontend | **React + Vite + Tailwind** *(decision D2)* | Built to static files and uploaded to `htdocs/`. The API lives at `/api`. |
| PDF | Client-side PDF for receipts, invoices and statements, or a server-side PHP library *(decision D5)* | |
| Tests | PHPUnit (run locally) + a separate MySQL test database | Covers the integration workflows in Spec Part 17. |

### Proposed folder layout

```
/api                    PHP backend, deployed as htdocs/api/ (InfinityFree only serves htdocs)
  index.php             front controller
  .htaccess             rewrite to index.php; blocks dotfiles, src/, config/, database/, storage/
  src/
    Http/               Router, Request, Response, middleware (auth, role, CSRF, rate limit)
    Controllers/
    Services/           business rules: Billing, Ledger, PaymentVerification, Reconciliation, Receipts
    Repositories/       all SQL lives here (prepared statements only)
    Integrations/       PaymentProvider interface + one adapter per bank/gateway
    Support/            Money, Validator, Audit, Config
  config/               config.php reads from .env (kept out of git)
  database/
    migrations/         001_init.sql, 002_..., applied in order
    seeds/dev/          FICTIONAL demo data, dev only, never loaded in production
  tests/
/web                    React app
  src/ (app/, components/, features/<module>/, lib/api.ts, styles/)
/docs                   API docs, deployment guide, runbooks
TRACKER.md              this file
```

### Data: real vs mock
- **Production uses real data only.** It comes from the college (Section 6) and is entered or imported through the system.
- During development, **all** sample data lives in `api/database/seeds/dev/`. It is fictional and labelled `DEMO`, and the API refuses to load it when `APP_ENV=production` (Spec Part 18).
- The frontend never contains hard-coded data. Every number on screen comes from the API.

### Database tables (first draft, finalised in Phase 1)
`users`, `roles`, `permissions`, `role_permissions`, `login_attempts`, `password_resets`,
`departments`, `programmes`, `levels`, `academic_years`, `semesters`,
`students`, `student_history`,
`fee_categories`, `fee_structures`, `fee_structure_items`,
`invoices`, `invoice_items`, `adjustments`,
`ledger_entries` *(the single source for balances)*,
`payments`, `payment_events` *(the status-change history)*, `receipts`, `reversals`, `refunds`,
`provider_webhooks` *(raw inbound notifications, unique on provider + event id)*,
`statement_imports`, `reconciliation_batches`, `reconciliation_items`,
`notifications`, `notification_deliveries`, `audit_logs`, `settings`, `integration_configs`.

Key constraints:
- `UNIQUE(provider, external_reference)` on payments
- `UNIQUE(student_id, academic_year_id, semester_id)` on invoices (unless an approved amendment exists)
- `UNIQUE(receipt_number)`
- `UNIQUE(file_hash)` on statement imports, so the same file can't be imported twice

---

## 3. Hosting: InfinityFree constraints (read before Phase 8)

InfinityFree is fine for development and a demo. **It is likely unsuitable for the bank integration.** Each item is confirmed in Phase 0:

| Constraint | Impact | Confirmed? |
| :-- | :-- | :-- |
| A browser security check (JavaScript cookie challenge) blocks non-browser clients | **Bank and gateway webhooks, and bank servers calling our API, will be blocked.** Same-origin browser calls from our own SPA work. | ☐ |
| No cron jobs | No scheduled reminders, retries or auto-reconciliation. An external scheduler, or work triggered when staff open the app, would be needed. | ☐ |
| MySQL is reachable only from the hosting account | Fine for the app. Backups go through phpMyAdmin export. Local dev uses XAMPP MariaDB. | ☑ `sql206.infinityfree.com` does not resolve from outside (2026-11-28) |
| No SSH, FTP only, file count and daily hit limits | Keep dependencies small. Deploy with a script. | ☐ |
| PHP `mail()` not available | Email must use external SMTP or an API, if outbound connections are allowed. | ☐ |
| Free hosting, no uptime guarantee | A payment-receiving system needs reliable uptime. | ☐ |

**Recommendation:** build and demo on InfinityFree. For go-live with real bank callbacks, move to low-cost paid PHP/MySQL hosting (cPanel shared hosting with SSL and cron). The code will be plain PHP + MySQL, so moving hosts means copying files and importing the database. No rewrite is needed.

---

## 4. Decisions log

| # | Decision | Recommendation | Status |
| :-- | :-- | :-- | :-- |
| D1 | Hosting for production bank integration | InfinityFree for dev/demo, paid PHP host for live webhooks | Open |
| D2 | Frontend stack | React 19 + Vite + TypeScript + Tailwind 4 | **Decided** 2026-11-28 |
| D3 | Which bank(s) / gateway first | **ADB (Agricultural Development Bank)**. The integration method depends on what ADB offers (see Section 6, ADB questions). A gateway (Paystack/Hubtel/ExpressPay) can be added later for MoMo/card | **Decided** 2026-11-28 |
| D4 | Student login identifier | Index number + password (email optional, per Spec Part 4) | Open |
| D5 | PDF generation | Server-side, so receipts are authoritative and identical everywhere | Open |
| D6 | Levels | Configurable table (nursing diplomas are usually 100–300, degrees 100–400) | Open |
| D7 | Old Node/React code | Tag as `legacy-node-v1` in git, then delete from `main` | **Done** 2026-11-28 |
| D8 | Database | InfinityFree MySQL `if0_37486662_nursing_training` (production); XAMPP MariaDB `nursing_training` (local) | **Decided** 2026-11-28 |

---

## 5. Problems in the old system the rebuild must not repeat

From the full code scan. Each one is designed out:

| Old problem | How the rebuild prevents it |
| :-- | :-- |
| Public receipt verification crashed (missing import) | Integration test for the public verify endpoint |
| Student portal and statements unreachable (index numbers with `/` in URLs, ID mismatch) | Students never pass their own ID: `/api/me/...` endpoints resolve the student from the session |
| Every student saw every other student's notifications | Notifications always target a specific user ID, with role broadcasts expanded on write. Test: student A can't see student B's |
| A reversal-pending or reversed payment could be verified again (double counting) | Strict payment state machine. Only `pending_verification` → `verified`, checked inside a DB transaction with a row lock |
| Duplicate-invoice check silently disabled | MySQL `UNIQUE` constraint, not application code |
| Penalties reduced the bill | Adjustments have an explicit direction (debit or credit) recorded in the ledger |
| Staff could overwrite balances directly | Balances are calculated from `ledger_entries`. Student update endpoints accept a whitelist of non-financial fields |
| Stored totals drifted from invoices and payments | There are no stored totals. Every view uses the same ledger query |
| Restarting the server could wipe all data (auto-seed) | Seeding is a manual dev-only command, refused in production |
| Hard-coded JWT secret fallback, CORS `*`, 100 login tries per 15 min | Secrets only from `.env` (the app won't start without them), same-origin only, account lockout + rate limit |
| Guessable receipt numbers exposed student balances publicly | Receipt codes are a server HMAC (≥20 chars). The public page shows only validity, amount, date and a masked name, and is rate-limited |
| `Math.random()` IDs that could collide | `random_bytes` + DB sequences, with unique constraints |
| Tests only covered models and wrote into the real database | Separate test DB, workflow-level tests through the HTTP layer |
| Live database file and password hashes committed to git | Nothing generated is committed. `.env`, uploads and exports are git-ignored |
| README credentials didn't match the seed, and a broken demo button | Docs are generated from the dev seed. No credentials in docs for production |

---

## 6. What we need from the college (real data)

- [ ] Official institution name, logo, address, phone, email, motto
- [ ] Departments, programmes, levels, and how index numbers are formatted
- [ ] Academic calendar: current academic year, semester dates
- [ ] Approved fee schedule per programme, level and semester (tuition, registration, exams, hostel, etc.) and the installment policy
- [ ] Scholarship, waiver and discount rules, and who approves them
- [ ] Student list (CSV) with opening balances, if any are carried over
- [ ] Staff list with roles
- [ ] Bank account(s) fees are paid into, and the bank statement CSV format (a sample file)
- [ ] Bank / gateway contacts, API documentation, sandbox credentials, and the written approval to integrate (Spec Part 6.16)
- [ ] SMS sender ID and provider preference

**Questions for ADB.** The college asks its ADB relationship manager / corporate banking (e-business) team:
- [ ] Does ADB offer a school-fees collection API or real-time payment notification for institutional accounts? Request the technical documentation.
- [ ] Which pattern does it use: (a) ADB calls *our* server to validate a student's index number and then posts the payment, (b) we call ADB to look up or confirm a transaction reference, or (c) statement files only (SFTP / e-banking export)?
- [ ] Authentication method (API key, HMAC signature, mutual TLS, IP whitelisting), and whether they need a fixed server IP from us.
- [ ] Is there a sandbox / test environment, and what is the approval process to go live?
- [ ] What reference does the student or teller enter (index number?), and which fields come back (amount, date, branch, teller reference)?
- [ ] Statement export format (CSV/Excel column layout) for the reconciliation fallback. Ask for a sample file.
- [ ] Receipt and invoice numbering rules

---

## Phase 0 — Decisions, hosting check, repo reset
**Goal:** a clean repo and confirmed constraints before writing features.

- [x] Agree decisions D2, D3, D7, D8 (D1 waits for the webhook probe; D4–D6 are settled in Phases 1–4)
- [x] InfinityFree account and MySQL database `if0_37486662_nursing_training` created
- [ ] Set free SSL and the real site address in `api/.env.production` (`APP_URL`)
- [ ] Upload `deploy/htdocs/` and run the three checks in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): health, webhook probe, secrets blocked
- [ ] Record the results in Section 3 and settle D1
- [x] Tag the old code `legacy-node-v1`, then delete `backend/`, `frontend/`, root `package.json`, old docs
- [x] Remove `backend/data/db.json` from the working tree. It held only demo password hashes; no real secrets need rotating
- [x] Kept the college logo (`web/public/`) and moved the requirements doc to `docs/requirements/`
- [x] `/api` skeleton: front controller, `.env` loader, PDO connection, router, `/health` + temporary `/probe/inbound`, `.htaccess` protection
- [x] `/web` skeleton: React 19 + Vite + TS + Tailwind 4, `/api` dev proxy, SPA `.htaccess`, system-check page
- [x] `.gitignore`, `api/.env.example`, local `api/.env`, `api/.env.production` (git-ignored)
- [x] `scripts/build-deploy.sh` builds the exact `htdocs/` upload bundle
- [x] [docs/SETUP.md](docs/SETUP.md) (local dev with XAMPP) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [x] Verified locally: `/api/health` connected to MariaDB 10.4, 404/405 handling, web build passes type-check

**Exit criteria:** hello-world is deployed on InfinityFree, constraints are confirmed, and the old code is archived.

## Phase 1 — Foundation
**Goal:** a secure, empty app you can log into. *(Spec Parts 1, 2.4, 3.5, 12, 13)*

Backend
- [x] Migration runner (`schema_migrations`) + `001_core_auth.sql` (users, roles, permissions, auth_attempts, password resets/requests, settings, audit_logs) + `002_roles_permissions.sql` (6 roles, 32 permissions, default matrix)
- [x] Front controller, router with per-route middleware, JSON responses, central error handler (no stack traces in production; deprecations logged, not fatal)
- [x] Config loader. The app refuses to start without the required `.env` values (APP_KEY ≥ 32 chars)
- [x] Session auth: login, logout, current user, password change, 30 min idle / 8 h absolute expiry, ID regenerated on login and password change, deactivated users lose their session
- [x] CSRF token + Origin check, security headers (CSP, HSTS on HTTPS, X-Frame-Options, nosniff), lockout after 5 failures per identifier (also unknown ones, so no enumeration) + per-IP cap
- [x] Permission middleware (`Guard::can`), with roles mapping to permissions
- [x] Audit service: append-only, hash-chained, `cli/verify-audit.php` detects edits
- [x] `Money` helper (pesewas ↔ display) and the validation layer
- [x] First admin: `cli/create-admin.php` locally, plus the browser installer `/setup` (token-protected; only while no users exist) because InfinityFree has no CLI
- [x] Health endpoint, public institution endpoint
- [x] Forgot password (queues a request for the admin) + one-time reset tokens (stored hashed, 24 h). The admin screen to issue tokens comes in Phase 2
- [x] Test suite `tests/run.php`: 27 tests (unit + HTTP) on a separate `_test` database, all passing

Frontend
- [x] Design tokens and components: superseded by the Phase 2 redesign. Current system documented in `docs/DESIGN_SYSTEM.md` (KNTC green, Montserrat + Ubuntu, #F5F7FA page, cards, data table, side panel, status pills, skeletons)
- [x] App shell: sidebar navigation filtered by permission, mobile drawer, skip link
- [x] Sign in, forgot password, reset password, change password (forced on first login), setup, overview, 403 and 404 pages
- [x] API client: same origin, CSRF header with automatic refresh on 419, returns to sign-in on 401
- [x] Checked in Chrome at 1280 px and 375 px: setup → sign in (wrong and right password) → overview → password → 404 → sign out, with no script errors

Deployment
- [x] `scripts/deploy.sh`: one-command FTP deploy (verifies each upload, retries, removes stale assets, `/setup` off by default)
- [x] Upload bundle checked under local Apache: `.env`, source, CLI, SQL all return 403; API and app routes work

Design direction (current): a polished, modern admin product in the college's green, with blue, orange and amber as supporting colours. Rules are in `docs/DESIGN_SYSTEM.md`. **No** gradients, glassmorphism, glowing cards, emoji icons, or "AI-looking" status decorations.

**Exit criteria:** an admin can be created and can sign in and out. Failed logins lock the account. Every action is in the audit log. It is deployed to InfinityFree. *(All met locally. Live: deployed by FTP; creating the real admin through `/setup` is the remaining step.)*

## Phase 2 — Users, roles & academic setup
*(Spec Parts 2.3, 4.9, 16)*
- [x] User management: create (one-time set-password link, no temporary passwords), edit, activate/deactivate (session ends at once), reset links, forgot-password request queue. Guards: no self-deactivation, no own role change, never zero Super Administrators
- [x] Roles & permissions page (read-only matrix; role changes go through migrations)
- [x] Departments, programmes, levels, academic years, semesters. One current year/semester enforced by unique keys; nothing deleted, only deactivated or closed
- [x] Institution settings (name, short name, motto, contacts), logo upload (checked by content, ≤ 1 MB), sign-in security settings
- [ ] Receipt/invoice numbering settings: moved to Phases 4–5, where numbers are issued
- [x] Audit trail viewer: filters, details, integrity check button
- [x] Tests: permission matrix (5 staff roles × 5 admin areas), write protection for read-only roles, all of the above. 42 tests passing
- [x] Checked in Chrome (desktop and 375 px, no horizontal overflow). Fixed: toasts covering side-panel buttons; hidden labels widening the page on phones
- [x] UI redesign of every in-app page (top bar, dashboard, staff accounts + staff details page, academic setup, roles, settings, audit trail, password, 403/404) on shared components; before/after screenshots in `docs/design-audit/`. 43 tests passing

**Exit criteria:** an admin can configure the college structure with real data.

## Phase 3 — Students
*(Spec Part 4.8)*
- [ ] Students table, with change history recorded in `student_history`
- [ ] Add, edit (whitelisted fields only), profile view, search, filter, pagination
- [ ] CSV import: preview, column validation, duplicate detection, error report download
- [ ] Student login accounts created from student records (index number + initial password / activation)
- [ ] Export permitted fields
- [ ] Tests: duplicate index numbers, import validation, the student-sees-only-self rule

**Exit criteria:** the real student list can be imported and checked.

## Phase 4 — Fees & billing
*(Spec Parts 5.10, 5.11, 10)*
- [ ] Fee categories, fee structures per year / semester / programme / level, with versions (a used structure is never edited in place)
- [ ] Ledger service: every charge, credit, payment, reversal and refund is a `ledger_entries` row. Balance = sum
- [ ] Single and batch invoice generation, using the DB unique constraint and an idempotent batch
- [ ] Adjustments (scholarship, discount, waiver = credit; penalty, correction-up = debit) with approval and reason
- [ ] Overpayments kept as a credit balance (never discarded)
- [ ] Invoice list, filters, detail view, PDF / print
- [ ] Opening balances import for students carried over from before the system
- [ ] Tests: subtotal, credits, debits, partial / full / over payment, the duplicate-invoice rule

**Exit criteria:** the real fee schedule is loaded and every student has a correct bill.

## Phase 5 — Payments, verification & receipts
*(Spec Parts 6.12–6.15, 8.18)*
- [ ] Payment states: initiated → pending_verification → verified / failed / rejected. verified → reversal_pending → reversed. Refunds. Every transition is logged in `payment_events`
- [ ] Record a payment (officer with evidence; student "report a payment", which stays pending)
- [ ] Verification needs a method + source + evidence. It runs in one DB transaction: lock the payment row → check state → write ledger entry → issue receipt → audit
- [ ] Rejection with a reason. Reversal request → approval by a different user (two-person rule)
- [ ] Refunds as their own linked records
- [ ] Receipts: server-generated number, HMAC verification code, PDF, print, reversed/refunded watermark
- [ ] Public receipt verification page (minimal data, rate-limited)
- [ ] Pending payments queue for officers, and a scoped view for the bank officer
- [ ] Tests: duplicate references, double verification (including concurrent requests), reversal restores the balance, a receipt only after verification

**Exit criteria:** the full manual workflow works end to end and the balances always match the ledger.

## Phase 6 — Student portal & statements
*(Spec Parts 3.7, 8.19)*
- [ ] Student dashboard: profile, current period, assessed / paid / balance, completion %, clearly explained pending items
- [ ] Payment history, receipts download, report-a-payment form
- [ ] Financial statement: opening balance, charges, adjustments, payments, reversals, closing balance, PDF
- [ ] Mobile-first layout check
- [ ] Tests: every `/api/me/*` endpoint ignores any student ID sent by the client

**Exit criteria:** a student on a phone can see an accurate account and download receipts.

## Phase 7 — Bank statement reconciliation
*(Spec Part 7.17)*. This is the fallback that works even without a bank API.
- [ ] CSV upload → preview → column mapping per bank → validation
- [ ] Repeated-import detection (file hash + row fingerprints)
- [ ] Matching on reference + amount + date window. Flag: matched, amount mismatch, unmatched in bank, missing from bank, duplicate / suspicious
- [ ] Only exact matches with pending payments can be verified through the statement, and that still goes through the Phase 5 verification service
- [ ] Resolve discrepancies (who, when, why) and approve the batch (blocked while items are unresolved, unless explicitly overridden with a reason)
- [ ] Reconciliation report and export
- [ ] Tests: mismatch types, re-import, a rejected payment can't be matched

**Exit criteria:** a real bank statement from the college reconciles correctly.

## Phase 8 — Bank / gateway API integration
*(Spec Part 6.16)*. **Blocked until D1 and D3 are settled and the college supplies credentials and approval.**
- [ ] `PaymentProvider` interface: `initiate()`, `verify(reference)`, `parseWebhook()`, `verifySignature()`
- [ ] Adapter for the first provider (sandbox first)
- [ ] Two integration patterns, depending on the provider:
  - **Gateway checkout** (MoMo / card): student pays → provider webhook → server re-checks with the provider's verify API → verified automatically
  - **Bank fees-collection API**: the bank queries the student and balance by index number, the teller takes cash, and the bank posts a payment notification
- [ ] Webhook endpoint: signature check, store the raw event in `provider_webhooks` (unique event ID, so duplicates are ignored), process idempotently
- [ ] Pull-based status check as a backup (when staff open the payments page, query the provider for stale pending items), because InfinityFree has no cron
- [ ] Integration settings page: configured / disconnected / awaiting approval. Secrets write-only, never shown back
- [ ] Integration event log with no secrets in it
- [ ] Payments made in the sandbox are labelled `TEST` and never count as collections
- [ ] Tests: bad signature, duplicate webhook, amount/currency mismatch, provider timeout

**Exit criteria:** a sandbox payment shows up verified in the accounts office without anyone touching it. Live mode is switched on only after the college's written approval.

## Phase 9 — Dashboards, reports & exports
*(Spec Parts 3.6, 9.20)*
- [ ] Accounts office dashboard: all figures from the ledger, with filters (year, semester, programme, level, channel, status, dates)
- [ ] Charts: daily / monthly / semester collections, by programme, by level, by channel, outstanding over time
- [ ] The full report list from Spec Part 9, with CSV, Excel-compatible and PDF exports, generation time, and the filters shown
- [ ] Exports are audited and leave out unnecessary personal data
- [ ] Tests: report totals = ledger totals

## Phase 10 — Notifications
*(Spec Part 11.21)*
- [ ] In-app notifications per user (never shared across students), and a notifications page
- [ ] SMS provider adapter (e.g. Hubtel / mNotify / Arkesel) with delivery status, and duplicate-send protection
- [ ] Optional email over SMTP / API
- [ ] Triggers: verified, receipt ready, failed, rejected, needs review, balance reminder, discrepancy, official notice
- [ ] Delivery log. Never report "sent" without the provider confirming it

## Phase 11 — Hardening, real data & go-live
*(Spec Parts 12, 17, 19)*
- [ ] Security review: injection, XSS, CSRF, IDOR (every ID-based endpoint), file uploads, headers, sessions
- [ ] Full automated test run + the manual acceptance checklist from Spec Part 17.28
- [ ] Backup & restore procedure (written, and test-restored at least once)
- [ ] Load the real college data and do a dry-run billing for one semester
- [ ] User acceptance testing with the accounts office, and fixes
- [ ] Staff and student guides, admin runbook
- [ ] Production checklist: no demo data, no test credentials, HTTPS, secrets set, debug off
- [ ] Go-live, plus a 2-week support window

---

## Progress log
Add dated entries as phases move. Newest first.

| Date | Phase | Note |
| :-- | :-- | :-- |
| 2026-12-01 | 2 | UI redesign finished on `rebuild/phase-2` and merged to `main`: shared components (cards, data table with pagination, side panel, row menu, status pills, tags, skeletons, switch), new top bar, and every in-app page migrated. Added a staff details page. Sidebar and sign-in unchanged. 43 API tests pass. Next: FTP deploy, then Phase 3. |
| 2026-11-28 | 2 | Users, roles, academic setup, settings, audit viewer; 42 tests pass. Phase 1 deployed by FTP (47 files). User feedback: current look not professional enough; restyle after usted.edu.gh before Phase 3. |
| 2026-11-28 | 1 | Auth foundation, setup installer, design system and app shell built; 27 API tests pass; UI checked in Chrome on desktop and phone. Added `scripts/deploy.sh`. Findings: InfinityFree FTP-over-TLS fails on files above ~20 KB (plain FTP used), and it re-compresses images. |
| 2026-11-28 | 0 | Decisions D2/D3(ADB)/D7/D8 made. Legacy code archived (`legacy-node-v1`) and removed. New `api/` + `web/` skeleton working locally against XAMPP MariaDB. Confirmed the InfinityFree DB is not reachable externally. Next: upload and run the hosting checks. |
| 2026-11-28 | — | Tracker created after a full scan of the legacy Node/React codebase and the requirements document. |
