import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  CreditCard, 
  CheckCircle2, 
  Layers, 
  Receipt, 
  BarChart3, 
  Bell, 
  Settings, 
  ShieldAlert, 
  LogOut, 
  Menu, 
  X, 
  GraduationCap,
  Sparkles,
  BookOpen
} from 'lucide-react';

export function AppLayout() {
  const { user, logout, hasRole } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifDropdown, setNotifDropdown] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Define navigation links based on user role
  const isStudent = user?.role === 'student';

  const staffNav = [
    { label: 'Accounts Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor'] },
    { label: 'Student Directory', path: '/students', icon: Users, roles: ['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor'] },
    { label: 'Billing & Invoicing', path: '/billing', icon: FileText, roles: ['super_admin', 'head_of_accounts', 'accounts_officer'] },
    { label: 'Payment Ledger', path: '/payments', icon: CreditCard, roles: ['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor'] },
    { label: 'Verify Payments', path: '/verification', icon: CheckCircle2, roles: ['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer'] },
    { label: 'Bank Reconciliation', path: '/reconciliation', icon: Layers, roles: ['super_admin', 'head_of_accounts', 'accounts_officer', 'auditor'] },
    { label: 'Electronic Receipts', path: '/receipts', icon: Receipt, roles: ['super_admin', 'head_of_accounts', 'accounts_officer', 'bank_officer', 'auditor'] },
    { label: 'Financial Reports', path: '/reports', icon: BarChart3, roles: ['super_admin', 'head_of_accounts', 'accounts_officer', 'auditor'] },
    { label: 'Academic & Fee Config', path: '/academic', icon: BookOpen, roles: ['super_admin', 'head_of_accounts'] },
    { label: 'Staff & Users', path: '/users', icon: Users, roles: ['super_admin'] },
    { label: 'Audit Trail', path: '/audit-logs', icon: ShieldAlert, roles: ['super_admin', 'head_of_accounts', 'auditor'] },
    { label: 'System Settings', path: '/settings', icon: Settings, roles: ['super_admin'] },
  ];

  const studentNav = [
    { label: 'My Student Portal', path: '/student-portal', icon: LayoutDashboard },
    { label: 'My Fee Invoices', path: '/billing', icon: FileText },
    { label: 'My Payment History', path: '/payments', icon: CreditCard },
    { label: 'Verified Receipts', path: '/receipts', icon: Receipt },
    { label: 'Financial Statement', path: `/students/${user?.studentId || 'me'}/statement`, icon: BookOpen },
  ];

  const currentNav = isStudent ? studentNav : staffNav.filter(item => item.roles.includes(user?.role));

  const roleLabels = {
    super_admin: 'Super Administrator',
    head_of_accounts: 'Head of Accounts',
    accounts_officer: 'Accounts Officer',
    bank_officer: 'Bank Verification Officer',
    student: 'Student Portal',
    auditor: 'Auditor (Read-Only)'
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-2xs">
        <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="KNTC Crest"
                className="w-10 h-10 object-contain rounded-xl bg-white p-0.5 border border-slate-200 shadow-sm"
              />
              <div className="hidden sm:block">
                <h1 className="text-sm font-bold text-slate-900 leading-tight">School Fees Verification & Tracking</h1>
                <p className="text-[11px] font-semibold text-emerald-800">Kwapong Nursing Training College (KNTC)</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Currency & Academic Period Pill */}
            <div className="hidden md:flex items-center gap-2 bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>2025/2026 • First Sem</span>
              <span className="text-slate-400">|</span>
              <span className="text-brand-700 font-bold">GHS (GH₵)</span>
            </div>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotifDropdown(!notifDropdown)}
                className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifDropdown && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Notifications ({unreadCount} unread)</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs text-brand-600 hover:text-brand-800 font-semibold"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div
                          key={n._id || n.id}
                          onClick={() => markAsRead(n._id || n.id)}
                          className={`p-3.5 text-xs cursor-pointer transition-colors ${n.status === 'unread' ? 'bg-blue-50/60 hover:bg-blue-50' : 'hover:bg-slate-50'}`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-slate-900">{n.title}</span>
                            {n.status === 'unread' && <span className="w-2 h-2 rounded-full bg-brand-600"></span>}
                          </div>
                          <p className="text-slate-600 leading-relaxed">{n.message}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {new Date(n.createdAt).toLocaleDateString('en-GB')}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <div className="flex items-center gap-3 pl-2 sm:pl-3 border-l border-slate-200">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-bold text-slate-900 leading-tight">{user?.name}</p>
                <p className="text-[11px] font-semibold text-brand-600">{roleLabels[user?.role] || user?.role}</p>
              </div>

              <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center border border-brand-200 shadow-2xs">
                {user?.name?.slice(0, 2).toUpperCase() || 'US'}
              </div>

              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar for Desktop */}
        <aside className={`
          fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-slate-300 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <div className="h-full flex flex-col justify-between py-6 px-4">
            <div>
              {/* Mobile close button */}
              <div className="flex items-center justify-between mb-6 lg:hidden">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Navigation</span>
                <button onClick={() => setSidebarOpen(false)} className="p-1 rounded-md text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Role badge */}
              <div className="mb-6 px-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Signed in as</p>
                <p className="text-xs font-extrabold text-amber-400 mt-0.5 truncate">{roleLabels[user?.role] || user?.role}</p>
                {user?.studentId && (
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">{user.studentId}</p>
                )}
              </div>

              {/* Navigation Menu */}
              <nav className="space-y-1">
                {currentNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150
                        ${isActive 
                          ? 'bg-brand-600 text-white shadow-md shadow-brand-900/30 font-bold' 
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'}
                      `}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Bottom info */}
            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 text-center">
              <p className="font-semibold text-slate-200">KNTC Fees System v1.0 • Est. 2015</p>
              <p className="text-[10px] text-emerald-400 mt-0.5 italic">Disciplina Opus Et Eventus</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Timezone: Africa/Accra</p>
            </div>
          </div>
        </aside>

        {/* Backdrop for mobile */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* Content Outlet */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

