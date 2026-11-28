import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { GuestOnly, RequireAuth } from './auth/guards'
import { AppShell } from './layouts/AppShell'
import { ChangePassword } from './pages/ChangePassword'
import { Forbidden, NotFound } from './pages/ErrorPages'
import { ForgotPassword } from './pages/ForgotPassword'
import { Overview } from './pages/Overview'
import { ResetPassword } from './pages/ResetPassword'
import { Setup } from './pages/Setup'
import { SignIn } from './pages/SignIn'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/sign-in" element={<GuestOnly><SignIn /></GuestOnly>} />
          <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
          <Route path="/reset-password" element={<GuestOnly><ResetPassword /></GuestOnly>} />
          <Route path="/setup" element={<Setup />} />

          <Route element={<RequireAuth><AppShell /></RequireAuth>}>
            <Route index element={<Overview />} />
            <Route path="account/password" element={<ChangePassword />} />
            <Route path="forbidden" element={<Forbidden />} />
            <Route path="*" element={<NotFound inApp />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
