import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Database, ExternalLink, ListChecks, SquareTerminal, Target, Timer, TrendingDown } from 'lucide-react'
import { useProgress } from '../progress/store'
import { moduleStats, overallCompletion, recommendations, type Recommendation } from '../progress/analytics'
import { LESSON_BY_ID } from '../content/curriculum'
import { CERTIFICATION_FACTS } from '../content/modules'
import { REFERENCES } from '../content/references'
import { MOCK_EXAMS } from '../content/mockExams'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ScopeBadge } from '../components/ui/Badge'
import { ProgressBar } from '../components/ui/Progress'
import { useDbStatus } from '../hooks/useDb'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cn } from '../lib/cn'

const REC_META: Record<Recommendation['kind'], { label: string; icon: typeof BookOpen }> = {
  start: { label: 'Start here', icon: BookOpen },
  continue: { label: 'Continue learning', icon: BookOpen },
  'weak-topic': { label: 'Needs review', icon: TrendingDown },
  'practice-gap': { label: 'Practice gap', icon: Target },
  'mock-exam': { label: 'Ready to test yourself', icon: Timer },
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="px-5 py-4">
      <div className="text-[12px] font-medium text-subtle">{label}</div>
      <div className="mt-1 text-[22px] font-semibold tabular-nums tracking-tight">{value}</div>
      {sub && <div className="text-[12px] text-subtle">{sub}</div>}
    </div>
  )
}

