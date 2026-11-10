import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { AppLayout } from './components/layout/AppLayout';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { StudentDashboard } from './pages/StudentDashboard';
import { StudentList } from './pages/Students/StudentList';
import { StudentStatement } from './pages/Statements/StudentStatement';
import { BillingManagement } from './pages/Billing/BillingManagement';
import { PaymentList } from './pages/Payments/PaymentList';
import { PaymentVerification } from './pages/Payments/PaymentVerification';
import { BankReconciliation } from './pages/Reconciliation/BankReconciliation';
import { ReceiptsList } from './pages/Receipts/ReceiptsList';
import { ReportsPage } from './pages/Reports/ReportsPage';
import { AcademicManagement } from './pages/Academic/AcademicManagement';
import { AuditLogs } from './pages/Audit/AuditLogs';
import { SystemSettings } from './pages/Settings/SystemSettings';
import { UserManagement } from './pages/Users/UserManagement';
import { ReceiptVerificationPublic } from './pages/ReceiptVerificationPublic';
import { LoadingSpinner } from './components/ui/LoadingSpinner';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner text="Authenticating session..." />;
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'student' ? '/student-portal' : '/dashboard'} replace />;
  }

  return children;
}

function RoleBasedHome() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner text="Starting portal..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'student') return <Navigate to="/student-portal" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/verify/:code" element={<ReceiptVerificationPublic />} />
            <Route path="/verify" element={<ReceiptVerificationPublic />} />

            {/* Authenticated Routes wrapped in AppLayout */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<RoleBasedHome />} />
              
              {/* Accounts Office Dashboard */}
              <Route
                path="dashboard"
                element={
                  <ProtectedRoute allowedRoles={['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor']}>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              {/* Student Self-Service Dashboard */}
              <Route path="student-portal" element={<StudentDashboard />} />

              {/* Student Management */}
              <Route path="students" element={<StudentList />} />
              <Route path="students/:id/statement" element={<StudentStatement />} />

              {/* Billing & Invoicing (Part 10) */}
              <Route path="billing" element={<BillingManagement />} />

              {/* Payments & Verification */}
              <Route path="payments" element={<PaymentList />} />
              <Route
                path="verification"
                element={
                  <ProtectedRoute allowedRoles={['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer']}>
                    <PaymentVerification />
                  </ProtectedRoute>
                }
              />

              {/* Bank Reconciliation */}
              <Route
                path="reconciliation"
                element={
                  <ProtectedRoute allowedRoles={['super_admin', 'head_of_accounts', 'accounts_officer', 'auditor']}>
                    <BankReconciliation />
                  </ProtectedRoute>
                }
              />

              {/* Electronic Receipts */}
              <Route path="receipts" element={<ReceiptsList />} />
              <Route path="receipts/:id" element={<ReceiptsList />} />

              {/* Financial Reports */}
              <Route
                path="reports"
                element={
                  <ProtectedRoute allowedRoles={['super_admin', 'head_of_accounts', 'accounts_officer', 'auditor']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />

              {/* Academic & Fee Structures */}
              <Route
                path="academic"
                element={
                  <ProtectedRoute allowedRoles={['super_admin', 'head_of_accounts']}>
                    <AcademicManagement />
                  </ProtectedRoute>
                }
              />

              {/* Security & Audit */}
              <Route
                path="audit-logs"
                element={
                  <ProtectedRoute allowedRoles={['super_admin', 'head_of_accounts', 'auditor']}>
                    <AuditLogs />
                  </ProtectedRoute>
                }
              />

              {/* User Management */}
              <Route
                path="users"
                element={
                  <ProtectedRoute allowedRoles={['super_admin']}>
                    <UserManagement />
                  </ProtectedRoute>
                }
              />

              {/* System Settings */}
              <Route
                path="settings"
                element={
                  <ProtectedRoute allowedRoles={['super_admin']}>
                    <SystemSettings />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}

