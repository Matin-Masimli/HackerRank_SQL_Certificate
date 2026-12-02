import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Download } from 'lucide-react'
import { useProgress, progress } from '../progress/store'
import { lessonStats, moduleStats, overallCompletion } from '../progress/analytics'
import { lessonsOfModule, exercisesOfLesson } from '../content/curriculum'
import { MOCK_EXAMS } from '../content/mockExams'
import { PageHeader, Card, EmptyState } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge, ScopeBadge } from '../components/ui/Badge'
import { ProgressBar, ProgressRing } from '../components/ui/Progress'
import { ExerciseStatusIcon } from '../components/practice/ExerciseRow'
import { downloadText } from '../lib/downloads'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cn } from '../lib/cn'

export default function ProgressPage() {
  useDocumentTitle('My Progress')
  const p = useProgress()
  const overall = overallCompletion(p)
  const modules = moduleStats(p)
  const [open, setOpen] = useState<string | null>(modules.find((m) => m.completion < 1)?.module.id ?? null)

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Learning analytics"
        title="My Progress"
        description="Saved in this browser. Completion counts lessons you marked as complete and exercises you solved."
        actions={
          <Button variant="secondary" size="sm" icon={<Download size={14} />} onClick={() => downloadText('querylab-progress.json', progress.exportJson(), 'application/json')}>
            Export progress
          </Button>
        }
      />

      <Card className="mb-6 flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <ProgressRing value={overall.completion} size={92} stroke={7} label={`Curriculum ${Math.round(overall.completion * 100)}% complete`} />
        <dl className="grid flex-1 grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ['Lessons completed', `${overall.lessonsDone} / ${overall.lessonsTotal}`],
            ['Exercises solved', `${overall.solved} / ${overall.exercisesTotal}`],
            ['Submissions', `${overall.attempts} (${overall.incorrect} incorrect)`],
            ['Accuracy', overall.accuracy === null ? '—' : `${Math.round(overall.accuracy * 100)}%`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12px] text-subtle">{k}</dt>
              <dd className="mt-0.5 text-[17px] font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <h2 className="mb-3 text-[16px] font-semibold">By module and lesson</h2>
      <div className="space-y-3">
        {modules.map((s) => {
          const isOpen = open === s.module.id
          return (
            <Card key={s.module.id} className="overflow-hidden">
              <button
                className="flex w-full flex-col gap-2 px-5 py-4 text-left hover:bg-hover/40 sm:flex-row sm:items-center"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : s.module.id)}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <ChevronRight size={16} className={cn('shrink-0 text-subtle transition-transform', isOpen && 'rotate-90')} aria-hidden />
                  <span className="truncate text-[14.5px] font-semibold">
                    {s.module.number}. {s.module.title}
                  </span>
                  <ScopeBadge scope={s.module.scope} />
                </div>
                <div className="flex items-center gap-3 pl-6 sm:w-72 sm:pl-0">
                  <ProgressBar value={s.completion} label={`${s.module.title} progress`} />
                  <span className="w-24 shrink-0 text-right text-[12px] text-subtle">
                    {s.exercisesSolved}/{s.exercisesTotal} solved
                  </span>
                </div>
              </button>
              {isOpen && (
                <ul className="divide-y divide-line border-t border-line">
                  {lessonsOfModule(s.module.id).map((l) => {
                    const ls = lessonStats(p, l)
                    return (
                      <li key={l.id} className="px-5 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link to={`/lessons/${l.id}`} className="text-[14px] font-medium hover:text-accent">
                            {l.number} {l.title}
                          </Link>
                          {ls.done ? <Badge tone="success">completed</Badge> : p.lessons[l.id] ? <Badge>visited</Badge> : <Badge>not started</Badge>}
                          {ls.attempts > 0 && (
                            <span className="text-[12px] text-subtle">
                              {ls.attempts} submissions · {ls.incorrect} incorrect
                            </span>
                          )}
                        </div>
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {exercisesOfLesson(l.id).map((e) => (
                            <li key={e.id}>
                              <Link
                                to={`/practice/${e.id}`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-2 px-2 py-1 text-[12.5px] text-muted hover:border-line-strong hover:text-fg"
                                title={`${e.difficulty} · ${e.topic}`}
                              >
                                <ExerciseStatusIcon p={p.exercises[e.id]} />
                                <span className="max-w-[16rem] truncate">{e.title}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          )
        })}
      </div>

      <h2 className="mb-3 mt-8 text-[16px] font-semibold">Mock exam history</h2>
      <Card>
        {p.mockExams.length === 0 ? (
          <EmptyState title="No mock exams yet" action={<Link to="/mock-exam"><Button size="sm" variant="primary">Take a mock exam</Button></Link>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-surface-2 text-[12px] text-subtle">
                <tr>
                  <th scope="col" className="px-5 py-2 font-medium">Date</th>
                  <th scope="col" className="px-3 py-2 font-medium">Set</th>
                  <th scope="col" className="px-3 py-2 font-medium">Score</th>
                  <th scope="col" className="px-3 py-2 font-medium">Time used</th>
                  <th scope="col" className="px-3 py-2 font-medium">Submissions</th>
                </tr>
              </thead>
              <tbody>
                {p.mockExams.map((a) => {
                  const score = a.results.filter((r) => r.correct).length
                  return (
                    <tr key={a.id} className="border-t border-line">
                      <td className="whitespace-nowrap px-5 py-2.5 text-muted">{new Date(a.finishedAt).toLocaleString()}</td>
                      <td className="px-3 py-2.5">{MOCK_EXAMS.find((s) => s.id === a.setId)?.title ?? a.setId}</td>
                      <td className="px-3 py-2.5">
                        <Badge tone={score === 2 ? 'success' : score === 1 ? 'warning' : 'danger'}>{score}/2</Badge>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-muted">
                        {Math.floor(a.secondsUsed / 60)}:{String(a.secondsUsed % 60).padStart(2, '0')}
                        {a.autoSubmitted && ' (timed out)'}
                      </td>
                      <td className="px-3 py-2.5 text-muted">{a.results.map((r) => r.attempts).join(' + ')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
