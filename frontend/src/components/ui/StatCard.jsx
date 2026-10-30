import React from 'react';

export function StatCard({ title, value, subtitle, icon: Icon, color = 'blue', trend }) {
  const colorMap = {
    blue: {
      iconBg: 'bg-blue-50 text-brand-600',
      border: 'border-slate-200/80 hover:border-brand-300'
    },
    emerald: {
      iconBg: 'bg-emerald-50 text-emerald-600',
      border: 'border-slate-200/80 hover:border-emerald-300'
    },
    amber: {
      iconBg: 'bg-amber-50 text-amber-600',
      border: 'border-slate-200/80 hover:border-amber-300'
    },
    rose: {
      iconBg: 'bg-rose-50 text-rose-600',
      border: 'border-slate-200/80 hover:border-rose-300'
    },
    purple: {
      iconBg: 'bg-purple-50 text-purple-600',
      border: 'border-slate-200/80 hover:border-purple-300'
    }
  };

  const currentTheme = colorMap[color] || colorMap.blue;

  return (
    <div className={`bg-white rounded-xl border p-5 shadow-xs transition-all duration-200 hover:shadow-md ${currentTheme.border}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</span>
        {Icon && (
          <div className={`p-2.5 rounded-lg ${currentTheme.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      <div className="mt-3">
        <h3 className="text-2xl font-bold tracking-tight text-slate-900">{value}</h3>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
            {trend && <span className="font-medium text-emerald-600">{trend}</span>}
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

