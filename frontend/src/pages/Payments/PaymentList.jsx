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
  CreditCard, 
  Search, 
  PlusCircle, 
  ShieldCheck, 
  Eye, 
  RotateCcw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export function PaymentList() {
  const { user, hasRole } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');

  // Modals
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [showReversalModal, setShowReversalModal] = useState(false);
  const [reversalReason, setReversalReason] = useState('');

  // Record Form
  const [newPayment, setNewPayment] = useState({
    studentIndex: '',
    amount: '',
    paymentChannel: 'mobile_money',
    paymentProvider: 'MTN Mobile Money',
    externalReference: '',
    payerName: '',
    payerPhone: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      if (channelFilter) params.append('channel', channelFilter);

      const res = await api.getPayments(params.toString());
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
  }, [search, statusFilter, channelFilter]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      const res = await api.recordPayment(newPayment);
      alert(res.message);
      setShowRecordModal(false);
      setNewPayment({
        studentIndex: '',
        amount: '',
        paymentChannel: 'mobile_money',
        paymentProvider: 'MTN Mobile Money',
        externalReference: '',
        payerName: '',
        payerPhone: ''
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Payment recording failed.');
    }
  };

  const handleRequestReversal = async (e) => {
    e.preventDefault();
    if (!selectedPayment) return;
    try {
      const res = await api.requestReversal(selectedPayment._id || selectedPayment.id, reversalReason);
      alert(res.message);
      setShowReversalModal(false);
      setReversalReason('');
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to submit reversal request.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Financial Ledger</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Payment Transactions & Audit</h2>
          <p className="text-xs text-slate-500 mt-0.5">Track all fee deposits, mobile money transfers, and verification states.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowRecordModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-600/20 transition-all cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record Payment
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by transaction ID, bank reference, or student name..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Statuses</option>
            <option value="verified">Verified</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="rejected">Rejected</option>
            <option value="reversal_pending">Reversal Pending</option>
            <option value="reversed">Reversed</option>
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Channels</option>
            <option value="mobile_money">Mobile Money</option>
            <option value="bank_deposit">Bank Deposit</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="online_card">Online Card</option>
          </select>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Retrieving transaction ledger..." />
        ) : payments.length === 0 ? (
          <EmptyState
            title="No transactions found"
            description="No transactions match your search or filter settings."
            icon={CreditCard}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">External Reference</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Channel & Provider</th>
                  <th className="py-3 px-4">Payment Date</th>
                  <th className="py-3 px-4 text-right">Amount (GHS)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id || p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {p.transactionId}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                      {p.externalReference}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{p.studentName}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{p.studentIndex}</span>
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
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => { setSelectedPayment(p); setShowDetailModal(true); }}
                          className="p-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {p.status === 'verified' && p.receiptNumber && (
                          <Link
                            to={`/receipts/${p.receiptId || p.receiptNumber}`}
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg font-bold"
                            title="View Official Receipt"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </Link>
                        )}
                        {p.status === 'verified' && hasRole('super_admin', 'head_of_accounts', 'accounts_officer') && (
                          <button
                            onClick={() => { setSelectedPayment(p); setShowReversalModal(true); }}
                            className="p-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 rounded-lg"
                            title="Request Reversal"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      <Modal isOpen={showRecordModal} onClose={() => setShowRecordModal(false)} title="Record / Submit Payment">
        <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Student Index Number *</label>
              <input
                type="text"
                value={newPayment.studentIndex}
                onChange={(e) => setNewPayment({ ...newPayment, studentIndex: e.target.value })}
                placeholder="e.g. AMIT/2025/001"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Amount Paid (Ghana Cedis) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={newPayment.amount}
                onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                placeholder="e.g. 2500.00"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Payment Channel *</label>
              <select
                value={newPayment.paymentChannel}
                onChange={(e) => {
                  const ch = e.target.value;
                  setNewPayment({
                    ...newPayment,
                    paymentChannel: ch,
                    paymentProvider: ch === 'mobile_money' ? 'MTN Mobile Money' : 'GCB Bank'
                  });
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="mobile_money">Mobile Money</option>
                <option value="bank_deposit">Bank Cash Deposit (Slip)</option>
                <option value="bank_transfer">Bank Transfer / ACH</option>
                <option value="online_card">Online Card</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Provider / Bank *</label>
              <select
                value={newPayment.paymentProvider}
                onChange={(e) => setNewPayment({ ...newPayment, paymentProvider: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {newPayment.paymentChannel === 'mobile_money' ? (
                  <>
                    <option value="MTN Mobile Money">MTN Mobile Money</option>
                    <option value="Telecel Cash">Telecel Cash</option>
                    <option value="AT Money">AT Money</option>
                  </>
                ) : (
                  <>
                    <option value="GCB Bank">GCB Bank</option>
                    <option value="Ecobank Ghana">Ecobank Ghana</option>
                    <option value="Consolidated Bank Ghana (CBG)">Consolidated Bank Ghana (CBG)</option>
                    <option value="Zenith Bank">Zenith Bank</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">External Transaction Reference / Slip No. *</label>
            <input
              type="text"
              value={newPayment.externalReference}
              onChange={(e) => setNewPayment({ ...newPayment, externalReference: e.target.value })}
              placeholder="e.g. MM-20251030-98421 or GCB-DEP-994"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowRecordModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-md shadow-brand-600/20"
            >
              Submit Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Transaction Details Modal */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Transaction Information">
        {selectedPayment && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <p className="font-mono font-bold text-sm text-slate-900">{selectedPayment.transactionId}</p>
                <p className="text-slate-500 font-mono text-[11px]">{selectedPayment.externalReference}</p>
              </div>
              <StatusBadge status={selectedPayment.status} />
            </div>

            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl">
              <div>
                <span className="text-slate-400 block">Student</span>
                <span className="font-bold text-slate-900 text-sm">{selectedPayment.studentName}</span>
                <span className="text-slate-500 font-mono block">{selectedPayment.studentIndex}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block">Amount</span>
                <span className="font-mono font-bold text-emerald-600 text-lg">{formatGHS(selectedPayment.amount)}</span>
              </div>
            </div>

            {selectedPayment.verificationDetails && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1 text-emerald-800">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Verification Record
                </p>
                <p>Verified By: {selectedPayment.verificationDetails.verifiedByName}</p>
                <p>Verified At: {formatAccraDate(selectedPayment.verificationDetails.verifiedAt, true)}</p>
                <p>Method: {selectedPayment.verificationDetails.method}</p>
              </div>
            )}

            {selectedPayment.receiptNumber && (
              <div className="flex items-center justify-between p-3 bg-slate-100 rounded-xl">
                <div>
                  <span className="text-[11px] text-slate-500 block font-medium">Official Receipt Issued:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedPayment.receiptNumber}</span>
                </div>
                <Link
                  to={`/receipts/${selectedPayment.receiptId || selectedPayment.receiptNumber}`}
                  className="px-3 py-1.5 bg-brand-600 text-white rounded-lg font-bold text-xs"
                >
                  View Receipt
                </Link>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reversal Request Modal */}
      <Modal isOpen={showReversalModal} onClose={() => setShowReversalModal(false)} title="Request Payment Reversal">
        <form onSubmit={handleRequestReversal} className="space-y-4 text-xs">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
            <p className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              Reversal Policy Notice
            </p>
            Reversals require authorization from the Head of Accounts. Once approved, the student's fee ledger will be restored and the issued receipt invalidated.
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason for Reversal *</label>
            <textarea
              rows={3}
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder="e.g. Bank chargeback / Disputed duplicate deposit / Returned cheque"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowReversalModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md shadow-rose-600/20"
            >
              Submit Reversal Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

