import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { formatGHS, formatAccraDate, getChannelLabel } from '../utils/formatters';
import { 
  DollarSign, 
  CreditCard, 
  Clock, 
  Receipt, 
  FileText, 
  Send, 
  ShieldCheck, 
  CheckCircle, 
  AlertCircle,
  Smartphone,
  Building,
  Upload
} from 'lucide-react';

export function StudentDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Submit Payment Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payChannel, setPayChannel] = useState('mobile_money');
  const [payProvider, setPayProvider] = useState('MTN Mobile Money');
  const [payRef, setPayRef] = useState('');
  const [payerName, setPayerName] = useState('');
  const [payPhone, setPayPhone] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchStudentData = async () => {
    try {
      setLoading(true);
      setError('');
      // In student mode, fetch by student index or id
      const targetId = user?.studentId || user?.studentDetails?._id || user?._id;
      const res = await api.getStudentById(targetId);
      if (res.success) {
        setProfile(res);
      }
    } catch (err) {
      setError(err.message || 'Unable to retrieve student fee profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, [user]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payAmount || !payRef) {
      alert('Please provide the amount and transaction reference.');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitSuccess('');
      const payload = {
        studentIndex: profile?.student?.studentId || user?.studentId,
        amount: Number(payAmount),
        paymentChannel: payChannel,
        paymentProvider: payProvider,
        externalReference: payRef,
        payerName: payerName || user?.name,
        payerPhone: payPhone || user?.phone,
        paymentDate: new Date().toISOString()
      };

      const res = await api.recordPayment(payload);
      if (res.success) {
        setSubmitSuccess(res.message);
        setPayAmount('');
        setPayRef('');
        fetchStudentData();
        setTimeout(() => {
          setShowPayModal(false);
          setSubmitSuccess('');
        }, 3000);
      }
    } catch (err) {
      alert(err.message || 'Failed to submit payment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading student account & fee records..." />;

  const student = profile?.student || {};
  const invoices = profile?.invoices || [];
  const payments = profile?.payments || [];
  const receipts = profile?.receipts || [];

  const totalAssessed = student.totalAssessed || 0;
  const totalPaid = student.totalPaid || 0;
  const balance = student.outstandingBalance || 0;
  const paymentPercent = totalAssessed > 0 ? Math.min(100, Math.round((totalPaid / totalAssessed) * 100)) : 100;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Student Welcome & Profile Card */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold border border-white/10">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Student Fee Account
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{student.fullName || user?.name}</h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="font-mono bg-white/15 px-2.5 py-1 rounded-md font-bold text-white">{student.studentId || user?.studentId}</span>
              <span>•</span>
              <span>{student.programmeName || 'Registered General Nursing (RGN)'}</span>
              <span>•</span>
              <span className="font-semibold text-amber-300">Level {student.currentLevel || 100}</span>
              <span>•</span>
              <span>Academic Year 2025/2026</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setShowPayModal(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold text-xs shadow-lg shadow-amber-400/20 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Report / Submit Payment
            </button>
            <Link
              to={`/students/${student._id || student.id || user?.studentId}/statement`}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all"
            >
              <FileText className="w-4 h-4" />
              Official Statement
            </Link>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-8 pt-6 border-t border-white/10">
          <div className="flex items-center justify-between text-xs font-bold mb-2">
            <span className="text-slate-300">Fee Payment Progress</span>
            <span className="text-amber-300 font-mono text-sm">{paymentPercent}% Completed</span>
          </div>
          <div className="w-full bg-white/15 rounded-full h-3 overflow-hidden p-0.5 border border-white/10">
            <div 
              className="bg-gradient-to-r from-emerald-400 to-amber-300 h-full rounded-full transition-all duration-500 shadow-sm"
              style={{ width: `${paymentPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPI Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Assessed Fees"
          value={formatGHS(totalAssessed)}
          subtitle="Semester approved charges"
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          title="Verified Payments"
          value={formatGHS(totalPaid)}
          subtitle="Officially receipted funds"
          icon={CheckCircle}
          color="emerald"
        />
        <StatCard
          title="Outstanding Balance"
          value={formatGHS(balance)}
          subtitle={balance <= 0 ? 'Account fully settled' : 'Amount due for current semester'}
          icon={AlertCircle}
          color={balance <= 0 ? 'emerald' : 'rose'}
        />
      </div>

      {/* Payment History & Receipts Tabs */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Payment Transactions & Status</h3>
            <p className="text-xs text-slate-500">Track pending verifications and access verified electronic receipts.</p>
          </div>
          <span className="text-xs font-semibold text-slate-400">Total: {payments.length} Records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Transaction / Ref</th>
                <th className="py-3 px-4">Channel & Provider</th>
                <th className="py-3 px-4">Payment Date</th>
                <th className="py-3 px-4 text-right">Amount (GHS)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Official Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No payment records submitted yet. Click "Report / Submit Payment" above.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id || p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-bold text-slate-900 block">{p.transactionId}</span>
                      <span className="text-[11px] text-slate-400">{p.externalReference}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800 block">{p.paymentProvider}</span>
                      <span className="text-[11px] text-slate-400">{getChannelLabel(p.paymentChannel)}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {formatAccraDate(p.paymentDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 text-sm">
                      {formatGHS(p.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={p.status} />
                      {p.status === 'pending_verification' && (
                        <p className="text-[10px] text-amber-600 mt-1 font-medium">Under Accounts review</p>
                      )}
                      {p.status === 'rejected' && (
                        <p className="text-[10px] text-rose-600 mt-1">{p.rejectionReason || 'Rejected'}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {p.status === 'verified' && p.receiptNumber ? (
                        <Link
                          to={`/receipts/${p.receiptId || p.receiptNumber}`}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-colors"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          View Receipt
                        </Link>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">Available after verification</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report Payment Modal */}
      <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title="Submit / Report Fee Payment">
        {submitSuccess ? (
          <div className="p-6 text-center space-y-3">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Payment Submitted for Verification</h4>
            <p className="text-xs text-slate-600">{submitSuccess}</p>
          </div>
        ) : (
          <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 leading-relaxed">
              <p className="font-bold flex items-center gap-1.5 mb-1">
                <AlertCircle className="w-4 h-4 text-blue-600" />
                Payment Verification Notice
              </p>
              Please enter the exact transaction reference from your bank deposit slip or Mobile Money confirmation message. The Accounts Office will verify it with the bank statement before releasing your official receipt.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount Paid (Ghana Cedis)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="e.g. 2500.00"
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Channel</label>
                <select
                  value={payChannel}
                  onChange={(e) => {
                    setPayChannel(e.target.value);
                    if (e.target.value === 'mobile_money') setPayProvider('MTN Mobile Money');
                    else setPayProvider('GCB Bank');
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
                >
                  <option value="mobile_money">Mobile Money (MTN, Telecel, AT)</option>
                  <option value="bank_deposit">Bank Cash Deposit (Branch Slip)</option>
                  <option value="bank_transfer">Bank Transfer / ACH / GhIPSS</option>
                  <option value="online_card">Online Card / Web Payment</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Provider / Bank Name</label>
                <select
                  value={payProvider}
                  onChange={(e) => setPayProvider(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
                >
                  {payChannel === 'mobile_money' ? (
                    <>
                      <option value="MTN Mobile Money">MTN Mobile Money</option>
                      <option value="Telecel Cash">Telecel Cash</option>
                      <option value="AT Money">AT Money (AirtelTigo)</option>
                    </>
                  ) : (
                    <>
                      <option value="GCB Bank">GCB Bank</option>
                      <option value="Ecobank Ghana">Ecobank Ghana</option>
                      <option value="Consolidated Bank Ghana (CBG)">Consolidated Bank Ghana (CBG)</option>
                      <option value="Zenith Bank">Zenith Bank</option>
                      <option value="Absa Bank Ghana">Absa Bank Ghana</option>
                      <option value="Standard Chartered">Standard Chartered</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Transaction Reference / Slip No.</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="e.g. MM-20251030-98421"
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Depositor / Payer Name</label>
                <input
                  type="text"
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  placeholder={student.fullName}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payer Contact Number</label>
                <input
                  type="text"
                  value={payPhone}
                  onChange={(e) => setPayPhone(e.target.value)}
                  placeholder="+233 24 000 0000"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-600/20 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit for Verification'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

