import React from 'react';
import { getStatusBadge } from '../../utils/formatters';

export function StatusBadge({ status, textOverride, size = 'sm' }) {
  const badge = getStatusBadge(status);
  const sizeClasses = size === 'xs' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${badge.bg} ${sizeClasses}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
      <span>{textOverride || badge.label}</span>
    </span>
  );
}

