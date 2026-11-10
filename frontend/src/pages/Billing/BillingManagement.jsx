import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatGHS, formatAccraDate } from '../../utils/formatters';
import { 
  FileText, 
  Search, 
  PlusCircle, 
  Layers, 
  Printer, 
  Download, 
  CheckCircle2, 
  Tag, 
  Filter,
  DollarSign,
  AlertCircle,
  Eye
} from 'lucide-react';

export function BillingManagement() {
  const { user, hasRole } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showSingleModal, setShowSingleModal] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Data helpers
  const [academicYears, setAcademicYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [feeStructures, setFeeStructures] = useState([]);

  // Batch Form
  const [batchData, setBatchData] = useState({
    academicYearId: '',
    semesterId: '',
    programmeId: '',
    level: 100
  });

  // Single Form
  const [singleData, setSingleData] = useState({
    studentId: '',
    feeStructureId: '',
    academicYearId: '',
    semesterId: '',
    dueDate: ''
  });

  // Adjustment Form
  const [adjustData, setAdjustData] = useState({
    type: 'scholarship',
    amount: '',
    reason: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);

      const [resInv, resYrs, resSems, resProgs, resFees] = await Promise.all([
        api.getInvoices(params.toString()),
        api.getAcademicYears(),
        api.getSemesters(),
        api.getProgrammes(),
        api.getFeeStructures()
      ]);

      if (resInv.success) setInvoices(resInv.invoices || []);
      if (resYrs.success) {
        setAcademicYears(resYrs.academicYears || []);
        if (resYrs.academicYears?.length > 0 && !batchData.academicYearId) {
          setBatchData(prev => ({ ...prev, academicYearId: resYrs.academicYears[0]._id || resYrs.academicYears[0].id }));
          setSingleData(prev => ({ ...prev, academicYearId: resYrs.academicYears[0]._id || resYrs.academicYears[0].id }));
        }
      }
      if (resSems.success) {
        setSemesters(resSems.semesters || []);
        if (resSems.semesters?.length > 0 && !batchData.semesterId) {
          setBatchData(prev => ({ ...prev, semesterId: resSems.semesters[0]._id || resSems.semesters[0].id }));
          setSingleData(prev => ({ ...prev, semesterId: resSems.semesters[0]._id || resSems.semesters[0].id }));
        }
      }
      if (resProgs.success) {
        setProgrammes(resProgs.programmes || []);
        if (resProgs.programmes?.length > 0 && !batchData.programmeId) {
          setBatchData(prev => ({ ...prev, programmeId: resProgs.programmes[0]._id || resProgs.programmes[0].id }));
        }
      }
      if (resFees.success) {
        setFeeStructures(resFees.feeStructures || []);
        if (resFees.feeStructures?.length > 0 && !singleData.feeStructureId) {
          setSingleData(prev => ({ ...prev, feeStructureId: resFees.feeStructures[0]._id || resFees.feeStructures[0].id }));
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
  }, [search, statusFilter]);

  // Handle Batch Generate
  const handleBatchGenerate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.generateBatchInvoices(batchData);
      alert(res.message);
      setShowBatchModal(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Batch generation failed.');
    }
  };

  // Handle Single Student Invoice
  const handleSingleGenerate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createSingleInvoice(singleData);
      alert('Invoice created successfully.');
      setShowSingleModal(false);
      setSingleData({ ...singleData, studentId: '' });
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to create invoice.');
    }
  };

  // Handle Adjustment (Scholarship/Waiver/Discount)
  const handleApplyAdjustment = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      const res = await api.addInvoiceAdjustment(selectedInvoice._id || selectedInvoice.id, adjustData);
      alert(res.message);
      setShowAdjustModal(false);
      setAdjustData({ type: 'scholarship', amount: '', reason: '' });
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to apply adjustment.');
    }
  };

  // PDF Invoice Download
  const downloadInvoicePDF = (inv) => {
    const doc = new jsPDF();
    doc.setFillColor(21, 128, 61);
    doc.rect(0, 0, 210, 32, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('KWAPONG NURSING TRAINING COLLEGE', 105, 14, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('OFFICIAL STUDENT FEE BILL & ASSESSMENT INVOICE (EST. 2015)', 105, 22, { align: 'center' });

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Invoice No: ${inv.invoiceNumber}`, 15, 42);
    doc.text(`Due Date: ${formatAccraDate(inv.dueDate)}`, 140, 42);

    const studentInfo = [
      ['Student Name:', inv.studentName, 'Index Number:', inv.studentIndex],
      ['Programme:', inv.programmeName || 'Nursing Sciences', 'Academic Level:', `Level ${inv.level}`],
      ['Academic Period:', `${inv.academicYearName || '2025/2026'} - ${inv.semesterName || 'First Semester'}`, 'Status:', inv.status.toUpperCase()]
    ];

    doc.autoTable({
      startY: 48,
      body: studentInfo,
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', textColor: [100, 116, 139], width: 35 },
        1: { textColor: [15, 23, 42], width: 65 },
        2: { fontStyle: 'bold', textColor: [100, 116, 139], width: 35 },
        3: { textColor: [15, 23, 42], width: 55 }
      }
    });

    const items = (inv.items || []).map(it => [it.categoryName, formatGHS(it.amount)]);

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 6,
      head: [['Fee Component Category', 'Amount (Ghana Cedis)']],
      body: items,
      theme: 'striped',
      headStyles: { fillColor: [21, 128, 61] },
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: {
        0: { width: 130 },
        1: { halign: 'right', fontStyle: 'bold', width: 50 }
      }
    });

    const totals = [
      ['Subtotal Assessed Fees', formatGHS(inv.subtotal)],
      ['Approved Adjustments / Scholarships', `-${formatGHS(inv.totalAdjustments)}`],
      ['Net Total Payable Amount', formatGHS(inv.totalAmount)],
      ['Verified Amount Paid', formatGHS(inv.amountPaid)],
      ['Outstanding Balance Due', formatGHS(inv.outstandingBalance)]
    ];

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 4,
      body: totals,
      theme: 'plain',
      styles: { fontSize: 9.5, cellPadding: 2.5 },
      columnStyles: {
        0: { fontStyle: 'bold', halign: 'right', width: 130 },
        1: { fontStyle: 'bold', halign: 'right', textColor: [21, 128, 61], width: 50 }
      }
    });

    doc.save(`Invoice_${inv.invoiceNumber}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Part Ten Module</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Billing & Student Fee Assessment</h2>
          <p className="text-xs text-slate-500 mt-0.5">Generate invoices, apply scholarships & fee waivers, and manage student billings.</p>
        </div>

        {hasRole('super_admin', 'head_of_accounts', 'accounts_officer') && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => setShowSingleModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-slate-600" />
              Bill Single Student
            </button>
            <button
              onClick={() => setShowBatchModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-md shadow-brand-600/20 transition-all cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              Batch Invoicing (Cohort)
            </button>
          </div>
        )}
      </div>

      {/* Search & Status Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by invoice number, student index, or student name..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:bg-white text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Payment Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="fully_paid">Fully Paid</option>
            <option value="overpaid">Overpaid</option>
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Retrieving student fee invoices..." />
        ) : invoices.length === 0 ? (
          <EmptyState
            title="No invoices found"
            description="No student fee assessment bills match your criteria."
            icon={FileText}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Level & Period</th>
                  <th className="py-3 px-4 text-right">Total Bill</th>
                  <th className="py-3 px-4 text-right">Adjustments</th>
                  <th className="py-3 px-4 text-right">Verified Paid</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv._id || inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{inv.studentName}</span>
                      <span className="text-[11px] text-slate-500 font-mono">{inv.studentIndex}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">Level {inv.level}</span>
                      <span className="text-[11px] text-slate-400 block">{inv.semesterName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {formatGHS(inv.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-600">
                      {inv.totalAdjustments > 0 ? `-${formatGHS(inv.totalAdjustments)}` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600">
                      {formatGHS(inv.amountPaid || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 text-sm">
                      {formatGHS(inv.outstandingBalance)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => { setSelectedInvoice(inv); setShowViewModal(true); }}
                          className="p-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg"
                          title="View Invoice"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => downloadInvoicePDF(inv)}
                          className="p-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg"
                          title="Download PDF Invoice"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {hasRole('super_admin', 'head_of_accounts') && (
                          <button
                            onClick={() => { setSelectedInvoice(inv); setShowAdjustModal(true); }}
                            className="p-1.5 bg-slate-100 hover:bg-amber-50 hover:text-amber-700 text-slate-700 rounded-lg"
                            title="Add Scholarship or Waiver"
                          >
                            <Tag className="w-3.5 h-3.5" />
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

      {/* Batch Invoicing Modal */}
      <Modal isOpen={showBatchModal} onClose={() => setShowBatchModal(false)} title="Batch Fee Invoicing (Cohort)">
        <form onSubmit={handleBatchGenerate} className="space-y-4 text-xs">
          <p className="text-slate-500">
            Generate standardized semester fee bills for all enrolled active students in a programme and academic level. Existing bills will not be duplicated.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Academic Year *</label>
              <select
                value={batchData.academicYearId}
                onChange={(e) => setBatchData({ ...batchData, academicYearId: e.target.value })}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                {academicYears.map(y => (
                  <option key={y._id || y.id} value={y._id || y.id}>{y.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Semester *</label>
              <select
                value={batchData.semesterId}
                onChange={(e) => setBatchData({ ...batchData, semesterId: e.target.value })}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                {semesters.map(s => (
                  <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Programme *</label>
              <select
                value={batchData.programmeId}
                onChange={(e) => setBatchData({ ...batchData, programmeId: e.target.value })}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                {programmes.map(p => (
                  <option key={p._id || p.id} value={p._id || p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Academic Level *</label>
              <select
                value={batchData.level}
                onChange={(e) => setBatchData({ ...batchData, level: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value={100}>Level 100</option>
                <option value={200}>Level 200</option>
                <option value={300}>Level 300</option>
                <option value={400}>Level 400</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowBatchModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-md shadow-brand-600/20"
            >
              Generate Invoices
            </button>
          </div>
        </form>
      </Modal>

      {/* Bill Single Student Modal */}
      <Modal isOpen={showSingleModal} onClose={() => setShowSingleModal(false)} title="Issue Single Student Fee Assessment">
        <form onSubmit={handleSingleGenerate} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Student Index Number *</label>
            <input
              type="text"
              value={singleData.studentId}
              onChange={(e) => setSingleData({ ...singleData, studentId: e.target.value })}
              placeholder="e.g. KNTC/2025/001"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Applicable Fee Structure *</label>
            <select
              value={singleData.feeStructureId}
              onChange={(e) => setSingleData({ ...singleData, feeStructureId: e.target.value })}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              {feeStructures.map(f => (
                <option key={f._id || f.id} value={f._id || f.id}>
                  {f.name} — {formatGHS(f.totalAmount)}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowSingleModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-md shadow-brand-600/20"
            >
              Generate Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Apply Adjustment Modal */}
      <Modal isOpen={showAdjustModal} onClose={() => setShowAdjustModal(false)} title="Apply Scholarship / Fee Adjustment">
        <form onSubmit={handleApplyAdjustment} className="space-y-4 text-xs">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
            <p className="font-bold">Authorized Fee Adjustment Audit Notice</p>
            Applying an approved scholarship, discount, or waiver reduces the student's net invoice payable amount and adjusts their outstanding balance. All adjustments are logged with your user signature.
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Adjustment Type *</label>
            <select
              value={adjustData.type}
              onChange={(e) => setAdjustData({ ...adjustData, type: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              <option value="scholarship">Official Institutional Scholarship</option>
              <option value="waiver">Approved Hardship / SRC Fee Waiver</option>
              <option value="discount">Sibling / Merit Discount</option>
              <option value="correction">Billing Correction</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Adjustment Amount (Ghana Cedis) *</label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={adjustData.amount}
              onChange={(e) => setAdjustData({ ...adjustData, amount: e.target.value })}
              placeholder="e.g. 1000.00"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Official Reason & Authorization Reference *</label>
            <textarea
              rows={3}
              value={adjustData.reason}
              onChange={(e) => setAdjustData({ ...adjustData, reason: e.target.value })}
              placeholder="e.g. Approved Academic Merit Award - Senate Minute #42B"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAdjustModal(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md shadow-emerald-600/20"
            >
              Apply Adjustment
            </button>
          </div>
        </form>
      </Modal>

      {/* View Invoice Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Invoice Details & Breakdown">
        {selectedInvoice && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <p className="font-mono font-bold text-base text-slate-900">{selectedInvoice.invoiceNumber}</p>
                <p className="text-slate-500">{selectedInvoice.studentName} ({selectedInvoice.studentIndex})</p>
              </div>
              <StatusBadge status={selectedInvoice.status} />
            </div>

            <div className="border rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase">
                  <tr>
                    <th className="p-3">Fee Item</th>
                    <th className="p-3 text-right">Amount (GHS)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selectedInvoice.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-3 text-slate-800 font-medium">{it.categoryName}</td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900">{formatGHS(it.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl space-y-1.5 font-medium">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Assessed:</span>
                <span className="font-mono">{formatGHS(selectedInvoice.subtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Adjustments / Scholarships:</span>
                <span className="font-mono">-{formatGHS(selectedInvoice.totalAdjustments)}</span>
              </div>
              <div className="flex justify-between text-slate-900 font-bold pt-1 border-t">
                <span>Net Payable:</span>
                <span className="font-mono">{formatGHS(selectedInvoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Verified Paid:</span>
                <span className="font-mono">{formatGHS(selectedInvoice.amountPaid || 0)}</span>
              </div>
              <div className="flex justify-between text-rose-600 font-bold text-sm pt-1 border-t">
                <span>Outstanding Balance:</span>
                <span className="font-mono">{formatGHS(selectedInvoice.outstandingBalance)}</span>
              </div>
            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                onClick={() => downloadInvoicePDF(selectedInvoice)}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