export default function Dashboard() {
  useDocumentTitle('Dashboard')
  const p = useProgress()
  const db = useDbStatus()
  const overall = overallCompletion(p)
  const recs = recommendations(p)
  const modules = moduleStats(p)
  const [primary, ...secondary] = recs
  const lastMock = p.mockExams[0]
  const lastMockSet = lastMock ? MOCK_EXAMS.find((s) => s.id === lastMock.setId) : undefined

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[13px] text-subtle">SQL (Intermediate) preparation</p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">Welcome back, {p.profileName}</h1>
        </div>
        <div className="flex items-center gap-2 text-[12.5px] text-muted">
          <span className={cn('size-2 rounded-full', db.state === 'ready' ? 'bg-success' : db.state === 'error' ? 'bg-danger' : 'bg-warning animate-soft-pulse')} aria-hidden />
          {db.state === 'ready' ? `PostgreSQL ${db.info?.pgVersion.split(' ')[0]} running in your browser` : db.state === 'error' ? 'SQL engine error' : db.message}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {primary && (
            <Card className="overflow-hidden">
              <div className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">{REC_META[primary.kind].label}</div>
                  <h2 className="text-[20px] font-semibold tracking-tight">{primary.title}</h2>
                  <p className="mt-1 text-[14px] text-muted">{primary.lesson?.summary ?? primary.reason}</p>
                  {primary.lesson && <p className="mt-1 text-[12.5px] text-subtle">{primary.reason}</p>}
                </div>
                <Link to={primary.href} className="shrink-0">
                  <Button variant="primary" size="lg" iconRight={<ArrowRight size={16} />}>
                    {primary.kind === 'start' ? 'Start lesson' : primary.kind === 'mock-exam' ? 'Open mock exam' : 'Continue'}
                  </Button>
                </Link>
              </div>
              {secondary.length > 0 && (
                <ul className="grid divide-y divide-line border-t border-line md:grid-cols-2 md:divide-x md:divide-y-0">
                  {secondary.map((r) => {
                    const Icon = REC_META[r.kind].icon
                    return (
                      <li key={r.kind + r.href}>
                        <Link to={r.href} className="group flex h-full items-start gap-3 p-4 hover:bg-hover/50">
                          <Icon size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                          <span className="min-w-0">
                            <span className="block text-[11.5px] font-semibold uppercase tracking-wider text-subtle">{REC_META[r.kind].label}</span>
                            <span className="block truncate text-[14px] font-medium text-fg group-hover:text-accent">{r.title}</span>
                            <span className="block text-[12.5px] text-muted">{r.reason}</span>
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          )}

          <Card className="grid grid-cols-2 divide-line md:grid-cols-4 md:divide-x [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-line md:[&>*:nth-child(n+3)]:border-t-0">
            <Stat label="Curriculum" value={`${Math.round(overall.completion * 100)}%`} sub="lessons + exercises" />
            <Stat label="Lessons completed" value={`${overall.lessonsDone}/${overall.lessonsTotal}`} />
            <Stat label="Exercises solved" value={`${overall.solved}/${overall.exercisesTotal}`} />
            <Stat
              label="Submission accuracy"
              value={overall.accuracy === null ? '—' : `${Math.round(overall.accuracy * 100)}%`}
              sub={`${overall.attempts} submissions`}
            />
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-[15px] font-semibold">Modules</h2>
              <Link to="/path" className="text-[13px] font-medium text-accent hover:underline">
                Learning path
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {modules.map((s) => (
                <li key={s.module.id} className="grid grid-cols-1 gap-2 px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/path#module-${s.module.id}`} className="text-[14px] font-medium text-fg hover:text-accent">
                        <span className="mr-1.5 font-mono text-subtle">{s.module.number}</span>
                        {s.module.title}
                      </Link>
                      <ScopeBadge scope={s.module.scope} />
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-subtle">
                      {s.lessonsDone}/{s.lessonsTotal} lessons · {s.exercisesSolved}/{s.exercisesTotal} exercises
                      {s.attempts > 0 && ` · ${Math.round(((s.attempts - s.incorrect) / s.attempts) * 100)}% of submissions correct`}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressBar value={s.completion} label={`${s.module.title} progress`} />
                    <span className="w-9 text-right text-[12.5px] tabular-nums text-muted">{Math.round(s.completion * 100)}%</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-[15px] font-semibold">Recently studied</h2>
            {p.recentLessons.length === 0 ? (
              <p className="mt-2 text-[13.5px] text-muted">Lessons you open will appear here.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {p.recentLessons.slice(0, 5).map((id) => {
                  const l = LESSON_BY_ID[id]
                  if (!l) return null
                  return (
                    <li key={id}>
                      <Link to={`/lessons/${id}`} className="flex items-start gap-2 text-[13.5px] text-muted hover:text-fg">
                        <BookOpen size={14} className="mt-1 shrink-0 text-subtle" aria-hidden />
                        <span>
                          {l.number} {l.title}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold">Mock exam</h2>
            {lastMock ? (
              <p className="mt-2 text-[13.5px] text-muted">
                Last attempt: <strong className="text-fg">{lastMock.results.filter((r) => r.correct).length}/2</strong> on {lastMockSet?.title ?? lastMock.setId},{' '}
                {new Date(lastMock.finishedAt).toLocaleDateString()}.
              </p>
            ) : (
              <p className="mt-2 text-[13.5px] text-muted">
                {CERTIFICATION_FACTS.questionCount} questions in {CERTIFICATION_FACTS.durationMinutes} minutes, like the certification format.
              </p>
            )}
            <Link to="/mock-exam" className="mt-3 inline-block">
              <Button size="sm" variant="secondary" icon={<Timer size={14} />}>
                {lastMock ? 'Try another set' : 'Take a mock exam'}
              </Button>
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold">Certification scope</h2>
            <p className="mt-2 text-[13.5px] text-muted">
              HackerRank lists <strong className="text-fg">complex joins, unions and sub-queries</strong> for SQL (Intermediate). Grouping, views, indexes and transactions come from the Intermediate Skills Directory.
            </p>
            <a href={REFERENCES.hrCertification.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-accent hover:underline">
              Official certification page <ExternalLink size={12} aria-hidden />
            </a>
          </Card>

          <Card className="p-2">
            {[
              { to: '/playground', icon: SquareTerminal, label: 'SQL Playground', sub: 'Free practice on your own database' },
              { to: '/practice', icon: ListChecks, label: 'Practice Challenges', sub: 'All exercises with filters' },
              { to: '/explorer', icon: Database, label: 'Database Explorer', sub: 'Tables, keys and ER diagram' },
            ].map((x) => (
              <Link key={x.to} to={x.to} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-hover">
                <x.icon size={17} className="text-accent" aria-hidden />
                <span>
                  <span className="block text-[13.5px] font-medium">{x.label}</span>
                  <span className="block text-[12px] text-subtle">{x.sub}</span>
                </span>
              </Link>
            ))}
          </Card>
        </div>
      </div>
    </div>
  )
}
