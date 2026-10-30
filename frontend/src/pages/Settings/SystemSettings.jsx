import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Settings, Save, ShieldCheck, Database, Building2 } from 'lucide-react';

export function SystemSettings() {
  const [settings, setSettings] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getSettings();
      if (res.success) {
        setSettings(res.settings);
        setSystemInfo(res.systemInfo);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage('');
      const res = await api.updateSettings(settings);
      if (res.success) {
        setMessage('Settings updated successfully.');
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      alert(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading system configuration..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Part Sixteen Module</span>
        <h2 className="text-2xl font-black text-slate-900 mt-1">System & Institutional Configuration</h2>
        <p className="text-xs text-slate-500 mt-0.5">Customize institutional identification, default Ghanaian Cedi currency, and payment channels.</p>
      </div>

      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold">
          {message}
        </div>
      )}

      {/* System Engine Health Card */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl flex items-center justify-between text-xs">
        <div className="space-y-1">
          <p className="text-slate-400 font-bold uppercase tracking-wider">Database Engine & Connection</p>
          <p className="text-base font-bold text-amber-300 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            {systemInfo?.databaseType || 'Embedded JSON Datastore'}
          </p>
        </div>
        <div className="text-right space-y-1">
          <p className="text-slate-400 font-bold uppercase tracking-wider">Display Timezone</p>
          <p className="text-sm font-mono text-white font-bold">{systemInfo?.displayTimezone || 'Africa/Accra'}</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-2xs space-y-6 text-xs">
        <h3 className="text-sm font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-brand-600" />
          Institutional Profile & Details
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Institution Full Name *</label>
            <input
              type="text"
              value={settings.institutionName || ''}
              onChange={(e) => setSettings({ ...settings, institutionName: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Short Code / Acronym</label>
            <input
              type="text"
              value={settings.institutionShortName || ''}
              onChange={(e) => setSettings({ ...settings, institutionShortName: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Official Accounts Email</label>
            <input
              type="email"
              value={settings.institutionEmail || ''}
              onChange={(e) => setSettings({ ...settings, institutionEmail: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Official Finance Phone</label>
            <input
              type="text"
              value={settings.institutionPhone || ''}
              onChange={(e) => setSettings({ ...settings, institutionPhone: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Campus Physical Address</label>
          <input
            type="text"
            value={settings.institutionAddress || ''}
            onChange={(e) => setSettings({ ...settings, institutionAddress: e.target.value })}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
          />
        </div>

        <h3 className="text-sm font-bold text-slate-900 border-b pt-4 pb-3">
          Currency, Receipts & Timezone
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Currency Code</label>
            <input
              type="text"
              value={settings.currency || 'GHS'}
              disabled
              className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-slate-600"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Receipt Prefix</label>
            <input
              type="text"
              value={settings.receiptPrefix || 'RCP-'}
              onChange={(e) => setSettings({ ...settings, receiptPrefix: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Invoice Prefix</label>
            <input
              type="text"
              value={settings.invoicePrefix || 'INV-'}
              onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
            />
          </div>
        </div>

        <div className="pt-4 border-t flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save System Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

