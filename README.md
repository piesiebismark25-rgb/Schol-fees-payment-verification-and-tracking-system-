# School Fees Payment Verification and Tracking System

A full-stack, secure, institutional financial application designed for Ghanaian tertiary institutions (Universities, University Colleges, and Polytechnics) to verify, reconcile, bill, and track student school fees payments in Ghana Cedis (**GHS / GH₵**).

---

## 🏛️ System Overview & Key Architecture
- **Context**: Tertiary institution in Ghana (Default institution: *Accra Metropolitan Institute of Technology*).
- **Default Currency**: Ghana Cedis (`GHS` / `GH₵`).
- **Timezone**: `Africa/Accra`.
- **Payment Channels**: MTN Mobile Money, Telecel Cash, AT Money, GCB Bank, Ecobank Ghana, Consolidated Bank Ghana (CBG), Zenith Bank, Online Card.
- **Security & Integrity**: Role-Based Access Control (RBAC), bcrypt salted hashing, JWT session protection, rate limiting, duplicate payment prevention, immutable financial audit logs.
- **Smart Dual Datastore Engine**: Real MongoDB support via Mongoose schemas, with zero-friction automatic embedded datastore fallback (`data/db.json`) ensuring the system works immediately out-of-the-box on any workstation without pre-installing MongoDB.

---

## 🛠️ Technology Stack
- **Frontend**: React 18, Vite, React Router v6, Tailwind CSS, Recharts, Lucide Icons, jsPDF & jsPDF-AutoTable.
- **Backend**: Node.js (ES Modules), Express.js, JWT, bcryptjs, Helmet, Express Rate Limit, Morgan, Multer.
- **Database**: MongoDB / Mongoose schemas with embedded persistent file fallback.
- **Testing**: Built-in automated integration and unit test suite.

---

## 👥 Built-in Demonstration Accounts

The database includes pre-seeded accounts for each required institutional role. All demonstration accounts use the password: `Password@2025`.

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Super Administrator** | Ing. Dr. Samuel K. Asante | `admin@amit.edu.gh` | `Password@2025` |
| **Head of Accounts** | Mrs. Faustina Oduro (CPA) | `head.accounts@amit.edu.gh` | `Password@2025` |
| **Accounts Officer** | Mr. Patrick Opuni Yeboah | `officer@amit.edu.gh` | `Password@2025` |
| **Bank Verification Officer** | Mr. Richmond Appiah (GCB) | `bank.officer@amit.edu.gh` | `Password@2025` |
| **Internal Auditor** | Ms. Cynthia Agyeiwaa | `auditor@amit.edu.gh` | `Password@2025` |
| **Student (Kwame Mensah)** | Kwame Mensah Boakye | `kwame.mensah@amit.edu.gh` | `Password@2025` |
| **Student (Akosua Serwaa)** | Akosua Serwaa Frimpong | `akosua.frimpong@amit.edu.gh` | `Password@2025` |

*(Tip: On the login screen, click any of the "Quick Demo Accounts" shortcut buttons to autofill credentials instantly!)*

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** v18+ installed.
- (Optional) **MongoDB** instance if connecting to external database; otherwise, the embedded engine runs automatically.

### 2. Environment Configuration
Backend `.env` defaults are ready. Customize if needed:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/school_fees_tracker
JWT_SECRET=super-secure-jwt-secret-ghana-school-fees-2025
DEFAULT_CURRENCY=GHS
DEFAULT_TIMEZONE=Africa/Accra
```

### 3. Start the Backend Server
```bash
cd backend
npm start
```
The server will start at `http://localhost:5000`. On first run, it automatically seeds initial demonstration data.

### 4. Start the Frontend Development Server
In a separate terminal:
```bash
cd frontend
npm run dev
```
Open your browser at `http://localhost:5173`.

---

## 🧪 Automated Testing
Run the backend unit and integration test suite:
```bash
cd backend
npm test
```
The test suite validates:
- Password hashing & verification
- JWT token payload structure
- Duplicate student prevention
- Invoice calculation (subtotals, scholarships, net payable, and balances)
- Duplicate payment transaction reference rejection
- Electronic receipt generation with cryptographic verification codes

