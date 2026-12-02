import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, Clock, ExternalLink } from 'lucide-react'
import { LESSON_BY_ID, MODULE_BY_ID, exercisesOfLesson, neighbours } from '../content/curriculum'
import { REFERENCES } from '../content/references'
import { Blocks } from '../components/lesson/Blocks'
import { Inline } from '../components/lesson/Inline'
import { LiveExample } from '../components/lesson/LiveExample'
import { MistakeCard } from '../components/lesson/MistakeCard'
import { SqlCode } from '../components/sql/SqlCode'
import { ScopeBadge, Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ExerciseRow } from '../components/practice/ExerciseRow'
import { progress, useProgress } from '../progress/store'
import { useSettings } from '../progress/settings'
import { cn } from '../lib/cn'
import NotFound from './NotFound'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

function Section({ id, title, children, eyebrow }: { id: string; title: string; children: React.ReactNode; eyebrow?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      {eyebrow && <div className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-subtle">{eyebrow}</div>}
      <h2 id={`${id}-title`} className="mb-4 text-[21px] font-semibold tracking-tight text-fg">
        {title}
      </h2>
      {children}
    </section>
  )
}

export default function LessonPage() {
  const { lessonId = '' } = useParams()
  const lesson = LESSON_BY_ID[lessonId]
  const p = useProgress()
  const settings = useSettings()
  useDocumentTitle(lesson ? `${lesson.number} ${lesson.title}` : 'Lesson not found')

  useEffect(() => {
    if (lesson) progress.visitLesson(lesson.id)
  }, [lesson])

  const toc = useMemo(() => {
    if (!lesson) return []
    const items = [{ id: 'introduction', title: 'Introduction' }]
    for (const c of lesson.concepts) items.push({ id: c.id, title: c.title })
    items.push({ id: 'syntax', title: 'Syntax' })
    items.push({ id: 'examples', title: 'Practical examples' })
    items.push({ id: 'mistakes', title: 'Common mistakes' })
    if (lesson.dialect?.length && settings.showDialectNotes) items.push({ id: 'sql-server', title: 'SQL Server notes' })
    items.push({ id: 'summary', title: 'Lesson summary' })
    items.push({ id: 'practice', title: 'Practice' })
    items.push({ id: 'references', title: 'References' })
    return items
  }, [lesson, settings.showDialectNotes])

  const active = useScrollSpy(toc.map((t) => t.id))

  if (!lesson) return <NotFound />
  const module = MODULE_BY_ID[lesson.moduleId]
  const exercises = exercisesOfLesson(lesson.id)
  const done = !!p.lessons[lesson.id]?.completedAt
  const { prev, next } = neighbours(lesson.id)
  const solved = exercises.filter((e) => p.exercises[e.id]?.solved).length

  return (
    <div className="mx-auto flex max-w-[1240px] gap-10 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <article className="min-w-0 max-w-[820px] flex-1">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-[13px] text-subtle">
          <Link to="/lessons" className="hover:text-fg">
            SQL Lessons
          </Link>
          <span aria-hidden>/</span>
          <Link to={`/path#module-${module.id}`} className="hover:text-fg">
            Module {module.number}: {module.title}
          </Link>
        </nav>

        <header className="mb-10 border-b border-line pb-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] font-semibold text-accent">Lesson {lesson.number}</span>
            <ScopeBadge scope={module.scope} />
            <Badge>
              <Clock size={11} aria-hidden /> {lesson.minutes} min
            </Badge>
          </div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-fg md:text-[34px]">{lesson.title}</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-muted">{lesson.summary}</p>
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Topics covered">
            {lesson.topics.map((t) => (
              <span key={t} className="rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[12px] text-muted">
                {t}
              </span>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              variant={done ? 'secondary' : 'primary'}
              icon={done ? <CheckCircle2 size={15} className="text-success" /> : <Circle size={15} />}
              onClick={() => progress.setLessonComplete(lesson.id, !done)}
            >
              {done ? 'Completed' : 'Mark as complete'}
            </Button>
            <span className="text-[13px] text-subtle">
              {solved}/{exercises.length} exercises solved
            </span>
          </div>
        </header>

        <div className="space-y-14">
          <Section id="introduction" title="Introduction">
            <Blocks blocks={lesson.intro} />
          </Section>

          {lesson.concepts.map((c) => (
            <Section key={c.id} id={c.id} title={c.title}>
              <Blocks blocks={c.blocks} />
            </Section>
          ))}

          <Section id="syntax" title="Syntax">
            <SqlCode sql={lesson.syntax.sql} caption="General form" />
            <dl className="mt-4 divide-y divide-line overflow-hidden rounded-lg border border-line">
              {lesson.syntax.parts.map((part) => (
                <div key={part.part} className="grid grid-cols-1 gap-1 bg-surface px-4 py-3 sm:grid-cols-[220px_1fr] sm:gap-4">
                  <dt>
                    <code className="font-mono text-[13px] font-medium text-accent">{part.part}</code>
                  </dt>
                  <dd className="text-[14.5px] leading-relaxed text-muted">
                    <Inline text={part.meaning} />
                  </dd>
                </div>
              ))}
            </dl>
            {lesson.syntax.notes && (
              <div className="mt-4">
                <Blocks blocks={lesson.syntax.notes} />
              </div>
            )}
          </Section>

          <Section id="examples" title="Practical examples">
            <p className="mb-5 text-[14.5px] text-muted">
              Every query below runs live on a clean copy of <code className="prose-code">querylab_db</code> when you open this page. The output you see is the real
              result, not a picture.
            </p>
            <div className="space-y-8">
              {lesson.examples.map((ex, i) => (
                <LiveExample key={ex.id} example={ex} index={i} />
              ))}
            </div>
          </Section>

          <Section id="mistakes" title="Common mistakes">
            <div className="space-y-5">
              {lesson.mistakes.map((m, i) => (
                <MistakeCard key={m.title} mistake={m} index={i} />
              ))}
            </div>
          </Section>

          {lesson.dialect?.length && settings.showDialectNotes ? (
            <Section id="sql-server" title="SQL Server notes">
              <p className="mb-4 text-[14.5px] text-muted">
                QueryLab runs PostgreSQL. If you use Microsoft SQL Server (T-SQL) elsewhere, these are the differences that matter for this lesson.
              </p>
              <div className="space-y-5">
                {lesson.dialect.map((d) => (
                  <div key={d.title} className="rounded-xl border border-line bg-surface p-5">
                    <h3 className="text-[15.5px] font-semibold">{d.title}</h3>
                    <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
                      <SqlCode sql={d.postgres} caption="PostgreSQL" lineNumbers={false} />
                      <SqlCode sql={d.sqlServer} caption="SQL Server (T-SQL)" lineNumbers={false} />
                    </div>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                      <Inline text={d.note} />
                    </p>
                  </div>
                ))}
              </div>
            </Section>
          ) : null}

          <Section id="summary" title="Lesson summary">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-line bg-surface p-5">
                <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-subtle">Key concepts</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-[14.5px] text-muted marker:text-subtle">
                  {lesson.recap.concepts.map((c) => (
                    <li key={c}>
                      <Inline text={c} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-line bg-surface p-5">
                <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-subtle">Important syntax</h3>
                <ul className="space-y-1.5">
                  {lesson.recap.syntax.map((s) => (
                    <li key={s}>
                      <code className="block overflow-x-auto whitespace-pre rounded-md bg-surface-2 px-2 py-1 font-mono text-[12.5px] text-fg">{s}</code>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-accent-line bg-accent-soft p-5">
              <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-accent">Key takeaways</h3>
              <ol className="list-decimal space-y-1.5 pl-5 text-[15px] text-fg">
                {lesson.recap.takeaways.map((t) => (
                  <li key={t}>
                    <Inline text={t} />
                  </li>
                ))}
              </ol>
            </div>
          </Section>

          <Section id="practice" title="Practice">
            <p className="mb-4 text-[14.5px] text-muted">Solve these on a clean copy of the database. Your answer is checked by comparing its result with the expected result.</p>
            <div className="space-y-2">
              {exercises.map((e) => (
                <ExerciseRow key={e.id} exercise={e} p={p.exercises[e.id]} />
              ))}
            </div>
          </Section>

          <Section id="references" title="References">
            <ul className="space-y-2">
              {lesson.references.map((key) => {
                const r = REFERENCES[key]
                return (
                  <li key={key}>
                    <a href={r.url} target="_blank" rel="noreferrer" className="group flex items-start gap-2 text-[14.5px] text-muted hover:text-fg">
                      <ExternalLink size={14} className="mt-1 shrink-0 text-subtle group-hover:text-accent" aria-hidden />
                      <span>
                        <span className="underline decoration-line-strong underline-offset-2 group-hover:decoration-accent">{r.title}</span>
                        <span className="ml-2 text-[12px] text-subtle">{r.publisher}</span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </Section>
        </div>

        <nav aria-label="Lesson navigation" className="mt-14 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
          {prev ? (
            <Link to={`/lessons/${prev.id}`} className="group rounded-xl border border-line p-4 hover:border-line-strong hover:bg-hover/50">
              <div className="flex items-center gap-1 text-[12px] text-subtle">
                <ArrowLeft size={13} aria-hidden /> Previous
              </div>
              <div className="mt-1 text-[14px] font-medium text-fg">
                {prev.number} {prev.title}
              </div>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={`/lessons/${next.id}`} className="group rounded-xl border border-line p-4 text-right hover:border-line-strong hover:bg-hover/50">
              <div className="flex items-center justify-end gap-1 text-[12px] text-subtle">
                Next <ArrowRight size={13} aria-hidden />
              </div>
              <div className="mt-1 text-[14px] font-medium text-fg">
                {next.number} {next.title}
              </div>
            </Link>
          )}
        </nav>
      </article>

      <aside className="sticky top-20 hidden h-[calc(100dvh-6rem)] w-[230px] shrink-0 overflow-y-auto xl:block" aria-label="On this page">
        <div className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-subtle">On this page</div>
        <ul className="space-y-0.5 border-l border-line">
          {toc.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.id}`}
                className={cn(
                  '-ml-px block border-l py-1 pl-3 text-[13px] transition-colors',
                  active === t.id ? 'border-accent font-medium text-fg' : 'border-transparent text-subtle hover:text-muted',
                )}
              >
                {t.title}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-6 rounded-lg border border-line bg-surface p-3">
          <div className="text-[12px] font-medium text-muted">Status</div>
          <div className="mt-1 flex items-center gap-1.5 text-[13px] text-fg">
            {done ? <CheckCircle2 size={14} className="text-success" aria-hidden /> : <Circle size={14} className="text-subtle" aria-hidden />}
            {done ? 'Lesson completed' : 'Not completed yet'}
          </div>
          <div className="mt-1 text-[12.5px] text-subtle">
            {solved}/{exercises.length} exercises solved
          </div>
        </div>
        {lesson.related?.length ? (
          <div className="mt-6">
            <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-subtle">Related lessons</div>
            <ul className="space-y-1.5">
              {lesson.related
                .map((id) => LESSON_BY_ID[id])
                .filter(Boolean)
                .map((l) => (
                  <li key={l.id}>
                    <Link to={`/lessons/${l.id}`} className="flex items-start gap-2 text-[13px] text-muted hover:text-fg">
                      <BookOpen size={13} className="mt-1 shrink-0 text-subtle" aria-hidden />
                      <span>
                        {l.number} {l.title}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </div>
  )
}

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState<string | null>(ids[0] ?? null)
  const key = ids.join('|')
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let current = ids[0] ?? null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 120) current = id
      }
      // At the very bottom of the page, highlight the last section.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = ids[ids.length - 1] ?? current
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return active
}
