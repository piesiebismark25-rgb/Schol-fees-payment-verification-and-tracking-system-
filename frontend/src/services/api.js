const BASE_URL = import.meta.env.VITE_API_URL || '';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, config);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (res.status === 401 && !endpoint.includes('/login')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login?expired=1';
      }
      throw new Error(data.message || `Request failed with status ${res.status}`);
    }

    return data;
  } catch (err) {
    throw err;
  }
}

export const api = {
  // Auth
  login: (credentials) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () => request('/api/auth/me'),
  changePassword: (data) => request('/api/auth/change-password', { method: 'POST', body: JSON.stringify(data) }),
  forgotPassword: (email) => request('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  // Students
  getStudents: (params = '') => request(`/api/students?${params}`),
  getStudentById: (id) => request(`/api/students/${id}`),
  createStudent: (studentData) => request('/api/students', { method: 'POST', body: JSON.stringify(studentData) }),
  updateStudent: (id, studentData) => request(`/api/students/${id}`, { method: 'PUT', body: JSON.stringify(studentData) }),
  importStudentsCSV: (records) => request('/api/students/import-csv', { method: 'POST', body: JSON.stringify({ records }) }),
  getStudentStatement: (id) => request(`/api/students/${id}/statement`),

  // Academic
  getDepartments: () => request('/api/academic/departments'),
  createDepartment: (data) => request('/api/academic/departments', { method: 'POST', body: JSON.stringify(data) }),
  getProgrammes: () => request('/api/academic/programmes'),
  createProgramme: (data) => request('/api/academic/programmes', { method: 'POST', body: JSON.stringify(data) }),
  getAcademicYears: () => request('/api/academic/academic-years'),
  createAcademicYear: (data) => request('/api/academic/academic-years', { method: 'POST', body: JSON.stringify(data) }),
  getSemesters: (yearId = '') => request(`/api/academic/semesters${yearId ? `?academicYearId=${yearId}` : ''}`),
  createSemester: (data) => request('/api/academic/semesters', { method: 'POST', body: JSON.stringify(data) }),

  // Fees
  getFeeCategories: () => request('/api/fees/categories'),
  createFeeCategory: (data) => request('/api/fees/categories', { method: 'POST', body: JSON.stringify(data) }),
  getFeeStructures: (params = '') => request(`/api/fees/structures?${params}`),
  createFeeStructure: (data) => request('/api/fees/structures', { method: 'POST', body: JSON.stringify(data) }),
  updateFeeStructure: (id, data) => request(`/api/fees/structures/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Invoices / Billing (Part 10)
  getInvoices: (params = '') => request(`/api/invoices?${params}`),
  getInvoiceById: (id) => request(`/api/invoices/${id}`),
  createSingleInvoice: (data) => request('/api/invoices', { method: 'POST', body: JSON.stringify(data) }),
  generateBatchInvoices: (data) => request('/api/invoices/batch', { method: 'POST', body: JSON.stringify(data) }),
  addInvoiceAdjustment: (id, data) => request(`/api/invoices/${id}/adjustments`, { method: 'POST', body: JSON.stringify(data) }),

  // Payments & Verification
  getPayments: (params = '') => request(`/api/payments?${params}`),
  getPaymentById: (id) => request(`/api/payments/${id}`),
  recordPayment: (data) => request('/api/payments/record', { method: 'POST', body: JSON.stringify(data) }),
  verifyPayment: (id, data = {}) => request(`/api/payments/${id}/verify`, { method: 'POST', body: JSON.stringify(data) }),
  rejectPayment: (id, reason) => request(`/api/payments/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
  requestReversal: (id, reason) => request(`/api/payments/${id}/reversal-request`, { method: 'POST', body: JSON.stringify({ reason }) }),
  approveReversal: (id, data) => request(`/api/payments/${id}/approve-reversal`, { method: 'POST', body: JSON.stringify(data) }),

  // Receipts
  getReceipts: () => request('/api/receipts'),
  getReceiptById: (id) => request(`/api/receipts/${id}`),
  verifyReceiptCode: (code) => request(`/api/receipts/verify/${code}`),

  // Reconciliation
  getReconciliationBatches: () => request('/api/reconciliation/batches'),
  getReconciliationBatchById: (id) => request(`/api/reconciliation/batches/${id}`),
  importBankStatement: (data) => request('/api/reconciliation/import', { method: 'POST', body: JSON.stringify(data) }),
  resolveDiscrepancyItem: (batchId, data) => request(`/api/reconciliation/batches/${batchId}/resolve-item`, { method: 'POST', body: JSON.stringify(data) }),
  approveReconciliationBatch: (batchId, notes = '') => request(`/api/reconciliation/batches/${batchId}/approve`, { method: 'POST', body: JSON.stringify({ notes }) }),

  // Reports
  getDashboardStats: () => request('/api/reports/dashboard-stats'),
  getCollectionReport: (params = '') => request(`/api/reports/collections?${params}`),
  getOutstandingReport: (params = '') => request(`/api/reports/outstanding?${params}`),

  // Notifications
  getNotifications: () => request('/api/notifications'),
  markNotificationRead: (id) => request(`/api/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => request('/api/notifications/mark-all-read', { method: 'PUT' }),

  // Settings & System
  getSettings: () => request('/api/settings'),
  updateSettings: (data) => request('/api/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getHealth: () => request('/api/settings/health'),

  // Audit Logs & Users
  getAuditLogs: (params = '') => request(`/api/audit-logs?${params}`),
  getUsers: () => request('/api/users'),
  createUser: (data) => request('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) => request(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleUserStatus: (id, status) => request(`/api/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) })
};

