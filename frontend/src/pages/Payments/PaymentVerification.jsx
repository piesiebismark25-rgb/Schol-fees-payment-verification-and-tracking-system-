import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatGHS, formatAccraDate, getChannelLabel } from '../../utils/formatters';
import { 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  Clock, 
  RotateCcw, 
  AlertTriangle,
  Receipt,
  Search
} from 'lucide-react';

export function PaymentVerification() {
  const { user, hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'reversals'
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Verification modal
  const [selectedTx, setSelectedTx] = useState(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyMethod, setVerifyMethod] = useState('statement_reconciliation');
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Reject modal
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  // Reversal approval modal
  const [showReversalApproveModal, setShowReversalApproveModal] = useState(false);
  const [reversalApproveNotes, setReversalApproveNotes] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.getPayments();
      if (res.success) {
        setPayments(res.payments || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pendingPayments = payments.filter(p => p.status === 'pending_verification');
  const reversalRequests = payments.filter(p => p.status === 'reversal_pending');

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!selectedTx) return;
    try {
      setVerifying(true);
      const res = await api.verifyPayment(selectedTx._id || selectedTx.id, {
        method: verifyMethod,
        notes: verifyNotes
      });
      alert(res.message);
      setShowVerifyModal(false);
      setVerifyNotes('');
      loadData();
    } catch (err) {
      alert(err.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTx || !rejectReason) return;
    try {
      const res = await api.rejectPayment(selectedTx._id || selectedTx.id, rejectReason);
      alert(res.message);
      setShowRejectModal(false);
      setRejectReason('');
      loadData();
    } catch (err) {
      alert(err.message || 'Rejection failed.');
    }
  };

  const handleApproveReversal = async (approved) => {
    if (!selectedTx) return;
    try {
      const res = await api.approveReversal(selectedTx._id || selectedTx.id, {
        approved,
        notes: reversalApproveNotes
      });
      alert(res.message);
      setShowReversalApproveModal(false);
      setReversalApproveNotes('');
      loadData();
    } catch (err) {
      alert(err.message || 'Operation failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Accounts Office Desk</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Payment Verification & Reconciliation Queue</h2>
          <p className="text-xs text-slate-500 mt-0.5">Validate student-submitted payment evidence against authorized banking records.</p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl text-xs font-bold">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'pending' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Pending Verifications ({pendingPayments.length})
          </button>
          <button
            onClick={() => setActiveTab('reversals')}
            className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'reversals' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Reversal Requests ({reversalRequests.length})
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading verification queue..." />
      ) : activeTab === 'pending' ? (
        /* Pending Verifications Queue */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              {pendingPayments.length} Payments Awaiting Verification
            </span>
          </div>

          {pendingPayments.length === 0 ? (
            <EmptyState
              title="All Caught Up!"
              description="No payments currently awaiting verification in the queue."
              icon={CheckCircle2}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Transaction / Ref</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Channel & Bank</th>
                    <th className="py-3 px-4">Submitted Date</th>
                    <th className="py-3 px-4 text-right">Amount (GHS)</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingPayments.map((tx) => (
                    <tr key={tx._id || tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-slate-900 block">{tx.transactionId}</span>
                        <span className="text-[11px] text-brand-700 font-semibold">{tx.externalReference}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">{tx.studentName}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{tx.studentIndex}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 block">{tx.paymentProvider}</span>
                        <span className="text-[11px] text-slate-400">{getChannelLabel(tx.paymentChannel)}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {formatAccraDate(tx.paymentDate)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900 text-sm">
                        {formatGHS(tx.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => { setSelectedTx(tx); setShowVerifyModal(true); }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs transition-all cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Verify & Issue Receipt
                          </button>
                          <button
                            onClick={() => { setSelectedTx(tx); setShowRejectModal(true); }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Reversal Requests Queue */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800">
              {reversalRequests.length} Payment Reversal Requests Awaiting Head of Accounts Approval
            </span>
          </div>

          {reversalRequests.length === 0 ? (
            <EmptyState
              title="No Reversal Requests"
              description="There are no pending reversal approvals at this time."
              icon={CheckCircle2}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Transaction / Ref</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Reversal Reason</th>
                    <th className="py-3 px-4">Requested By</th>
                    <th className="py-3 px-4 text-right">Amount (GHS)</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reversalRequests.map((tx) => (
                    <tr key={tx._id || tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-slate-900 block">{tx.transactionId}</span>
                        <span className="text-[11px] text-slate-400">{tx.externalReference}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">{tx.studentName}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{tx.studentIndex}</span>
                      </td>
                      <td className="py-3.5 px-4 text-rose-700 font-medium max-w-xs">
                        {tx.reversalDetails?.reason || 'Reversal requested'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {tx.reversalDetails?.requestedBy || 'Accounts Staff'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 text-sm">
                        {formatGHS(tx.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {hasRole('super_admin', 'head_of_accounts') ? (
                          <button
                            onClick={() => { setSelectedTx(tx); setShowReversalApproveModal(true); }}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-xs text-xs"
                          >
                            Review & Decide
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Head of Accounts Only</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Verify Payment Modal */}
      <Modal isOpen={showVerifyModal} onClose={() => setShowVerifyModal(false)} title="Confirm Payment Verification">
        {selectedTx && (
          <form onSubmit={handleVerifySubmit} className="space-y-4 text-xs">
            <div className="bg-slate-50 p-4 rounded-xl space-y-2 border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Student:</span>
                <span className="font-bold text-slate-900">{selectedTx.studentName} ({selectedTx.studentIndex})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Provider & Channel:</span>
                <span className="font-semibold text-slate-800">{selectedTx.paymentProvider} ({getChannelLabel(selectedTx.paymentChannel)})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Transaction Reference:</span>
                <span className="font-mono font-bold text-brand-700">{selectedTx.externalReference}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-slate-200">
                <span className="text-slate-700">Amount to Verify:</span>
                <span className="font-mono text-emerald-600">{formatGHS(selectedTx.amount)}</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Verification Method / Evidence Source *</label>
              <select
                value={verifyMethod}
                onChange={(e) => setVerifyMethod(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="statement_reconciliation">Bank Statement Reconciliation</option>
                <option value="bank_api">Direct Bank / MoMo API Callback</option>
                <option value="manual_slip">Authorized Bank Branch Stamped Deposit Slip</option>
                <option value="pos">Campus Cash Office POS Terminal</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Verification Notes</label>
              <textarea
                rows={2}
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                placeholder="e.g. Confirmed on GCB daily clearing sheet line 14"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800">
              <p className="font-bold">Automated Post-Verification Actions:</p>
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[11px]">
                <li>Generates official electronic receipt with unique cryptographic hash</li>
                <li>Reduces student's outstanding fee balance automatically</li>
                <li>Sends immediate in-app & SMS notification to student</li>
                <li>Appends immutable entry to system audit trail</li>
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowVerifyModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={verifying}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md shadow-emerald-600/20 disabled:opacity-50"
              >
                {verifying ? 'Verifying...' : 'Officially Verify & Issue Receipt'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={showRejectModal} onClose={() => setShowRejectModal(false)} title="Reject Unverified Payment">
        <form onSubmit={handleRejectSubmit} className="space-y-4 text-xs">
          <p className="text-slate-600">
            Provide the official reason for rejecting this transaction submission. The student will be notified.
          </p>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Rejection Reason *</label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Reference number does not appear on bank statement / Invalid slip"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowRejectModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md shadow-rose-600/20"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>

      {/* Head of Accounts Reversal Approval Modal */}
      <Modal isOpen={showReversalApproveModal} onClose={() => setShowReversalApproveModal(false)} title="Authorize Payment Reversal">
        {selectedTx && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
              <p className="font-bold">Head of Accounts Reversal Decision</p>
              <p className="mt-1">Transaction: {selectedTx.transactionId} ({formatGHS(selectedTx.amount)})</p>
              <p>Requested Reason: {selectedTx.reversalDetails?.reason}</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Decision Notes</label>
              <textarea
                rows={2}
                value={reversalApproveNotes}
                onChange={(e) => setReversalApproveNotes(e.target.value)}
                placeholder="e.g. Authorized following bank debit memo #882"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleApproveReversal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
              >
                Reject Reversal (Keep Payment)
              </button>
              <button
                type="button"
                onClick={() => handleApproveReversal(true)}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md shadow-rose-600/20"
              >
                Approve Reversal & Adjust Ledger
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

