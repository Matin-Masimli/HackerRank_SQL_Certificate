import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Eye, Lightbulb, ListOrdered, Lock, Send, Table2 } from 'lucide-react'
import { EXERCISE_BY_ID, LESSON_BY_ID, exercisesOfLesson } from '../content/curriculum'
import type { Exercise } from '../content/types'
import type { EvaluationResult } from '../engine/types'
import { SqlEditor, type SqlEditorHandle } from '../components/sql/SqlEditor'
import { EditorToolbar } from '../components/sql/EditorToolbar'
import { RunResult, type RunState } from '../components/sql/RunResult'
import { SchemaPanel } from '../components/sql/SchemaPanel'
import { SplitPane } from '../components/sql/SplitPane'
import { SqlCode } from '../components/sql/SqlCode'
import { ResultTable } from '../components/sql/ResultTable'
import { Feedback } from '../components/practice/Feedback'
import { ExerciseStatusIcon } from '../components/practice/ExerciseRow'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { DifficultyBadge, Badge } from '../components/ui/Badge'
import { ConfirmDialog } from '../components/ui/Dialog'
import { Tabs } from '../components/ui/Tabs'
import { Inline } from '../components/lesson/Inline'
import { dbClient } from '../db/client'
import { progress, useProgress } from '../progress/store'
import { useSettings } from '../progress/settings'
import { useEditorSchema } from '../hooks/useEditorSchema'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import NotFound from './NotFound'

const starterFor = (e: Exercise) => e.starter ?? `-- ${e.title}\n-- Expected columns: ${e.expectedColumns.join(', ')}\n\n`

export default function ExercisePage() {
  const { exerciseId = '' } = useParams()
  const exercise = EXERCISE_BY_ID[exerciseId]
  useDocumentTitle(exercise ? exercise.title : 'Exercise not found')
  if (!exercise) return <NotFound />
  return <ExerciseWorkspace key={exercise.id} exercise={exercise} />
}

