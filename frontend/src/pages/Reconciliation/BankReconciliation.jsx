import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatGHS, formatAccraDate } from '../../utils/formatters';
import { 
  Layers, 
  UploadCloud, 
  CheckCircle2, 
  AlertTriangle, 
  FileSpreadsheet, 
  Eye, 
  Check, 
  FileText,
  Search
} from 'lucide-react';

export function BankReconciliation() {
  const { user, hasRole } = useAuth();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [resolutionData, setResolutionData] = useState({ resolution: 'resolved', notes: '' });

  // Upload Form
  const [bankName, setBankName] = useState('GCB Bank (Legon Branch)');
  const [accountNumber, setAccountNumber] = useState('1011130004921');
  const [parsedRows, setParsedRows] = useState([]);
  const [fileName, setFileName] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.getReconciliationBatches();
      if (res.success) {
        setBatches(res.batches || []);
        if (res.batches?.length > 0 && !selectedBatch) {
          setSelectedBatch(res.batches[0]);
        }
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

  // Handle CSV file selection and preview
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      if (lines.length <= 1) {
        alert('CSV file is empty.');
        return;
      }

      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length >= 3) {
          rows.push({
            date: parts[0],
            reference: parts[1],
            amount: parts[2],
            description: parts[3] || 'Bank transaction'
          });
        }
      }
      setParsedRows(rows);
    };
    reader.readAsText(file);
  };

  // Submit Bank Statement for Matching
  const handleProcessImport = async (e) => {
    e.preventDefault();
    if (parsedRows.length === 0) {
      alert('Please upload a valid CSV file with transactions.');
      return;
    }

    try {
      const res = await api.importBankStatement({
        bankName,
        accountNumber,
        fileName,
        rows: parsedRows
      });

      alert(res.message);
      setShowUploadModal(false);
      setParsedRows([]);
      setFileName('');
      loadData();
      if (res.batch) setSelectedBatch(res.batch);
    } catch (err) {
      alert(err.message || 'Failed to process bank statement.');
    }
  };

  // Resolve Discrepancy
  const handleResolveItem = async (e) => {
    e.preventDefault();
    if (!selectedBatch || !selectedItem) return;

    try {
      const res = await api.resolveDiscrepancyItem(selectedBatch._id || selectedBatch.id, {
        itemId: selectedItem.id,
        resolution: resolutionData.resolution,
        notes: resolutionData.notes
      });
      alert(res.message);
      setShowResolveModal(false);
      setResolutionData({ resolution: 'resolved', notes: '' });
      loadData();
      if (res.batch) setSelectedBatch(res.batch);
    } catch (err) {
      alert(err.message || 'Failed to resolve discrepancy.');
    }
  };

  // Approve Batch
  const handleApproveBatch = async () => {
    if (!selectedBatch) return;
    try {
      const res = await api.approveReconciliationBatch(selectedBatch._id || selectedBatch.id, 'Approved by Head of Accounts');
      alert(res.message);
      loadData();
      if (res.batch) setSelectedBatch(res.batch);
    } catch (err) {
      alert(err.message || 'Approval failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Part Seven Module</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Bank Reconciliation & Audit Matching</h2>
          <p className="text-xs text-slate-500 mt-0.5">Automated 3-way matching between bank statements and system-recorded collections.</p>
        </div>

        {hasRole('super_admin', 'head_of_accounts', 'accounts_officer') && (
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-600/20 transition-all cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Upload Bank Statement CSV
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner text="Retrieving bank reconciliation batches..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Batches Sidebar List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Reconciliation Batches</h3>

            {batches.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No reconciliation batches imported yet.</p>
            ) : (
              batches.map((b) => (
                <div
                  key={b._id || b.id}
                  onClick={() => setSelectedBatch(b)}
                  className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    (selectedBatch?._id === b._id || selectedBatch?.id === b.id)
                      ? 'border-brand-500 bg-brand-50/50 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="font-mono text-slate-900">{b.batchNumber}</span>
                    <StatusBadge status={b.status} size="xs" />
                  </div>
                  <p className="font-semibold text-slate-800 mt-1">{b.bankName}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                    <span>{b.totalBankRecords} Records</span>
                    <span className="font-mono font-bold text-slate-700">{formatGHS(b.totalBankAmount)}</span>
                  </div>
                  {b.discrepancyCount > 0 && (
                    <div className="mt-2 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {b.discrepancyCount} Discrepancies Flagged
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Batch Details & Transaction Matching Table */}
          <div className="lg:col-span-2 space-y-4">
            {selectedBatch ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{selectedBatch.bankName}</h3>
                      <StatusBadge status={selectedBatch.status} />
                    </div>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      Batch: {selectedBatch.batchNumber} • Acct: {selectedBatch.accountNumber} • File: {selectedBatch.fileName}
                    </p>
                  </div>

                  {hasRole('super_admin', 'head_of_accounts') && selectedBatch.status !== 'approved' && (
                    <button
                      onClick={handleApproveBatch}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      Authorize & Approve Batch
                    </button>
                  )}
                </div>

                {/* Summary stat cards */}
                <div className="grid grid-cols-3 gap-2 p-4 bg-slate-50 border-b border-slate-100 text-center text-xs">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Statement Amount</span>
                    <span className="font-mono font-black text-slate-900">{formatGHS(selectedBatch.totalBankAmount)}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-emerald-600 block text-[10px] uppercase font-bold">Matched Collections</span>
                    <span className="font-mono font-black text-emerald-700">{formatGHS(selectedBatch.matchedAmount)}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-rose-600 block text-[10px] uppercase font-bold">Discrepancies</span>
                    <span className="font-mono font-black text-rose-700">{selectedBatch.discrepancyCount} Records</span>
                  </div>
                </div>

                {/* Items matching table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 px-4">Bank Ref & Date</th>
                        <th className="py-2.5 px-4">Description</th>
                        <th className="py-2.5 px-4 text-right">Bank Amount</th>
                        <th className="py-2.5 px-4">System Match</th>
                        <th className="py-2.5 px-4 text-center">Match Status</th>
                        <th className="py-2.5 px-4 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedBatch.items || []).map((it) => (
                        <tr key={it.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-slate-900 block">{it.bankReference}</span>
                            <span className="text-[10px] text-slate-400">{it.bankDate}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                            {it.bankDescription}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {formatGHS(it.bankAmount)}
                          </td>
                          <td className="py-3 px-4 font-mono">
                            {it.systemTransactionId ? (
                              <div>
                                <span className="font-bold text-brand-700 block">{it.systemTransactionId}</span>
                                <span className="text-[10px] text-slate-500">{it.studentIndex}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">None</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <StatusBadge status={it.matchStatus} />
                            {it.resolutionStatus === 'resolved' && (
                              <span className="text-[10px] text-emerald-600 block mt-0.5">Resolved</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {it.matchStatus !== 'matched' && it.resolutionStatus !== 'resolved' && hasRole('super_admin', 'head_of_accounts', 'accounts_officer') ? (
                              <button
                                onClick={() => { setSelectedItem(it); setShowResolveModal(true); }}
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded font-semibold text-[11px]"
                              >
                                Resolve
                              </button>
                            ) : (
                              <span className="text-emerald-600 text-xs font-bold">✓ Ok</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState
                title="Select a reconciliation batch"
                description="Click on any imported batch from the list on the left to review matched records and resolve discrepancies."
                icon={Layers}
              />
            )}
          </div>
        </div>
      )}

      {/* Upload Bank Statement Modal */}
      <Modal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} title="Import Authorized Bank Statement (CSV)">
        <form onSubmit={handleProcessImport} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Bank Name *</label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="GCB Bank (Legon Branch)">GCB Bank (Legon Branch)</option>
                <option value="Ecobank Ghana (Accra Central)">Ecobank Ghana (Accra Central)</option>
                <option value="Consolidated Bank Ghana (CBG)">Consolidated Bank Ghana (CBG)</option>
                <option value="Zenith Bank Ghana">Zenith Bank Ghana</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Institutional Account Number *</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
              />
            </div>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-brand-500 transition-colors">
            <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="font-bold text-slate-700 mb-1">Upload CSV Bank Statement</p>
            <p className="text-[11px] text-slate-400 mb-3">Expected format: Date, Reference, Amount, Description</p>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
            />
          </div>

          {parsedRows.length > 0 && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800">
              <p className="font-bold">Ready to Match {parsedRows.length} Bank Transactions</p>
              <p className="text-[11px] mt-0.5">The engine will cross-reference internal transaction codes, amounts, and dates.</p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowUploadModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={parsedRows.length === 0}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-md shadow-brand-600/20 disabled:opacity-50"
            >
              Start Automated Reconciliation
            </button>
          </div>
        </form>
      </Modal>

      {/* Resolve Discrepancy Modal */}
      <Modal isOpen={showResolveModal} onClose={() => setShowResolveModal(false)} title="Resolve Reconciliation Discrepancy">
        {selectedItem && (
          <form onSubmit={handleResolveItem} className="space-y-4 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl space-y-1 border">
              <p className="font-mono font-bold text-slate-900">Reference: {selectedItem.bankReference}</p>
              <p className="text-slate-600">Bank Amount: {formatGHS(selectedItem.bankAmount)}</p>
              <p className="text-amber-700 font-bold">Issue: {selectedItem.matchStatus}</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Resolution Action *</label>
              <select
                value={resolutionData.resolution}
                onChange={(e) => setResolutionData({ ...resolutionData, resolution: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="resolved">Mark as Manually Verified & Resolved</option>
                <option value="ignored">Ignore (Bank Charge / Non-fee Credit)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Resolution Notes *</label>
              <textarea
                rows={2}
                value={resolutionData.notes}
                onChange={(e) => setResolutionData({ ...resolutionData, notes: e.target.value })}
                placeholder="e.g. Verified with paper deposit slip #991 signed by branch manager"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md shadow-emerald-600/20"
              >
                Save Resolution
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

