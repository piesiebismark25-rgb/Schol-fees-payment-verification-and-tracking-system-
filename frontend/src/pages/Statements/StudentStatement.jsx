import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatGHS, formatAccraDate } from '../../utils/formatters';
import { 
  FileText, 
  Printer, 
  Download, 
  CheckCircle, 
  ArrowLeft,
  GraduationCap
} from 'lucide-react';

export function StudentStatement() {
  const { id } = useParams();
  const { user } = useAuth();
  const [statementData, setStatementData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const targetId = id === 'me' ? (user?.studentId || user?.studentDetails?._id || user?._id) : id;

  const loadStatement = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.getStudentStatement(targetId);
      if (res.success && res.statement) {
        setStatementData(res.statement);
      }
    } catch (err) {
      setError(err.message || 'Unable to retrieve student financial statement.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatement();
  }, [targetId]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (!statementData) return;
    const doc = new jsPDF();
    const st = statementData.student || {};

    // Header
    doc.setFillColor(21, 128, 61);
    doc.rect(0, 0, 210, 32, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('KWAPONG NURSING TRAINING COLLEGE', 105, 14, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('DIRECTORATE OF FINANCE & ACCOUNTS - STUDENT FINANCIAL STATEMENT (EST. 2015)', 105, 22, { align: 'center' });

    // Meta Box
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`Generated Date: ${formatAccraDate(statementData.generatedAt, true)}`, 15, 42);
    doc.text(`Currency: Ghana Cedis (GHS)`, 145, 42);

    const studentInfo = [
      ['Student Full Name:', st.fullName || '—', 'Student Index No:', st.studentId || '—'],
      ['Programme:', st.programme || '—', 'Academic Level:', `Level ${st.level || 100}`],
      ['Email Address:', st.email || '—', 'Contact Number:', st.phone || '—']
    ];

    doc.autoTable({
      startY: 47,
      body: studentInfo,
      theme: 'plain',
      styles: { fontSize: 8.5, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', textColor: [100, 116, 139], width: 35 },
        1: { textColor: [15, 23, 42], width: 65 },
        2: { fontStyle: 'bold', textColor: [100, 116, 139], width: 35 },
        3: { textColor: [15, 23, 42], width: 55 }
      }
    });

    // Ledger Table
    const tableBody = (statementData.ledger || []).map(row => [
      formatAccraDate(row.date),
      row.reference,
      row.description,
      row.debit > 0 ? formatGHS(row.debit) : '—',
      row.credit > 0 ? formatGHS(row.credit) : '—',
      formatGHS(row.balance)
    ]);

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 6,
      head: [['Date', 'Ref Number', 'Particulars / Description', 'Debit (GHS)', 'Credit (GHS)', 'Balance (GHS)']],
      body: tableBody,
      theme: 'striped',
      headStyles: { fillColor: [10, 61, 110], fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 2.5 },
      columnStyles: {
        0: { width: 22 },
        1: { width: 28, fontStyle: 'bold' },
        2: { width: 60 },
        3: { halign: 'right', width: 25 },
        4: { halign: 'right', width: 25, textColor: [16, 185, 129] },
        5: { halign: 'right', width: 30, fontStyle: 'bold' }
      }
    });

    // Summary Box
    const totalsY = doc.lastAutoTable.finalY + 6;
    doc.autoTable({
      startY: totalsY,
      body: [
        ['Total Assessed Fees (Debits):', formatGHS(statementData.totalAssessed)],
        ['Total Verified Payments (Credits):', formatGHS(statementData.totalPaid)],
        ['Net Closing Balance Due:', formatGHS(statementData.closingBalance)]
      ],
      theme: 'plain',
      styles: { fontSize: 9.5, cellPadding: 2.5 },
      columnStyles: {
        0: { halign: 'right', fontStyle: 'bold', width: 140 },
        1: { halign: 'right', fontStyle: 'bold', textColor: [10, 61, 110], width: 50 }
      }
    });

    doc.save(`Statement_${st.studentId || 'KNTC'}.pdf`);
  };

  if (loading) return <LoadingSpinner text="Compiling student statement ledger..." />;

  if (error) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm">
        <p className="font-bold">Error loading statement</p>
        <p className="mt-1">{error}</p>
        <button onClick={loadStatement} className="mt-3 px-3 py-1.5 bg-rose-600 text-white text-xs font-bold rounded-lg">
          Retry
        </button>
      </div>
    );
  }

  const st = statementData?.student || {};

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top action bar */}
      <div className="flex items-center justify-between no-print">
        <Link
          to={user?.role === 'student' ? '/student-portal' : '/students'}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Statement
          </button>
          <button
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-md shadow-brand-600/20 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Main Statement Canvas */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-8 sm:p-12 printable-area space-y-6">
        {/* Header */}
        <div className="border-b border-slate-200 pb-6 text-center space-y-1">
          <img
            src="/logo.jpg"
            alt="KNTC Crest"
            className="w-16 h-16 object-contain mx-auto mb-2 bg-white rounded-xl p-1 shadow-sm border border-slate-200"
          />
          <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase">
            Kwapong Nursing Training College
          </h2>
          <p className="text-xs font-semibold text-emerald-800">Disciplina Opus Et Eventus • Est. 2015</p>
          <p className="text-xs text-slate-500">Directorate of Finance & Accounts • Student Financial Statement</p>
          <div className="inline-block mt-2 px-3 py-1 bg-slate-100 rounded-full text-[11px] font-bold text-slate-700">
            OFFICIAL FINANCIAL LEDGER • CURRENCY: GHS (GH₵)
          </div>
        </div>

        {/* Student Profile Info Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 font-medium block">Student Name:</span>
            <span className="font-bold text-slate-900 text-sm">{st.fullName}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Index Number:</span>
            <span className="font-mono font-bold text-slate-900 text-sm">{st.studentId}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Programme:</span>
            <span className="font-semibold text-slate-800">{st.programme}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Level & Contact:</span>
            <span className="font-semibold text-slate-800">Level {st.level} • {st.phone || '—'}</span>
          </div>
        </div>

        {/* Chronological Ledger Table */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Transaction Particulars</th>
                <th className="py-3 px-4 text-right">Debit (GHS)</th>
                <th className="py-3 px-4 text-right">Credit (GHS)</th>
                <th className="py-3 px-4 text-right">Balance (GHS)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(statementData.ledger || []).map((entry, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 text-slate-600">
                    {formatAccraDate(entry.date)}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">
                    {entry.reference}
                  </td>
                  <td className="py-3 px-4 text-slate-800 font-medium max-w-xs">
                    {entry.description}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">
                    {entry.debit > 0 ? formatGHS(entry.debit) : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                    {entry.credit > 0 ? formatGHS(entry.credit) : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-black text-slate-900 text-sm">
                    {formatGHS(entry.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Ledger Balance Footer Box */}
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-xs">
            <p className="text-slate-500 font-medium">Statement Generation Timestamp: {formatAccraDate(statementData.generatedAt, true)}</p>
            <p className="text-slate-500">Official Institutional Signature: <span className="font-bold text-slate-800">Accounts Directorate (KNTC)</span></p>
          </div>

          <div className="text-right space-y-1">
            <div className="text-xs text-slate-500 font-medium">
              Total Assessed: <span className="font-mono font-bold text-slate-900">{formatGHS(statementData.totalAssessed)}</span>
              {' • '}
              Verified Paid: <span className="font-mono font-bold text-emerald-600">{formatGHS(statementData.totalPaid)}</span>
            </div>
            <div className="text-xl font-black text-slate-900 font-mono">
              Net Outstanding Balance: <span className="text-rose-600">{formatGHS(statementData.closingBalance)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