---

## 📋 Comprehensive Module Guide

### 1. Accounts Office Dashboard
- Live calculated totals: Assessed Fees, Verified Collections, Outstanding Balances, and Pending Verifications.
- Student compliance breakdown: Fully Paid, Partially Paid, and Zero Payment.
- Interactive charts: Collections by Payment Channel and Collections by Degree Programme.
- Recent verified transactions table.

### 2. Student Self-Service Portal (`/student-portal`)
- Real-time fee balance, payment completion progress bar, and academic info.
- **"Report / Submit Payment"**: Students can submit bank deposit slip details or Mobile Money transaction references.
- Verified receipts download list.
- One-click access to official financial statements.

### 3. Billing & Fee Assessment Module (Part Ten) (`/billing`)
- **Cohort Batch Invoicing**: Generate semester bills for entire programmes/levels with duplicate prevention.
- **Single Student Invoicing**: Custom bill generation.
- **Fee Adjustments**: Apply scholarships, discounts, and fee waivers with mandatory reason and audit signatures.
- **PDF Invoice Download**: Generate formatted student fee invoices.

### 4. Payment Verification Queue (`/verification`)
- Dedicated review desk for Accounts Officers to inspect student payment claims.
- Validate external references against bank statements.
- **Verify & Issue Receipt**: Automatically generates an official electronic receipt and updates the student ledger.
- **Reject Submission**: Mandatory reason logged and communicated to student.
- **Reversal Approval**: Restricted workflow for Head of Accounts to authorize transaction reversals.

### 5. Bank Statement Reconciliation (`/reconciliation`)
- Upload bank statement in CSV format (`Date, Reference, Amount, Description`).
- Automated 3-way matching engine flagging:
  - Exact Matches
  - Unmatched Bank Transactions
  - Amount Mismatches
  - Duplicate Bank References
- Discrepancy resolution dialogue and batch authorization workflow by Head of Accounts.

### 6. Electronic Receipts & Public Verification (`/receipts`, `/verify/:code`)
- Official institutional electronic receipt with university crest, receipt number, student index, and cryptographic verification hash.
- Direct PDF download and print layouts.
- **Public Verification**: Anyone can verify receipt authenticity by scanning the QR code or visiting `/verify/<receipt_code>`.

### 7. Student Financial Statement / Ledger (`/students/:id/statement`)
- Chronological debit and credit ledger with running balance.
- Downloadable official statement PDF and browser print view.

### 8. Financial Reports & Exports (`/reports`)
- Date-range and channel-filtered collections reports.
- Student outstanding arrears report by academic level.
- One-click CSV and Excel-compatible export.

### 9. Academic Calendar & Fee Structures (`/academic`)
- Manage Faculties, Departments, Programmes, Academic Years, Semesters, Fee Categories, and multi-component Fee Structures.

### 10. Audit Trail & System Settings (`/audit-logs`, `/settings`)
- Complete audit trail tracking user logins, fee assessments, payment verifications, and reversals.
- Configurable institution name, logo, contact information, currency, and receipt numbering rules.

---

## 🔒 External Integrations & Production Readiness Checklist
Before going live in production, provide the following institutional credentials:
- [ ] **Bank Statement SFTP / API Credentials**: Direct host-to-host bank API approval from the institution's clearing bank (e.g. GCB Bank / Ecobank / GhIPSS).
- [ ] **SMS Gateway API**: Hubtel / mNotify / Arkesel Ghana SMS API keys for automated receipt SMS alerts.
- [ ] **Official Institution Logo & Header**: High-resolution crest for PDF receipts and invoices.
- [ ] **Production Secret Keys**: Set strong `JWT_SECRET` and MongoDB Atlas connection string in `.env`.
- [ ] **Production Administrator Password**: Run `node backend/src/scripts/initAdmin.js` to create the initial super administrator.

