import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({ title = 'No records found', description = 'There are no items matching your criteria.', action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-xl border border-dashed border-slate-300 my-4">
      <div className="p-3 bg-slate-50 text-slate-400 rounded-full mb-3">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      <p className="text-sm text-slate-500 max-w-sm mt-1 mb-4">{description}</p>
      {action}
    </div>
  );
}

export function LoadingSpinner({ text = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-9 h-9 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin"></div>
      <p className="mt-3 text-sm font-medium text-slate-500">{text}</p>
    </div>
  );
}

