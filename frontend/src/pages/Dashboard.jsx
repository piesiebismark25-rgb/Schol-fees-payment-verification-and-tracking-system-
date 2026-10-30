import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { formatGHS, formatAccraDate, getChannelLabel } from '../utils/formatters';
import { 
  DollarSign, 
  Users, 
  CreditCard, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  FileText, 
  Layers, 
  TrendingUp, 
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid 
} from 'recharts';

export function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.getDashboardStats();
      if (res.success && res.stats) {
        setStats(res.stats);
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <LoadingSpinner text="Loading Accounts Office financial dashboard..." />;

  if (error) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm">
        <p className="font-bold">Error loading dashboard</p>
        <p className="mt-1">{error}</p>
        <button onClick={loadData} className="mt-3 px-3 py-1.5 bg-rose-600 text-white text-xs font-bold rounded-lg">
          Retry
        </button>
      </div>
    );
  }

  // Prepare chart data
  const channelData = Object.entries(stats.channelDistribution || {}).map(([key, val]) => ({
    name: getChannelLabel(key),
    value: val
  }));

  const programmeData = Object.entries(stats.programmeCollections || {}).map(([key, val]) => ({
    name: key.length > 18 ? key.slice(0, 15) + '...' : key,
    fullName: key,
    amount: val
  }));

  const monthlyData = Object.entries(stats.monthlyCollections || {}).map(([key, val]) => ({
    month: key,
    collections: val
  }));

  const COLORS = ['#0c87eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  return (
    <div className="space-y-8">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Accounts Office Overview</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Financial Operations & Collections</h2>
          <p className="text-xs text-slate-500 mt-0.5">Real-time balances calculated from verified database ledgers.</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            to="/billing"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-slate-600" />
            Billing / Invoices
          </Link>
          <Link
            to="/reconciliation"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-slate-600" />
            Bank Statement Import
          </Link>
          <Link
            to="/verification"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-600/20 transition-all"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verify Payments ({stats.pendingPaymentsCount})
          </Link>
        </div>
      </div>

      {/* Main KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Assessed Fees"
          value={formatGHS(stats.totalAssessed)}
          subtitle="Issued semester invoices"
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          title="Verified Collections"
          value={formatGHS(stats.totalVerifiedCollections)}
          subtitle={`${((stats.totalVerifiedCollections / (stats.totalAssessed || 1)) * 100).toFixed(1)}% collection rate`}
          icon={CheckCircle2}
          color="emerald"
          trend="Realized Funds"
        />
        <StatCard
          title="Outstanding Balance"
          value={formatGHS(stats.totalOutstandingBalance)}
          subtitle="Pending student arrears"
          icon={AlertCircle}
          color="rose"
        />
        <StatCard
          title="Pending Verification"
          value={formatGHS(stats.pendingAmount)}
          subtitle={`${stats.pendingPaymentsCount} transactions awaiting approval`}
          icon={Clock}
          color="amber"
        />
      </div>

      {/* Secondary Metrics: Student Enrollment & Payment Compliance */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div className="p-3 bg-slate-50 rounded-lg">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Total Enrolled</p>
          <p className="text-lg font-black text-slate-900 mt-1">{stats.totalStudents} Students</p>
        </div>
        <div className="p-3 bg-emerald-50 rounded-lg">
          <p className="text-[11px] font-bold text-emerald-700 uppercase">Fully Paid</p>
          <p className="text-lg font-black text-emerald-800 mt-1">{stats.fullyPaidCount} Students</p>
        </div>
        <div className="p-3 bg-amber-50 rounded-lg">
          <p className="text-[11px] font-bold text-amber-700 uppercase">Partially Paid</p>
          <p className="text-lg font-black text-amber-800 mt-1">{stats.partiallyPaidCount} Students</p>
        </div>
        <div className="p-3 bg-rose-50 rounded-lg">
          <p className="text-[11px] font-bold text-rose-700 uppercase">Zero Payment</p>
          <p className="text-lg font-black text-rose-800 mt-1">{stats.noPaymentCount} Students</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Collections by Channel */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Collections by Channel</h3>
            <span className="text-[11px] text-slate-400 font-medium">GHS breakdown</span>
          </div>

          <div className="h-64">
            {channelData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No verified collections recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={channelData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={50}
                    paddingAngle={4}
                  >
                    {channelData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatGHS(value)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-4 space-y-2">
            {channelData.map((ch, idx) => (
              <div key={ch.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                  {ch.name}
                </span>
                <span className="font-bold text-slate-900">{formatGHS(ch.value)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Collections by Programme */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Verified Collections by Programme</h3>
              <p className="text-xs text-slate-400">Aggregated revenue by department/degree</p>
            </div>
            <Link to="/reports" className="text-xs text-brand-600 font-bold hover:underline flex items-center gap-1">
              View Detailed Report <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="h-72">
            {programmeData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No programme collections yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={programmeData} margin={{ top: 10, right: 10, left: 0, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} interval={0} angle={-15} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `GH₵${v >= 1000 ? (v/1000) + 'k' : v}`} />
                  <Tooltip 
                    formatter={(v) => [formatGHS(v), 'Collected']}
                    labelFormatter={(label, payload) => payload[0]?.payload?.fullName || label}
                  />
                  <Bar dataKey="amount" fill="#0c87eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Latest Verified Payment Transactions</h3>
            <p className="text-xs text-slate-400">Transactions officially confirmed and receipted</p>
          </div>
          <Link to="/payments" className="text-xs text-brand-600 font-bold hover:underline">
            View All Transactions →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Txn ID / Ref</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Payment Channel</th>
                <th className="py-3 px-4">Verified Date</th>
                <th className="py-3 px-4 text-right">Amount (GHS)</th>
                <th className="py-3 px-4 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.recentVerified?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No verified transactions yet.
                  </td>
                </tr>
              ) : (
                stats.recentVerified?.map((tx) => (
                  <tr key={tx._id || tx.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-slate-900 block">{tx.transactionId}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{tx.externalReference}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{tx.studentName}</span>
                      <span className="text-[11px] text-slate-500 font-mono">{tx.studentIndex}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <span className="font-medium">{tx.paymentProvider}</span>
                      <span className="text-[11px] text-slate-400 block">{getChannelLabel(tx.paymentChannel)}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {formatAccraDate(tx.verificationDetails?.verifiedAt || tx.paymentDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 text-sm">
                      {formatGHS(tx.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Link
                        to={`/receipts/${tx.receiptId || tx.receiptNumber}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        {tx.receiptNumber || 'Receipt'}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

