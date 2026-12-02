import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import type { Difficulty, Scope } from '../../content/types'
import { SCOPE_LABELS } from '../../content/modules'

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'
const tones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted border-line',
  accent: 'bg-accent-soft text-accent border-accent-line',
  success: 'bg-success-soft text-success border-success/30',
  warning: 'bg-warning-soft text-warning border-warning/30',
  danger: 'bg-danger-soft text-danger border-danger/30',
  info: 'bg-info-soft text-info border-info/30',
}

export function Badge({ tone = 'neutral', children, className, title }: { tone?: Tone; children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-px text-[11.5px] font-medium leading-5', tones[tone], className)}
    >
      {children}
    </span>
  )
}

export function DifficultyBadge({ level }: { level: Difficulty }) {
  const tone: Tone = level === 'easy' ? 'success' : level === 'medium' ? 'warning' : 'danger'
  return (
    <Badge tone={tone}>
      <span className="flex gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn('h-2 w-1 rounded-sm', i <= (level === 'easy' ? 0 : level === 'medium' ? 1 : 2) ? 'bg-current' : 'bg-current opacity-25')}
          />
        ))}
      </span>
      {level[0].toUpperCase() + level.slice(1)}
    </Badge>
  )
}

export function ScopeBadge({ scope }: { scope: Scope }) {
  const tone: Tone = scope === 'certification' ? 'accent' : scope === 'skills-directory' ? 'info' : 'neutral'
  return (
    <Badge tone={tone} title={SCOPE_LABELS[scope].description}>
      {SCOPE_LABELS[scope].label}
    </Badge>
  )
}
