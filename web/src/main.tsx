import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { GuestOnly, RequireAuth, RequirePermission } from './auth/guards'
import { ToastProvider } from './components/ui/Toast'
import { AppShell } from './layouts/AppShell'
import { Academic } from './pages/admin/Academic'
import { AuditTrail } from './pages/admin/AuditTrail'
import { Roles } from './pages/admin/Roles'
import { Settings } from './pages/admin/Settings'
import { StaffDetails } from './pages/admin/StaffDetails'
import { Users } from './pages/admin/Users'
import { ChangePassword } from './pages/ChangePassword'
import { Forbidden, NotFound } from './pages/ErrorPages'
import { ForgotPassword } from './pages/ForgotPassword'
import { Dashboard } from './pages/Dashboard'
import { ResetPassword } from './pages/ResetPassword'
import { Setup } from './pages/Setup'
import { SignIn } from './pages/SignIn'
import './styles.css'

const guarded = (permission: string, element: React.ReactNode) => (
  <RequirePermission permissions={[permission]}>{element}</RequirePermission>
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/sign-in" element={<GuestOnly><SignIn /></GuestOnly>} />
            <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
            <Route path="/reset-password" element={<GuestOnly><ResetPassword /></GuestOnly>} />
            <Route path="/setup" element={<Setup />} />

            <Route element={<RequireAuth><AppShell /></RequireAuth>}>
              <Route index element={<Dashboard />} />
              <Route path="admin/academic" element={guarded('academic.view', <Academic />)} />
              <Route path="admin/users" element={guarded('users.view', <Users />)} />
              <Route path="admin/users/:id" element={guarded('users.view', <StaffDetails />)} />
              <Route path="admin/roles" element={guarded('roles.view', <Roles />)} />
              <Route path="admin/settings" element={guarded('settings.view', <Settings />)} />
              <Route path="admin/audit" element={guarded('audit.view', <AuditTrail />)} />
              <Route path="account/password" element={<ChangePassword />} />
              <Route path="forbidden" element={<Forbidden />} />
              <Route path="*" element={<NotFound inApp />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
