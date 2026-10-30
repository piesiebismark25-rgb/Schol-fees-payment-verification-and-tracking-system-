// Format currency in Ghana Cedis (GHS / GH₵)
export function formatGHS(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    currencyDisplay: 'symbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num).replace('GHS', 'GH₵');
}

// Format date in Africa/Accra timezone
export function formatAccraDate(dateInput, includeTime = false) {
  if (!dateInput) return '—';
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return dateInput;
    
    const options = {
      timeZone: 'Africa/Accra',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...(includeTime && { hour: '2-digit', minute: '2-digit', hour12: true })
    };
    return new Intl.DateTimeFormat('en-GB', options).format(date);
  } catch (e) {
    return dateInput;
  }
}

// Payment Channel Labels
export function getChannelLabel(channel) {
  const map = {
    mobile_money: 'Mobile Money',
    bank_deposit: 'Bank Deposit (Branch)',
    bank_transfer: 'Bank Transfer / ACH',
    online_card: 'Online Card / Web',
    cash_office: 'Campus Cash Office'
  };
  return map[channel] || channel || 'Direct Payment';
}

// Status Badges
export function getStatusBadge(status) {
  switch (status) {
    case 'verified':
    case 'fully_paid':
    case 'active':
    case 'approved':
    case 'valid':
    case 'matched':
      return {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
        label: status === 'fully_paid' ? 'Fully Paid' : (status.charAt(0).toUpperCase() + status.slice(1))
      };
    case 'partially_paid':
    case 'pending_verification':
    case 'pending_approval':
    case 'pending':
      return {
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500',
        label: status === 'partially_paid' ? 'Partially Paid' : (status === 'pending_verification' ? 'Pending Verification' : 'Pending')
      };
    case 'unpaid':
    case 'rejected':
    case 'failed':
    case 'unmatched_bank':
    case 'amount_mismatch':
      return {
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500',
        label: status === 'unpaid' ? 'Unpaid' : (status === 'unmatched_bank' ? 'Unmatched in Bank' : (status.charAt(0).toUpperCase() + status.slice(1)))
      };
    case 'reversal_pending':
      return {
        bg: 'bg-orange-50 text-orange-700 border-orange-200',
        dot: 'bg-orange-500',
        label: 'Reversal Pending'
      };
    case 'reversed':
    case 'refunded':
      return {
        bg: 'bg-purple-50 text-purple-700 border-purple-200',
        dot: 'bg-purple-500',
        label: status.charAt(0).toUpperCase() + status.slice(1)
      };
    case 'overpaid':
      return {
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500',
        label: 'Overpaid (Credit)'
      };
    default:
      return {
        bg: 'bg-slate-100 text-slate-700 border-slate-200',
        dot: 'bg-slate-400',
        label: status || 'Unknown'
      };
  }
}

