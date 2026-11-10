import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { ReceiptCard } from '../components/ui/ReceiptCard';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ShieldCheck, AlertCircle, Search, GraduationCap } from 'lucide-react';

export function ReceiptVerificationPublic() {
  const { code } = useParams();
  const [searchCode, setSearchCode] = useState(code || '');
  const [verificationResult, setVerificationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const performVerification = async (targetCode) => {
    if (!targetCode) return;
    try {
      setLoading(true);
      setError('');
      setVerificationResult(null);
      const res = await api.verifyReceiptCode(targetCode.trim());
      if (res.success && res.receipt) {
        setVerificationResult(res.receipt);
      }
    } catch (err) {
      setError(err.message || 'Receipt could not be verified. It may be invalid or not yet approved.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (code) {
      performVerification(code);
    }
  }, [code]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performVerification(searchCode);
  };

  return (
    <div className="min-h-screen bg-slate-900 py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center">
      <div className="max-w-2xl w-full text-center space-y-3 mb-8">
        <img
          src="/logo.jpg"
          alt="KNTC Crest"
          className="w-20 h-20 object-contain mx-auto mb-2 bg-white rounded-2xl p-1.5 shadow-lg border border-slate-200"
        />
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Official Receipt Verification Portal
        </h1>
        <p className="text-xs sm:text-sm text-emerald-400 font-semibold">
          Kwapong Nursing Training College — Public Security Registry
        </p>
        <p className="text-[11px] text-slate-400 italic">Disciplina Opus Et Eventus • Est. 2015</p>
      </div>

      <div className="max-w-xl w-full bg-white rounded-3xl p-6 shadow-2xl mb-8 border border-slate-100">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Enter Receipt Number or Verification Hash (e.g. RCP-2025-00101)..."
            required
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-slate-900"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
          >
            Verify
          </button>
        </form>

        {error && (
          <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {loading && <LoadingSpinner text="Checking cryptographic verification ledger..." />}

      {verificationResult && (
        <div className="w-full max-w-2xl">
          <ReceiptCard receipt={verificationResult} institution={verificationResult.institution} />
        </div>
      )}

      <div className="mt-12 text-center text-xs text-slate-500">
        <Link to="/login" className="text-brand-400 font-bold hover:underline">
          Return to Institutional Login Portal →
        </Link>
      </div>
    </div>
  );
}

