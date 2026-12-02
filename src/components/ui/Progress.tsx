import { cn } from '../../lib/cn'

export function ProgressBar({ value, className, label, tone = 'accent' }: { value: number; className?: string; label?: string; tone?: 'accent' | 'success' }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-surface-2 ring-1 ring-line ring-inset', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-500', tone === 'accent' ? 'bg-accent' : 'bg-success')} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function ProgressRing({ value, size = 36, stroke = 3.5, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const pct = Math.max(0, Math.min(1, value))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${Math.round(pct * 100)}% complete`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ql-border-strong)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--ql-accent)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dasharray 500ms ease' }}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={size * 0.27} fontWeight={600} fill="var(--ql-fg)">
        {Math.round(pct * 100)}
      </text>
    </svg>
  )
}
