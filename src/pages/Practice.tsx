import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { MODULES } from '../content/modules'
import { EXERCISES, LESSON_BY_ID, lessonsOfModule, exercisesOfLesson } from '../content/curriculum'
import type { Difficulty } from '../content/types'
import { PageHeader, Card, EmptyState } from '../components/ui/Card'
import { ExerciseRow } from '../components/practice/ExerciseRow'
import { useProgress } from '../progress/store'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cn } from '../lib/cn'

type Status = 'all' | 'unsolved' | 'attempted' | 'solved'

function Chip<T extends string>({ value, current, onChange, children }: { value: T; current: T; onChange: (v: T) => void; children: React.ReactNode }) {
  return (
    <button
      onClick={() => onChange(value)}
      aria-pressed={value === current}
      className={cn(
        'h-8 rounded-lg border px-2.5 text-[12.5px] font-medium transition-colors',
        value === current ? 'border-accent-line bg-accent-soft text-fg' : 'border-line bg-surface text-muted hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

export default function Practice() {
  useDocumentTitle('Practice Challenges')
  const p = useProgress()
  const [moduleId, setModuleId] = useState<string>('all')
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all')
  const [status, setStatus] = useState<Status>('all')
  const [query, setQuery] = useState('')

  const solved = EXERCISES.filter((e) => p.exercises[e.id]?.solved).length
  const counts = { easy: 0, medium: 0, hard: 0 }
  EXERCISES.forEach((e) => counts[e.difficulty]++)

  const groups = useMemo(() => {
    const q = query.toLowerCase().trim()
    return MODULES.filter((m) => moduleId === 'all' || m.id === moduleId).map((m) => ({
      module: m,
      lessons: lessonsOfModule(m.id)
        .map((l) => ({
          lesson: l,
          exercises: exercisesOfLesson(l.id).filter((e) => {
            const ep = p.exercises[e.id]
            if (difficulty !== 'all' && e.difficulty !== difficulty) return false
            if (status === 'solved' && !ep?.solved) return false
            if (status === 'unsolved' && ep?.solved) return false
            if (status === 'attempted' && !(ep?.attempts && !ep.solved)) return false
            if (q && ![e.title, e.topic, e.statement, l.title].join(' ').toLowerCase().includes(q)) return false
            return true
          }),
        }))
        .filter((g) => g.exercises.length > 0),
    }))
  }, [moduleId, difficulty, status, query, p.exercises])

  const visible = groups.reduce((n, g) => n + g.lessons.reduce((m, l) => m + l.exercises.length, 0), 0)

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Practice"
        title="Practice Challenges"
        description={`${EXERCISES.length} original exercises (${counts.easy} easy, ${counts.medium} medium, ${counts.hard} hard). Each one is checked by running your query and comparing its result with the expected result on a clean database.`}
      />

      <Card className="mb-6 space-y-3 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <label className="relative md:w-80">
            <span className="sr-only">Search exercises</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exercises"
              className="h-9 w-full rounded-lg border border-line bg-surface-2 pl-9 pr-3 text-[13.5px] placeholder:text-subtle focus:border-accent-line focus:outline-none"
            />
          </label>
          <div className="text-[13px] text-muted">
            <span className="font-semibold text-fg">{solved}</span> of {EXERCISES.length} solved · showing {visible}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Module filter">
          <span className="mr-1 w-20 text-[12px] font-medium text-subtle">Module</span>
          <Chip value="all" current={moduleId} onChange={setModuleId}>
            All
          </Chip>
          {MODULES.map((m) => (
            <Chip key={m.id} value={m.id} current={moduleId} onChange={setModuleId}>
              {m.number}. {m.title}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Difficulty filter">
          <span className="mr-1 w-20 text-[12px] font-medium text-subtle">Difficulty</span>
          {(['all', 'easy', 'medium', 'hard'] as const).map((d) => (
            <Chip key={d} value={d} current={difficulty} onChange={setDifficulty}>
              {d === 'all' ? 'All' : d[0].toUpperCase() + d.slice(1)}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
          <span className="mr-1 w-20 text-[12px] font-medium text-subtle">Status</span>
          {(
            [
              ['all', 'All'],
              ['unsolved', 'Not solved'],
              ['attempted', 'Attempted, not solved'],
              ['solved', 'Solved'],
            ] as const
          ).map(([v, label]) => (
            <Chip key={v} value={v} current={status} onChange={setStatus}>
              {label}
            </Chip>
          ))}
        </div>
      </Card>

      {visible === 0 && <EmptyState title="No exercises match these filters">Try another module, difficulty or status.</EmptyState>}

      <div className="space-y-8">
        {groups
          .filter((g) => g.lessons.length)
          .map((g) => (
            <section key={g.module.id} aria-labelledby={`pm-${g.module.id}`}>
              <h2 id={`pm-${g.module.id}`} className="mb-3 text-[16px] font-semibold">
                <span className="mr-2 font-mono text-subtle">{g.module.number}</span>
                {g.module.title}
              </h2>
              <div className="space-y-5">
                {g.lessons.map(({ lesson, exercises }) => (
                  <div key={lesson.id}>
                    <h3 className="mb-2 text-[13px] font-medium text-muted">
                      {lesson.number} {LESSON_BY_ID[lesson.id].title}
                    </h3>
                    <div className="space-y-2">
                      {exercises.map((e) => (
                        <ExerciseRow key={e.id} exercise={e} p={p.exercises[e.id]} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
      </div>
    </div>
  )
}
