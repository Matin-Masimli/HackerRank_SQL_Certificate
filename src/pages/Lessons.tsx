import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, Clock, Search } from 'lucide-react'
import { MODULES } from '../content/modules'
import { lessonsOfModule, exercisesOfLesson } from '../content/curriculum'
import { PageHeader } from '../components/ui/Card'
import { ScopeBadge } from '../components/ui/Badge'
import { useProgress } from '../progress/store'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cn } from '../lib/cn'

type Filter = 'all' | 'certification' | 'skills-directory' | 'supporting'

export default function Lessons() {
  useDocumentTitle('SQL Lessons')
  const p = useProgress()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const modules = useMemo(() => {
    const q = query.toLowerCase().trim()
    return MODULES.filter((m) => filter === 'all' || m.scope === filter).map((m) => ({
      module: m,
      lessons: lessonsOfModule(m.id).filter(
        (l) => !q || [l.title, l.summary, ...l.topics, ...l.concepts.map((c) => c.title)].join(' ').toLowerCase().includes(q),
      ),
    }))
  }, [query, filter])

  const total = modules.reduce((n, m) => n + m.lessons.length, 0)

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Curriculum"
        title="SQL Lessons"
        description="Every lesson explains a concept in plain English, shows real queries with their real output, lists common mistakes and ends with practice exercises."
      />

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search lessons</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons and topics (e.g. NOT EXISTS, fan-out, savepoint)"
            className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-[14px] placeholder:text-subtle focus:border-accent-line focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by scope">
          {(
            [
              ['all', 'All'],
              ['certification', 'Certification topics'],
              ['skills-directory', 'Skills Directory'],
              ['supporting', 'Supporting'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
              className={cn(
                'h-9 rounded-lg border px-3 text-[13px] font-medium transition-colors',
                filter === id ? 'border-accent-line bg-accent-soft text-fg' : 'border-line bg-surface text-muted hover:text-fg',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {total === 0 && <p className="py-10 text-center text-muted">No lesson matches “{query}”.</p>}

      <div className="space-y-10">
        {modules
          .filter((m) => m.lessons.length > 0)
          .map(({ module, lessons }) => (
            <section key={module.id} aria-labelledby={`mod-${module.id}`}>
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <h2 id={`mod-${module.id}`} className="text-[17px] font-semibold">
                  <span className="mr-2 font-mono text-subtle">{module.number}</span>
                  {module.title}
                </h2>
                <ScopeBadge scope={module.scope} />
              </div>
              <p className="mb-4 max-w-3xl text-[14px] text-muted">{module.scopeNote}</p>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {lessons.map((l) => {
                  const done = !!p.lessons[l.id]?.completedAt
                  const ex = exercisesOfLesson(l.id)
                  const solved = ex.filter((e) => p.exercises[e.id]?.solved).length
                  return (
                    <li key={l.id}>
                      <Link
                        to={`/lessons/${l.id}`}
                        className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-hover/40"
                      >
                        <div className="flex items-start gap-3">
                          {done ? (
                            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" aria-label="Completed" />
                          ) : (
                            <Circle size={18} className="mt-0.5 shrink-0 text-subtle" aria-label="Not completed" />
                          )}
                          <div className="min-w-0">
                            <div className="text-[14.5px] font-semibold text-fg group-hover:text-accent">
                              <span className="mr-1.5 font-mono text-[13px] text-subtle">{l.number}</span>
                              {l.title}
                            </div>
                            <p className="mt-1 line-clamp-2 text-[13px] text-muted">{l.summary}</p>
                          </div>
                        </div>
                        <div className="mt-auto flex items-center gap-3 pl-[30px] pt-3 text-[12px] text-subtle">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} aria-hidden /> {l.minutes} min
                          </span>
                          <span>{l.examples.length} examples</span>
                          <span>
                            {solved}/{ex.length} exercises
                          </span>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
      </div>
    </div>
  )
}
