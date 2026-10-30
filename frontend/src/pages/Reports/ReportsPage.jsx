import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatGHS, formatAccraDate, getChannelLabel } from '../../utils/formatters';
import { 
  BarChart3, 
  Download, 
  Calendar, 
  Filter, 
  FileSpreadsheet, 
  Users, 
  CreditCard,
  DollarSign
} from 'lucide-react';

export function ReportsPage() {
  const [reportType, setReportType] = useState('collections'); // 'collections' or 'outstanding'
  const [loading, setLoading] = useState(true);
  const [collectionData, setCollectionData] = useState({ totalCollected: 0, count: 0, records: [] });
  const [outstandingData, setOutstandingData] = useState({ totalOutstanding: 0, count: 0, students: [] });

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [channel, setChannel] = useState('');
  const [level, setLevel] = useState('');

  const loadReports = async () => {
    try {
      setLoading(true);
      if (reportType === 'collections') {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        if (channel) params.append('channel', channel);
        const res = await api.getCollectionReport(params.toString());
        if (res.success) setCollectionData(res);
      } else {
        const params = new URLSearchParams();
        if (level) params.append('level', level);
        const res = await api.getOutstandingReport(params.toString());
        if (res.success) setOutstandingData(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [reportType, startDate, endDate, channel, level]);

  // Export to CSV
  const exportToCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    if (reportType === 'collections') {
      csvContent += "Transaction ID,External Ref,Student Name,Index Number,Channel,Provider,Date,Amount (GHS)\n";
      collectionData.records.forEach(r => {
        csvContent += `"${r.transactionId}","${r.externalReference}","${r.studentName}","${r.studentIndex}","${r.paymentChannel}","${r.paymentProvider}","${formatAccraDate(r.paymentDate)}",${r.amount}\n`;
      });
    } else {
      csvContent += "Student Index,Full Name,Programme,Current Level,Assessed (GHS),Paid (GHS),Outstanding Balance (GHS)\n";
      outstandingData.students.forEach(s => {
        csvContent += `"${s.studentId}","${s.fullName}","${s.programmeName || ''}",${s.currentLevel},${s.totalAssessed || 0},${s.totalPaid || 0},${s.outstandingBalance || 0}\n`;
      });
    }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${reportType}_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Financial Intelligence</span>
          <h2 className="text-2xl font-black text-slate-900 mt-1">Financial Audits & Institutional Reports</h2>
          <p className="text-xs text-slate-500 mt-0.5">Filter, analyze collections, track fee arrears, and export data in CSV/Excel format.</p>
        </div>

        <button
          onClick={exportToCSV}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export Report (CSV)
        </button>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
        <div className="flex items-center gap-2 border-b pb-3">
          <button
            onClick={() => setReportType('collections')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${reportType === 'collections' ? 'bg-brand-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Fee Collections Report
          </button>
          <button
            onClick={() => setReportType('outstanding')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${reportType === 'outstanding' ? 'bg-brand-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Outstanding Fees & Arrears
          </button>
        </div>

        {reportType === 'collections' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-semibold mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Payment Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="">All Channels</option>
                <option value="mobile_money">Mobile Money</option>
                <option value="bank_deposit">Bank Cash Deposit</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="online_card">Online Card</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Filter by Academic Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="">All Academic Levels</option>
                <option value="100">Level 100</option>
                <option value="200">Level 200</option>
                <option value="300">Level 300</option>
                <option value="400">Level 400</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Summary Aggregate Bar */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl flex items-center justify-between text-xs">
        <div>
          <span className="text-slate-400 font-bold uppercase tracking-wider block">
            {reportType === 'collections' ? 'Total Verified Collections in Period' : 'Total Outstanding Student Arrears'}
          </span>
          <span className="text-2xl font-black font-mono text-amber-300 mt-1 block">
            {reportType === 'collections' ? formatGHS(collectionData.totalCollected) : formatGHS(outstandingData.totalOutstanding)}
          </span>
        </div>
        <div className="text-right">
          <span className="text-slate-400 font-bold uppercase tracking-wider block">Total Records</span>
          <span className="text-xl font-bold font-mono text-white mt-1 block">
            {reportType === 'collections' ? collectionData.count : outstandingData.count} Entries
          </span>
        </div>
      </div>

      {/* Report Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Generating report calculations..." />
        ) : reportType === 'collections' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Txn ID / Ref</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Channel & Provider</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount (GHS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collectionData.records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">No verified collections in this filter period.</td>
                  </tr>
                ) : (
                  collectionData.records.map((r) => (
                    <tr key={r._id || r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {r.transactionId}
                        <span className="text-[10px] text-slate-400 block">{r.externalReference}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{r.studentName}</span>
                        <span className="text-[11px] text-slate-500 font-mono">{r.studentIndex}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {r.paymentProvider} ({getChannelLabel(r.paymentChannel)})
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {formatAccraDate(r.paymentDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 text-sm">
                        {formatGHS(r.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Student Index</th>
                  <th className="py-3 px-4">Full Legal Name</th>
                  <th className="py-3 px-4">Academic Level</th>
                  <th className="py-3 px-4 text-right">Assessed Fees</th>
                  <th className="py-3 px-4 text-right">Verified Paid</th>
                  <th className="py-3 px-4 text-right">Outstanding Arrears (GHS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outstandingData.students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">All students have cleared their fee balances!</td>
                  </tr>
                ) : (
                  outstandingData.students.map((s) => (
                    <tr key={s._id || s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {s.studentId}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {s.fullName}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        Level {s.currentLevel}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-600">
                        {formatGHS(s.totalAssessed || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                        {formatGHS(s.totalPaid || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-rose-600 text-sm">
                        {formatGHS(s.outstandingBalance || 0)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

