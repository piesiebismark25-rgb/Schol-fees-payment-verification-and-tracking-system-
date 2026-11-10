import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, Lock, Mail, ArrowRight, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await login(email, password);
      if (res.success) {
        if (res.user.role === 'student') {
          navigate('/student-portal');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Account Click Handler
  const setDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-brand-500 selection:text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <img
          src="/logo.jpg"
          alt="Kwapong Nursing Training College Crest"
          className="w-24 h-24 object-contain mx-auto mb-3 bg-white rounded-2xl p-1.5 shadow-xl border border-slate-200"
        />
        <h2 className="text-2xl font-black text-white tracking-tight">Kwapong Nursing Training College</h2>
        <p className="mt-1 text-sm text-emerald-400 font-semibold tracking-wide">Disciplina Opus Et Eventus (Est. 2015)</p>
        <p className="mt-0.5 text-xs text-slate-400 font-medium">School Fees Payment Verification and Tracking System</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-3xl sm:px-10 border border-slate-100">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-900">Sign in to your account</h3>
            <p className="text-xs text-slate-500 mt-1">Access the official student billing and payment verification portal.</p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Official Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. admin@kntc.edu.gh"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demonstration Role Shortcuts */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3 text-center">
              Quick Demo Accounts (One-Click Fill)
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDemoAccount('admin@kntc.edu.gh', 'Password@2025')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 text-left transition-colors font-medium text-slate-700"
              >
                <span className="font-bold block text-slate-900">Principal (Admin)</span>
                <span className="text-[10px] text-slate-500">College Administration</span>
              </button>

              <button
                type="button"
                onClick={() => setDemoAccount('head.accounts@kntc.edu.gh', 'Password@2025')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 text-left transition-colors font-medium text-slate-700"
              >
                <span className="font-bold block text-slate-900">Head of Accounts</span>
                <span className="text-[10px] text-slate-500">Mrs. Faustina Oduro</span>
              </button>

              <button
                type="button"
                onClick={() => setDemoAccount('officer@kntc.edu.gh', 'Password@2025')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 text-left transition-colors font-medium text-slate-700"
              >
                <span className="font-bold block text-slate-900">Accounts Officer</span>
                <span className="text-[10px] text-slate-500">Mr. Patrick Opuni</span>
              </button>

              <button
                type="button"
                onClick={() => setDemoAccount('student.rgn@kntc.edu.gh', 'Password@2025')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 text-left transition-colors font-medium text-slate-700"
              >
                <span className="font-bold block text-slate-900">Student Demo</span>
                <span className="text-[10px] text-slate-500">Abena Serwaa (RGN)</span>
              </button>

              <button
                type="button"
                onClick={() => setDemoAccount('bank.officer@kntc.edu.gh', 'Password@2025')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 text-left transition-colors font-medium text-slate-700"
              >
                <span className="font-bold block text-slate-900">Bank Officer</span>
                <span className="text-[10px] text-slate-500">GCB Bank Liaison</span>
              </button>

              <button
                type="button"
                onClick={() => setDemoAccount('auditor@kntc.edu.gh', 'Password@2025')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 text-left transition-colors font-medium text-slate-700"
              >
                <span className="font-bold block text-slate-900">Internal Auditor</span>
                <span className="text-[10px] text-slate-500">Ms. Cynthia Agyeiwaa</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-slate-500">
          <p>© 2025 Kwapong Nursing Training College (KNTC). All Rights Reserved.</p>
          <p className="mt-1">Standard Display Currency: Ghana Cedis (GHS) | Africa/Accra Time</p>
        </div>
      </div>
    </div>
  );
}

