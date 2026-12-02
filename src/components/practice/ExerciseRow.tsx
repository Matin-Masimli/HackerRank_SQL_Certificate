import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, CircleDot, ChevronRight } from 'lucide-react'
import type { Exercise } from '../../content/types'
import { DifficultyBadge } from '../ui/Badge'
import type { ExerciseProgress } from '../../progress/store'

export function ExerciseStatusIcon({ p }: { p?: ExerciseProgress }) {
  if (p?.solved) return <CheckCircle2 size={17} className="shrink-0 text-success" aria-label="Solved" />
  if (p?.attempts) return <CircleDot size={17} className="shrink-0 text-warning" aria-label="Attempted" />
  return <Circle size={17} className="shrink-0 text-subtle" aria-label="Not started" />
}

export function ExerciseRow({ exercise, p, showLesson }: { exercise: Exercise; p?: ExerciseProgress; showLesson?: string }) {
  return (
    <Link
      to={`/practice/${exercise.id}`}
      className="group flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 transition-colors hover:border-line-strong hover:bg-hover/60"
    >
      <ExerciseStatusIcon p={p} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-medium text-fg">{exercise.title}</div>
        <div className="truncate text-[12.5px] text-subtle">
          {showLesson ? `${showLesson} · ` : ''}
          {exercise.topic}
          {p?.attempts ? ` · ${p.attempts} attempt${p.attempts === 1 ? '' : 's'}` : ''}
        </div>
      </div>
      <DifficultyBadge level={exercise.difficulty} />
      <ChevronRight size={16} className="shrink-0 text-subtle group-hover:text-fg" aria-hidden />
    </Link>
  )
}
