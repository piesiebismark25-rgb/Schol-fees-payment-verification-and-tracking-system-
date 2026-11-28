import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

/** Read-only value with a copy button (one-time links). */
export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked (non-HTTPS or permissions): the text is selectable as a fallback.
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink">{label}</span>
      <div className="flex overflow-hidden rounded-md border border-line-strong bg-surface-2">
        <input
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={label}
          className="h-10 min-w-0 flex-1 bg-transparent px-3 font-mono text-sm text-ink-2 outline-none"
        />
        <button
          type="button"
          onClick={copy}
          className="flex shrink-0 items-center gap-1.5 border-l border-line-strong bg-surface px-3 text-sm font-medium text-ink hover:bg-surface-2/60"
        >
          {copied ? <Check className="size-4 text-success" strokeWidth={1.75} /> : <Copy className="size-4" strokeWidth={1.5} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}
