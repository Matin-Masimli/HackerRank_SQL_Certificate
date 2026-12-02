import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, CircleDot, ExternalLink, Timer } from 'lucide-react'
import { SCOPE_LABELS, CERTIFICATION_FACTS } from '../content/modules'
import { lessonsOfModule } from '../content/curriculum'
import { REFERENCES } from '../content/references'
import { PageHeader, Card } from '../components/ui/Card'
import { ScopeBadge } from '../components/ui/Badge'
import { ProgressBar } from '../components/ui/Progress'
import { Button } from '../components/ui/Button'
import { useProgress } from '../progress/store'
import { lessonStats, moduleStats } from '../progress/analytics'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cn } from '../lib/cn'

export default function LearningPath() {
  useDocumentTitle('Learning Path')
  const p = useProgress()
  const stats = moduleStats(p)

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Learning Path"
        title="From joins to transactions, in order"
        description="Modules 1–3 cover the topics HackerRank states for the SQL (Intermediate) certification. Modules 4–6 strengthen the skills those questions depend on and the rest of the Intermediate Skills Directory."
      />

      <Card className="mb-8 p-5">
        <h2 className="text-[15px] font-semibold">What the certification covers</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 text-[14px] md:grid-cols-2">
          <div>
            <div className="mb-1 font-medium text-fg">Stated test topics</div>
            <ul className="list-disc space-y-0.5 pl-5 text-muted">
              {CERTIFICATION_FACTS.statedTopics.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <a href={REFERENCES.hrCertOverview.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-accent hover:underline">
              HackerRank certification overview <ExternalLink size={12} aria-hidden />
            </a>
          </div>
          <div>
            <div className="mb-1 font-medium text-fg">Intermediate Skills Directory</div>
            <ul className="list-disc space-y-0.5 pl-5 text-muted">
              {CERTIFICATION_FACTS.skillsDirectory.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <a href={REFERENCES.hrSkillsDirectory.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-accent hover:underline">
              Skills Directory <ExternalLink size={12} aria-hidden />
            </a>
          </div>
        </div>
        <p className="mt-4 border-t border-line pt-3 text-[13px] text-subtle">
          The certification page states a {CERTIFICATION_FACTS.durationMinutes}-minute assessment with {CERTIFICATION_FACTS.questionCount} questions (checked on{' '}
          {CERTIFICATION_FACTS.checkedOn}). Skills Directory topics that are not stated test topics are marked as such and are not guaranteed to appear in the test.
        </p>
      </Card>

      <ol className="relative space-y-6 border-l border-line pl-6 sm:pl-8">
        {stats.map((s) => {
          const lessons = lessonsOfModule(s.module.id)
          const complete = s.completion >= 0.999
          const started = s.completion > 0
          return (
            <li key={s.module.id} id={`module-${s.module.id}`} className="scroll-mt-20">
              <span
                className={cn(
                  'absolute -left-[9px] mt-1.5 flex size-[18px] items-center justify-center rounded-full border-2 bg-canvas',
                  complete ? 'border-success' : started ? 'border-accent' : 'border-line-strong',
                )}
                aria-hidden
              >
                {complete && <span className="size-2 rounded-full bg-success" />}
              </span>
              <Card className="overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-line p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12.5px] font-semibold text-accent">Module {s.module.number}</span>
                      <ScopeBadge scope={s.module.scope} />
                    </div>
                    <h2 className="text-[18px] font-semibold">{s.module.title}</h2>
                    <p className="mt-1 max-w-2xl text-[14px] text-muted">{s.module.description}</p>
                    <p className="mt-2 text-[12.5px] text-subtle" title={SCOPE_LABELS[s.module.scope].description}>
                      {s.module.scopeNote}
                    </p>
                  </div>
                  <div className="w-full shrink-0 sm:w-44">
                    <div className="mb-1 flex justify-between text-[12px] text-subtle">
                      <span>Progress</span>
                      <span className="tabular-nums">{Math.round(s.completion * 100)}%</span>
                    </div>
                    <ProgressBar value={s.completion} label={`${s.module.title} progress`} />
                    <div className="mt-1.5 text-[12px] text-subtle">
                      {s.lessonsDone}/{s.lessonsTotal} lessons · {s.exercisesSolved}/{s.exercisesTotal} exercises
                    </div>
                  </div>
                </div>
                <ul className="divide-y divide-line">
                  {lessons.map((l) => {
                    const ls = lessonStats(p, l)
                    return (
                      <li key={l.id}>
                        <Link to={`/lessons/${l.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-hover/50">
                          {ls.done ? (
                            <CheckCircle2 size={17} className="shrink-0 text-success" aria-label="Completed" />
                          ) : ls.solved > 0 || p.lessons[l.id] ? (
                            <CircleDot size={17} className="shrink-0 text-accent" aria-label="In progress" />
                          ) : (
                            <Circle size={17} className="shrink-0 text-subtle" aria-label="Not started" />
                          )}
                          <span className="w-10 shrink-0 font-mono text-[12.5px] text-subtle">{l.number}</span>
                          <span className="min-w-0 flex-1 truncate text-[14px] text-fg">{l.title}</span>
                          <span className="hidden shrink-0 text-[12px] text-subtle sm:inline">
                            {ls.solved}/{ls.total} solved
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            </li>
          )
        })}
        <li>
          <span className="absolute -left-[9px] mt-1.5 flex size-[18px] items-center justify-center rounded-full border-2 border-line-strong bg-canvas" aria-hidden />
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[16px] font-semibold">Final step: timed mock exam</h2>
              <p className="mt-1 text-[14px] text-muted">Two original questions in 35 minutes, graded on a clean database.</p>
            </div>
            <Link to="/mock-exam">
              <Button variant="primary" icon={<Timer size={15} />}>
                Open mock exam
              </Button>
            </Link>
          </Card>
        </li>
      </ol>
    </div>
  )
}
