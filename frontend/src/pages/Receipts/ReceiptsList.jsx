import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../services/api';
import { ReceiptCard } from '../../components/ui/ReceiptCard';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/Badge';
import { formatGHS, formatAccraDate, getChannelLabel } from '../../utils/formatters';
import { Receipt, Search, ShieldCheck, Download, Eye } from 'lucide-react';

export function ReceiptsList() {
  const { id } = useParams(); // Optional receipt ID in route
  const [receipts, setReceipts] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [institution, setInstitution] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [resRcp, resSettings] = await Promise.all([
        api.getReceipts(),
        api.getSettings()
      ]);

      if (resRcp.success) {
        setReceipts(resRcp.receipts || []);
        if (id) {
          const matched = resRcp.receipts?.find(r => r._id === id || r.id === id || r.receiptNumber === id);
          if (matched) setSelectedReceipt(matched);
        }
      }
      if (resSettings.success && resSettings.settings) {
        setInstitution({
          name: resSettings.settings.institutionName,
          address: resSettings.settings.institutionAddress,
          phone: resSettings.settings.institutionPhone,
          email: resSettings.settings.institutionEmail,
          logo: resSettings.settings.logoUrl
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const filteredReceipts = receipts.filter(r => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      (r.receiptNumber && r.receiptNumber.toLowerCase().includes(term)) ||
      (r.studentName && r.studentName.toLowerCase().includes(term)) ||
      (r.studentIndex && r.studentIndex.toLowerCase().includes(term)) ||
      (r.externalReference && r.externalReference.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Verification Certificate</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Official Electronic Receipts</h2>
          <p className="text-xs text-slate-500 mt-0.5">Government & bank-certified payment vouchers with cryptographic verification signatures.</p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Retrieving verified electronic receipts..." />
      ) : selectedReceipt ? (
        <div className="space-y-4">
          <button
            onClick={() => setSelectedReceipt(null)}
            className="text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1 cursor-pointer"
          >
            ← Back to All Receipts
          </button>
          <ReceiptCard receipt={selectedReceipt} institution={institution} />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by receipt number, student name, index number..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-slate-900"
              />
            </div>
          </div>

          {/* Receipts Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {filteredReceipts.length === 0 ? (
              <EmptyState
                title="No receipts found"
                description="No electronic receipts have been generated or match your search."
                icon={Receipt}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Receipt Number</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Payment Method</th>
                      <th className="py-3 px-4">Date Issued</th>
                      <th className="py-3 px-4 text-right">Amount Paid</th>
                      <th className="py-3 px-4 text-right">Balance After</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReceipts.map((r) => (
                      <tr key={r._id || r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-slate-900 block">{r.receiptNumber}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{r.verificationCode?.slice(0, 12)}...</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block">{r.studentName}</span>
                          <span className="text-[11px] text-slate-500 font-mono">{r.studentIndex}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-800 block">{r.paymentProvider}</span>
                          <span className="text-[11px] text-slate-400 font-mono">{r.externalReference}</span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {formatAccraDate(r.verificationDate || r.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 text-sm">
                          {formatGHS(r.amountPaid)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-700">
                          {formatGHS(r.remainingBalance)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => setSelectedReceipt(r)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg font-bold text-xs transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View Voucher
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

