import React from 'react';

export function LoadingSpinner({ text = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-9 h-9 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin"></div>
      <p className="mt-3 text-sm font-medium text-slate-500">{text}</p>
    </div>
  );
}

