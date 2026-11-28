/**
 * The oil lamp from the college crest — the nursing profession's symbol — as a line drawing.
 * Outline in the shield green; the flame in the crest's bright rim green.
 */
export function NursingLamp({ className, mono = false }: { className?: string; /** single colour (currentColor), e.g. for watermarks */ mono?: boolean }) {
  return (
    <svg viewBox="0 0 64 44" fill="none" className={className} aria-hidden>
      {/* flame */}
      <path d="M6.5 15.5c-2.6-2.4-2.4-5.6.4-9.5 1 3.1 3.4 4.9 2.6 8.2-.3 1.1-1.2 1.6-3 1.3Z" fill={mono ? 'currentColor' : 'var(--color-brand-bright)'} />
      <g stroke={mono ? 'currentColor' : 'var(--color-accent)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {/* spout */}
        <path d="M17 27.5c-4.2-.6-7.8-4.2-10.2-9.8" />
        {/* body */}
        <path d="M15 27c0-6 8-9.5 17.5-9.5S50 21 50 27c0 4-7.5 6.5-17.5 6.5S15 31 15 27Z" />
        {/* lid and knob */}
        <path d="M26 18.5c1.2-2.6 3.7-3.8 6.5-3.8s5.3 1.2 6.5 3.8" />
        <path d="M32.5 14.7v-2.2" />
        <circle cx="32.5" cy="11" r="1.6" />
        {/* handle */}
        <path d="M49.6 23.2c5.4-1.6 9 .4 9 3.4s-3.6 4.8-9.4 3.6" />
        {/* foot */}
        <path d="M26 33.2l-2.2 4.6h17.4l-2.2-4.6" />
      </g>
    </svg>
  )
}
