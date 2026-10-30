import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatAccraDate } from '../../utils/formatters';
import { ShieldAlert, Search, Filter, Lock } from 'lucide-react';

export function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (actionFilter) params.append('action', actionFilter);
      const res = await api.getAuditLogs(params.toString());
      if (res.success) setLogs(res.logs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [search, actionFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Security & Integrity</span>
        <h2 className="text-2xl font-black text-slate-900 mt-1">Audit Trail & Activity Logs</h2>
        <p className="text-xs text-slate-500 mt-0.5">Immutable record of logins, fee assessments, payment verifications, and reversals.</p>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail by user, action, details..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
        >
          <option value="">All Security Actions</option>
          <option value="LOGIN">User Login</option>
          <option value="VERIFY_PAYMENT">Payment Verification</option>
          <option value="REJECT_PAYMENT">Payment Rejection</option>
          <option value="CREATE_INVOICE">Fee Invoicing</option>
          <option value="ADD_FEE_ADJUSTMENT">Fee Adjustment / Waiver</option>
          <option value="IMPORT_BANK_STATEMENT">Bank Statement Import</option>
          <option value="RESOLVE_DISCREPANCY">Discrepancy Resolution</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Retrieving security logs..." />
        ) : logs.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">No audit log records match the search criteria.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Timestamp (Accra)</th>
                  <th className="py-3 px-4">User / Actor</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {logs.map((log) => (
                  <tr key={log._id || log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatAccraDate(log.timestamp, true)}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 font-sans">
                      {log.userName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-semibold">{log.role}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-brand-700">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {log.resource}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-sans max-w-md truncate">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

