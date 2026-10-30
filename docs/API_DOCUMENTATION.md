# REST API Documentation
## School Fees Payment Verification and Tracking System
**Base URL**: `http://localhost:5000/api`  
**Timezone**: `Africa/Accra`  
**Currency**: Ghana Cedis (`GHS` / `GH₵`)  

---

### Authentication Headers
For protected endpoints, include the JWT bearer token:
```http
Authorization: Bearer <your_jwt_token>
```

---

### 1. Authentication Endpoints (`/api/auth`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Authenticate user and receive JWT token | Public |
| `GET` | `/api/auth/me` | Retrieve profile of authenticated user | Authenticated |
| `POST` | `/api/auth/change-password` | Update account password | Authenticated |
| `POST` | `/api/auth/forgot-password` | Request password reset instructions | Public |

#### Login Request
```json
{
  "email": "head.accounts@amit.edu.gh",
  "password": "Password@2025"
}
```

---

### 2. Student Management (`/api/students`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/students` | List students with search, filters & pagination | Staff Roles |
| `GET` | `/api/students/:id` | Get student profile, invoices, payments | Staff & Owner |
| `POST` | `/api/students` | Register a new student | Admin / Accounts |
| `PUT` | `/api/students/:id` | Update student profile | Admin / Accounts |
| `POST` | `/api/students/import-csv` | Bulk import student records from CSV | Admin / Accounts |
| `GET` | `/api/students/:id/statement` | Retrieve chronological financial statement | Staff & Owner |

---

### 3. Billing & Invoicing (Part Ten) (`/api/invoices`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/invoices` | List invoices with status & search filters | Staff / Student (own) |
| `GET` | `/api/invoices/:id` | Get single invoice details | Staff / Student (own) |
| `POST` | `/api/invoices` | Generate single student fee assessment | Accounts / Admin |
| `POST` | `/api/invoices/batch` | Batch generate invoices by cohort | Head of Accounts / Admin |
| `POST` | `/api/invoices/:id/adjustments`| Apply approved scholarship, discount or waiver | Head of Accounts / Admin |

#### Fee Adjustment Request
```json
{
  "type": "scholarship",
  "amount": 1000.00,
  "reason": "Senate Academic Merit Award #42B"
}
```

---

### 4. Payments & Verification (`/api/payments`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payments` | List transaction ledger with filters | Staff / Student (own) |
| `GET` | `/api/payments/:id` | Get payment details and audit record | Staff / Student (own) |
| `POST` | `/api/payments/record` | Record/submit payment for verification | Students & Staff |
| `POST` | `/api/payments/:id/verify` | Verify payment & generate official receipt | Accounts / Admin |
| `POST` | `/api/payments/:id/reject` | Reject unverified transaction submission | Accounts / Admin |
| `POST` | `/api/payments/:id/reversal-request` | Submit transaction reversal request | Accounts Officers |
| `POST` | `/api/payments/:id/approve-reversal` | Approve or reject reversal request | Head of Accounts / Admin |

#### Record Payment Request
```json
{
  "studentIndex": "AMIT/2025/001",
  "amount": 2500.00,
  "paymentChannel": "mobile_money",
  "paymentProvider": "MTN Mobile Money",
  "externalReference": "MM-20251030-998811",
  "payerName": "Kwame Mensah Boakye",
  "payerPhone": "+233244112233"
}
```

---

### 5. Electronic Receipts (`/api/receipts`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/receipts` | List all issued electronic receipts | Staff / Student (own) |
| `GET` | `/api/receipts/:id` | View receipt data | Staff / Student (own) |
| `GET` | `/api/receipts/verify/:code` | Public cryptographic authenticity lookup | Public |

---

### 6. Bank Statement Reconciliation (`/api/reconciliation`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reconciliation/batches` | List all statement reconciliation batches | Staff / Auditors |
| `GET` | `/api/reconciliation/batches/:id` | Get batch with matched & discrepancy items | Staff / Auditors |
| `POST` | `/api/reconciliation/import` | Upload bank statement CSV & auto-match | Accounts Staff |
| `POST` | `/api/reconciliation/batches/:id/resolve-item` | Resolve individual discrepancy | Accounts Staff |
| `POST` | `/api/reconciliation/batches/:id/approve` | Authorize and approve reconciliation batch | Head of Accounts |

---

### 7. Financial Reports & Dashboard Stats (`/api/reports`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reports/dashboard-stats` | Real-time KPI metrics & chart data | Staff Roles |
| `GET` | `/api/reports/collections` | Filtered collections by date & channel | Staff Roles |
| `GET` | `/api/reports/outstanding` | Outstanding fee arrears by programme/level | Staff Roles |

---

### 8. System & Audit Logs (`/api/audit-logs`, `/api/settings`)
| Method | Endpoint | Description | Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/audit-logs` | Retrieve system security & financial audit trail | Admin / Auditor |
| `GET` | `/api/settings` | Get institutional configuration | Authenticated |
| `PUT` | `/api/settings` | Update institution name, logo, contact, channels | Super Administrator |
| `GET` | `/api/settings/health` | Service uptime and health diagnostics | Public |