function ExerciseWorkspace({ exercise }: { exercise: Exercise }) {
  const p = useProgress()
  const ep = p.exercises[exercise.id]
  const settings = useSettings()
  const schema = useEditorSchema('reference')
  const lesson = LESSON_BY_ID[exercise.lessonId]
  const siblings = exercisesOfLesson(exercise.lessonId)
  const idx = siblings.findIndex((e) => e.id === exercise.id)

  const [sql, setSql] = useState(() => ep?.lastSql ?? starterFor(exercise))
  const [run, setRun] = useState<RunState>({ status: 'idle' })
  const [evaluation, setEvaluation] = useState<{ result: EvaluationResult; sql: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [tab, setTab] = useState<'result' | 'feedback'>('result')
  const [hintsShown, setHintsShown] = useState(ep?.hintsUsed ?? 0)
  const [confirmReveal, setConfirmReveal] = useState(false)
  const [leftTab, setLeftTab] = useState<'task' | 'schema'>('task')
  const editor = useRef<SqlEditorHandle>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const unlocked = !!ep?.solved || !!ep?.revealedSolution

  const onChange = (v: string) => {
    setSql(v)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => progress.saveDraft(exercise.id, v), 400)
  }
  useEffect(() => () => clearTimeout(saveTimer.current), [])

  const execute = useCallback(async () => {
    setTab('result')
    setRun({ status: 'running' })
    const outcome = await dbClient.runReference(sql)
    setRun({ status: 'done', outcome, sql })
  }, [sql])

  const submit = async () => {
    setSubmitting(true)
    setTab('feedback')
    try {
      const result = await dbClient.evaluate(exercise.id, sql, exercise.solution, {
        orderMatters: exercise.orderMatters,
        checkColumnNames: exercise.checkColumnNames ?? true,
      })
      setEvaluation({ result, sql })
      progress.recordAttempt(exercise.id, result.verdict.status === 'correct', sql)
      if (result.user) setRun({ status: 'done', outcome: result.user, sql })
    } finally {
      setSubmitting(false)
    }
  }

  const showHint = () => {
    const n = Math.min(exercise.hints.length, hintsShown + 1)
    setHintsShown(n)
    progress.useHint(exercise.id, n)
  }

  const left = (
    <div className="space-y-4 lg:pr-1">
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <ExerciseStatusIcon p={ep} />
          <DifficultyBadge level={exercise.difficulty} />
          <Badge>{exercise.topic}</Badge>
        </div>
        <h1 className="text-[20px] font-semibold leading-snug tracking-tight">{exercise.title}</h1>
        {lesson && (
          <Link to={`/lessons/${lesson.id}`} className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-subtle hover:text-accent">
            <BookOpen size={13} aria-hidden /> Lesson {lesson.number}: {lesson.title}
          </Link>
        )}
        <div className="mt-4">
          <Tabs
            label="Exercise information"
            size="sm"
            value={leftTab}
            onChange={setLeftTab}
            items={[
              { id: 'task', label: 'Task' },
              { id: 'schema', label: 'Schema' },
            ]}
          />
        </div>
        {leftTab === 'task' ? (
          <div className="mt-4 space-y-5" role="tabpanel" id="panel-task" aria-labelledby="tab-task">
            <section>
              <h2 className="mb-1 text-[12px] font-semibold uppercase tracking-wider text-subtle">Business context</h2>
              <p className="text-[14.5px] leading-relaxed text-muted">
                <Inline text={exercise.context} />
              </p>
            </section>
            <section>
              <h2 className="mb-1 text-[12px] font-semibold uppercase tracking-wider text-subtle">Your task</h2>
              <p className="text-[15px] leading-relaxed text-fg">
                <Inline text={exercise.statement} />
              </p>
            </section>
            <section>
              <h2 className="mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-subtle">Tables you need</h2>
              <div className="flex flex-wrap gap-1.5">
                {exercise.tables.map((t) => (
                  <Link key={t} to={`/explorer/${t}`} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[12.5px] text-muted hover:border-accent-line hover:text-fg">
                    <Table2 size={12} aria-hidden /> {t}
                  </Link>
                ))}
              </div>
            </section>
            <section>
              <h2 className="mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-subtle">Expected output</h2>
              <ol className="flex flex-wrap gap-1.5">
                {exercise.expectedColumns.map((c, i) => (
                  <li key={c} className="rounded-md border border-accent-line bg-accent-soft px-2 py-0.5 font-mono text-[12.5px] text-fg">
                    {i + 1}. {c}
                  </li>
                ))}
              </ol>
              <p className="mt-2 flex items-start gap-1.5 text-[13px] text-muted">
                <ListOrdered size={14} className="mt-0.5 shrink-0 text-subtle" aria-hidden />
                {exercise.orderMatters ? <span>Order matters: <Inline text={exercise.orderNote ?? 'use the order described in the task.'} /></span> : 'Row order does not matter for this task.'}
              </p>
            </section>
          </div>
        ) : (
          <div className="mt-4" role="tabpanel" id="panel-schema" aria-labelledby="tab-schema">
            <SchemaPanel target="reference" highlight={exercise.tables} onInsert={(t) => editor.current?.insert(t)} />
          </div>
        )}
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold">
            <Lightbulb size={15} className="text-warning" aria-hidden /> Hints
          </h2>
          <span className="text-[12px] text-subtle">
            {hintsShown}/{exercise.hints.length} shown
          </span>
        </div>
        {hintsShown > 0 && (
          <ol className="mt-3 space-y-2">
            {exercise.hints.slice(0, hintsShown).map((h, i) => (
              <li key={i} className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-[14px] leading-relaxed text-muted animate-fade-in">
                <span className="mr-1.5 font-semibold text-fg">Hint {i + 1}.</span>
                <Inline text={h} />
              </li>
            ))}
          </ol>
        )}
        {hintsShown < exercise.hints.length && (
          <Button className="mt-3" size="sm" variant="secondary" onClick={showHint}>
            {hintsShown === 0 ? 'Show first hint' : 'Show next hint'}
          </Button>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold">
          {unlocked ? <Eye size={15} className="text-accent" aria-hidden /> : <Lock size={15} className="text-subtle" aria-hidden />}
          Solution
        </h2>
        {!unlocked ? (
          <div className="mt-2">
            <p className="text-[13.5px] text-muted">The solution unlocks when you solve the exercise. You can also reveal it now, but try the hints first.</p>
            <Button className="mt-3" size="sm" variant="outline" onClick={() => setConfirmReveal(true)}>
              Reveal solution
            </Button>
          </div>
        ) : (
          <SolutionReveal exercise={exercise} expected={evaluation?.result.expected ?? null} />
        )}
      </Card>

      <nav className="flex items-center justify-between gap-2 pb-2" aria-label="Exercise navigation">
        {idx > 0 ? (
          <Link to={`/practice/${siblings[idx - 1].id}`} className="inline-flex items-center gap-1 text-[13px] text-subtle hover:text-fg">
            <ArrowLeft size={14} aria-hidden /> Previous exercise
          </Link>
        ) : (
          <Link to="/practice" className="inline-flex items-center gap-1 text-[13px] text-subtle hover:text-fg">
            <ArrowLeft size={14} aria-hidden /> All exercises
          </Link>
        )}
        {idx < siblings.length - 1 && (
          <Link to={`/practice/${siblings[idx + 1].id}`} className="inline-flex items-center gap-1 text-[13px] text-subtle hover:text-fg">
            Next exercise <ArrowRight size={14} aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  )

  const right = (
    <div className="space-y-4 lg:pl-1">
      <Card className="overflow-hidden">
        <EditorToolbar
          sql={sql}
          onRun={execute}
          running={run.status === 'running' && !submitting}
          onReset={() => onChange(starterFor(exercise))}
          extra={
            <Button size="sm" variant="secondary" icon={<Send size={14} />} onClick={submit} loading={submitting} className="border-accent-line">
              Submit answer
            </Button>
          }
        />
        <SqlEditor
          ref={editor}
          value={sql}
          onChange={onChange}
          onRun={execute}
          schema={schema}
          fontSize={settings.editorFontSize}
          minHeight={260}
          className="max-h-[48vh]"
          ariaLabel={`SQL editor for ${exercise.title}`}
          autoFocus
        />
      </Card>
      <div>
        <Tabs
          label="Output"
          size="sm"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'result', label: 'Result' },
            {
              id: 'feedback',
              label: 'Feedback',
              badge: evaluation ? (
                <span className={evaluation.result.verdict.status === 'correct' ? 'size-1.5 rounded-full bg-success' : 'size-1.5 rounded-full bg-danger'} aria-hidden />
              ) : undefined,
            },
          ]}
        />
        <div className="mt-3" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'result' ? (
            <RunResult state={run} maxHeight="44vh" idleText="Run checks your query on a clean copy of the database. Submit compares your result with the expected one." />
          ) : submitting ? (
            <RunResult state={{ status: 'running' }} />
          ) : evaluation ? (
            <Feedback result={evaluation.result} sql={evaluation.sql} />
          ) : (
            <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
              Press <strong>Submit answer</strong> when your query returns the requested columns.
            </p>
          )}
        </div>
        {ep && (
          <p className="mt-3 text-[12px] text-subtle">
            {ep.attempts} submission{ep.attempts === 1 ? '' : 's'} · {ep.incorrect} incorrect{ep.solved ? ' · solved' : ''}
          </p>
        )}
      </div>
    </div>
  )

  return (
    <div className="px-4 py-5 sm:px-6 lg:h-[calc(100dvh-3.5rem)] lg:px-8">
      <SplitPane storageKey="exercise" initial={0.4} left={left} right={right} />
      <ConfirmDialog
        open={confirmReveal}
        onClose={() => setConfirmReveal(false)}
        onConfirm={() => progress.revealSolution(exercise.id)}
        title="Reveal the solution?"
        description="You can still submit your own answer afterwards. Seeing the answer before trying usually makes it harder to remember."
        confirmLabel="Reveal solution"
      />
    </div>
  )
}

