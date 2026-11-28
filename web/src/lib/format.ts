const TIMEZONE = 'Africa/Accra'

/** The API returns UTC timestamps as "YYYY-MM-DD HH:MM:SS". */
function parseUtc(value: string): Date {
  return new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z')
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parseUtc(value))
}

/** Money arrives from the API as integer pesewas. */
export function formatCedis(pesewas: number): string {
  const sign = pesewas < 0 ? '−' : ''
  const abs = Math.abs(pesewas)
  const cedis = Math.trunc(abs / 100).toLocaleString('en-GH')
  const minor = String(abs % 100).padStart(2, '0')
  return `${sign}GH₵ ${cedis}.${minor}`
}

export function greeting(now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: 'numeric', hour12: false }).format(now))
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}