function SolutionReveal({ exercise, expected }: { exercise: Exercise; expected: import('../engine/types').ResultSet | null }) {
  const [shown, setShown] = useState<import('../engine/types').ResultSet | null>(expected)
  useEffect(() => {
    if (expected) {
      setShown(expected)
      return
    }
    let alive = true
    dbClient.runReference(exercise.solution, 200).then((o) => alive && o.ok && o.result && setShown(o.result))
    return () => {
      alive = false
    }
  }, [exercise.solution, expected])
  return (
    <div className="mt-3 space-y-4 animate-fade-in">
      <SqlCode sql={exercise.solution} caption="Reference solution" />
      <section>
        <h3 className="mb-1 text-[13px] font-semibold text-fg">Why it works</h3>
        <p className="text-[14.5px] leading-relaxed text-muted">
          <Inline text={exercise.explanation} />
        </p>
      </section>
      {exercise.pitfalls.length > 0 && (
        <section>
          <h3 className="mb-1 text-[13px] font-semibold text-fg">Why common alternatives fail</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-muted marker:text-subtle">
            {exercise.pitfalls.map((pf) => (
              <li key={pf}>
                <Inline text={pf} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {shown && (
        <section>
          <h3 className="mb-1.5 text-[13px] font-semibold text-fg">Expected output ({shown.rowCount} rows)</h3>
          <ResultTable result={shown} maxHeight={260} caption="Expected output" />
        </section>
      )}
    </div>
  )
}
