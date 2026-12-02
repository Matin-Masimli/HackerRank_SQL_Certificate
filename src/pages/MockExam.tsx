import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlarmClock, CheckCircle2, ExternalLink, Flag, ListOrdered, Play, RotateCcw, Send, Shuffle, Table2, Timer, XCircle } from 'lucide-react'
import { MOCK_EXAMS } from '../content/mockExams'
import { CERTIFICATION_FACTS } from '../content/modules'
import { REFERENCES } from '../content/references'
import type { MockExamSet, MockQuestion } from '../content/types'
import type { EvaluationResult } from '../engine/types'
import { dbClient } from '../db/client'
import { progress, useProgress, type MockAttempt } from '../progress/store'
import { useSettings } from '../progress/settings'
import { readJson, removeKey, writeJson } from '../lib/storage'
import { useEditorSchema } from '../hooks/useEditorSchema'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { PageHeader, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { DifficultyBadge, Badge } from '../components/ui/Badge'
import { ConfirmDialog } from '../components/ui/Dialog'
import { Tabs } from '../components/ui/Tabs'
import { SplitPane } from '../components/sql/SplitPane'
import { SqlEditor } from '../components/sql/SqlEditor'
import { SqlCode } from '../components/sql/SqlCode'
import { RunResult, type RunState } from '../components/sql/RunResult'
import { SchemaPanel } from '../components/sql/SchemaPanel'
import { Feedback } from '../components/practice/Feedback'
import { Inline } from '../components/lesson/Inline'
import { cn } from '../lib/cn'

const ACTIVE_KEY = 'querylab.mock.active.v1'
const DURATION_MS = CERTIFICATION_FACTS.durationMinutes * 60 * 1000

interface AnswerState {
  sql: string
  attempts: number
  correct: boolean
  lastSubmittedSql?: string
  lastMessage?: string
}

interface ActiveExam {
  setId: string
  startedAt: number
  endsAt: number
  answers: Record<string, AnswerState>
}

const starter = (q: MockQuestion) => `-- ${q.title}\n-- Expected columns: ${q.expectedColumns.join(', ')}\n\n`

export default function MockExam() {
  useDocumentTitle('Mock Exam')
  const [active, setActive] = useState<ActiveExam | null>(() => readJson<ActiveExam | null>(ACTIVE_KEY, null))
  const [review, setReview] = useState<{ attempt: MockAttempt; set: MockExamSet; results: Record<string, EvaluationResult | null> } | null>(null)

  const start = (set: MockExamSet) => {
    const now = Date.now()
    const exam: ActiveExam = {
      setId: set.id,
      startedAt: now,
      endsAt: now + DURATION_MS,
      answers: Object.fromEntries(set.questions.map((q) => [q.id, { sql: starter(q), attempts: 0, correct: false }])),
    }
    writeJson(ACTIVE_KEY, exam)
    setActive(exam)
    setReview(null)
    void dbClient.start()
  }

  if (active) {
    const set = MOCK_EXAMS.find((s) => s.id === active.setId)
    if (!set) {
      removeKey(ACTIVE_KEY)
      setActive(null)
      return null
    }
    return (
      <ExamRunner
        exam={active}
        set={set}
        onChange={(e) => {
          writeJson(ACTIVE_KEY, e)
          setActive(e)
        }}
        onFinish={(attempt, results) => {
          removeKey(ACTIVE_KEY)
          progress.addMockAttempt(attempt)
          setActive(null)
          setReview({ attempt, set, results })
        }}
      />
    )
  }

  if (review) return <ExamReview {...review} onBack={() => setReview(null)} onRetry={() => start(review.set)} />
  return <ExamIntro onStart={start} />
}

/* ------------------------------------------------------------------ */

function ExamIntro({ onStart }: { onStart: (set: MockExamSet) => void }) {
  const p = useProgress()
  const [confirmSet, setConfirmSet] = useState<MockExamSet | null>(null)
  const bySet = (id: string) => p.mockExams.filter((a) => a.setId === id)
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Certification simulation"
        title="Mock Exam"
        description="Practise under time pressure: two original problems, a countdown, and a clean database. Questions are inspired by the certification topics, not copied from any real test."
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <AlarmClock size={16} className="text-accent" aria-hidden /> Format
            </h2>
            <ul className="mt-3 space-y-1.5 text-[14px] text-muted">
              <li>
                <strong className="text-fg">{CERTIFICATION_FACTS.durationMinutes} minutes</strong>, <strong className="text-fg">{CERTIFICATION_FACTS.questionCount} questions</strong> (one medium, one hard).
              </li>
              <li>Run your query as often as you like; Submit checks it against the expected result.</li>
              <li>The timer keeps running if you leave or reload the page. At 0:00 your current answers are submitted automatically.</li>
              <li>Solutions and explanations are shown only after the exam ends.</li>
            </ul>
            <p className="mt-4 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-[12.5px] text-subtle">
              The official HackerRank SQL (Intermediate) page states “{CERTIFICATION_FACTS.durationMinutes} mins” and “Solve {CERTIFICATION_FACTS.questionCount} questions” (checked{' '}
              {CERTIFICATION_FACTS.checkedOn}); the help center says tests generally have two to four questions. The official pages do not state which SQL dialect is used; QueryLab uses
              PostgreSQL. Always check the{' '}
              <a href={REFERENCES.hrCertification.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                certification page <ExternalLink size={11} className="inline" aria-hidden />
              </a>{' '}
              before your real attempt.
            </p>
          </Card>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {MOCK_EXAMS.map((set) => {
              const attempts = bySet(set.id)
              const best = attempts.reduce((m, a) => Math.max(m, a.results.filter((r) => r.correct).length), -1)
              return (
                <Card key={set.id} className="flex flex-col p-5">
                  <h3 className="text-[15px] font-semibold">{set.title}</h3>
                  <p className="mt-1 text-[13.5px] text-muted">{set.description}</p>
                  <ul className="mt-3 space-y-1.5">
                    {set.questions.map((q) => (
                      <li key={q.id} className="flex items-center gap-2 text-[13px] text-muted">
                        <DifficultyBadge level={q.difficulty} />
                        <span className="truncate">{q.topic}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="text-[12px] text-subtle">{attempts.length ? `Best: ${best}/2 · ${attempts.length} attempt${attempts.length > 1 ? 's' : ''}` : 'Not attempted'}</span>
                    <Button size="sm" variant="primary" icon={<Play size={13} />} onClick={() => setConfirmSet(set)}>
                      Start
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
          <Button variant="secondary" icon={<Shuffle size={14} />} onClick={() => setConfirmSet(MOCK_EXAMS[Math.floor(Math.random() * MOCK_EXAMS.length)])}>
            Start a random set
          </Button>
        </div>

        <Card className="h-fit p-5">
          <h2 className="text-[15px] font-semibold">Your attempts</h2>
          {p.mockExams.length === 0 ? (
            <p className="mt-2 text-[13.5px] text-muted">No attempts yet. Your results will appear here.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {p.mockExams.slice(0, 8).map((a) => {
                const set = MOCK_EXAMS.find((s) => s.id === a.setId)
                const score = a.results.filter((r) => r.correct).length
                return (
                  <li key={a.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2 text-[13.5px]">
                      <span className="truncate text-fg">{set?.title ?? a.setId}</span>
                      <Badge tone={score === 2 ? 'success' : score === 1 ? 'warning' : 'danger'}>{score}/2</Badge>
                    </div>
                    <div className="mt-0.5 text-[12px] text-subtle">
                      {new Date(a.finishedAt).toLocaleString()} · {Math.ceil(a.secondsUsed / 60)} min{a.autoSubmitted ? ' · time ran out' : ''}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
      <ConfirmDialog
        open={!!confirmSet}
        onClose={() => setConfirmSet(null)}
        onConfirm={() => confirmSet && onStart(confirmSet)}
        title={`Start ${confirmSet?.title ?? ''}?`}
        description={`The ${CERTIFICATION_FACTS.durationMinutes}-minute timer starts immediately and cannot be paused.`}
        confirmLabel="Start the timer"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function ExamRunner({
  exam,
  set,
  onChange,
  onFinish,
}: {
  exam: ActiveExam
  set: MockExamSet
  onChange: (e: ActiveExam) => void
  onFinish: (attempt: MockAttempt, results: Record<string, EvaluationResult | null>) => void
}) {
  const settings = useSettings()
  const schema = useEditorSchema('reference')
  const [current, setCurrent] = useState(set.questions[0].id)
  const [remaining, setRemaining] = useState(exam.endsAt - Date.now())
  const [runs, setRuns] = useState<Record<string, RunState>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmFinish, setConfirmFinish] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [leftTab, setLeftTab] = useState<'question' | 'schema'>('question')
  const results = useRef<Record<string, EvaluationResult | null>>({})
  const examRef = useRef(exam)
  examRef.current = exam
  const finishedRef = useRef(false)

  const q = set.questions.find((x) => x.id === current)!
  const answer = exam.answers[q.id]

  const evaluate = useCallback(async (question: MockQuestion, sql: string) => {
    const r = await dbClient.evaluate(`mock:${question.id}`, sql, question.solution, { orderMatters: question.orderMatters, checkColumnNames: true })
    results.current[question.id] = r
    return r
  }, [])

  const finish = useCallback(
    async (auto: boolean) => {
      if (finishedRef.current) return
      finishedRef.current = true
      setFinishing(true)
      const e = examRef.current
      // Submit any answer that changed since its last submission.
      const finalAnswers = { ...e.answers }
      for (const question of set.questions) {
        const a = finalAnswers[question.id]
        const untouched = a.sql === starter(question) || !a.sql.trim()
        if (!untouched && a.sql !== a.lastSubmittedSql) {
          const r = await evaluate(question, a.sql)
          finalAnswers[question.id] = { ...a, attempts: a.attempts + 1, correct: a.correct || r.verdict.status === 'correct', lastSubmittedSql: a.sql }
        } else if (!(question.id in results.current) && a.lastSubmittedSql) {
          results.current[question.id] = await evaluate(question, a.lastSubmittedSql)
        }
      }
      const finishedAt = Date.now()
      const attempt: MockAttempt = {
        id: `${e.setId}-${finishedAt}`,
        setId: e.setId,
        startedAt: new Date(e.startedAt).toISOString(),
        finishedAt: new Date(finishedAt).toISOString(),
        secondsUsed: Math.round((Math.min(finishedAt, e.endsAt) - e.startedAt) / 1000),
        autoSubmitted: auto,
        results: set.questions.map((question) => ({
          questionId: question.id,
          correct: finalAnswers[question.id].correct,
          attempts: finalAnswers[question.id].attempts,
          submittedSql: finalAnswers[question.id].lastSubmittedSql ?? finalAnswers[question.id].sql,
        })),
      }
      onFinish(attempt, results.current)
    },
    [evaluate, onFinish, set.questions],
  )

  useEffect(() => {
    const tick = () => {
      const left = examRef.current.endsAt - Date.now()
      setRemaining(left)
      if (left <= 0) void finish(true)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [finish])

  const update = (patch: Partial<AnswerState>) => onChange({ ...exam, answers: { ...exam.answers, [q.id]: { ...answer, ...patch } } })

  const run = async () => {
    setRuns((r) => ({ ...r, [q.id]: { status: 'running' } }))
    const outcome = await dbClient.runReference(answer.sql)
    setRuns((r) => ({ ...r, [q.id]: { status: 'done', outcome, sql: answer.sql } }))
  }

  const submit = async () => {
    setBusy(q.id)
    try {
      const r = await evaluate(q, answer.sql)
      const correct = r.verdict.status === 'correct'
      const message =
        r.verdict.status === 'correct'
          ? 'Accepted: your result matches the expected result.'
          : r.verdict.status === 'error'
            ? `Not accepted: SQL error (${r.verdict.error.message}).`
            : `Not accepted: ${'message' in r.verdict ? r.verdict.message : 'the result does not match.'}`
      onChange({
        ...exam,
        answers: { ...exam.answers, [q.id]: { ...answer, attempts: answer.attempts + 1, correct: answer.correct || correct, lastSubmittedSql: answer.sql, lastMessage: message } },
      })
      if (r.user) setRuns((x) => ({ ...x, [q.id]: { status: 'done', outcome: r.user, sql: answer.sql } }))
    } finally {
      setBusy(null)
    }
  }

  const low = remaining < 5 * 60 * 1000
  const critical = remaining < 60 * 1000

  const left = (
    <div className="space-y-4 lg:pr-1">
      <Card className="p-5">
        <Tabs
          label="Question panel"
          size="sm"
          value={leftTab}
          onChange={setLeftTab}
          items={[
            { id: 'question', label: 'Question' },
            { id: 'schema', label: 'Schema reference' },
          ]}
        />
        {leftTab === 'question' ? (
          <div className="mt-4 space-y-4" role="tabpanel" id="panel-question" aria-labelledby="tab-question">
            <div className="flex flex-wrap items-center gap-2">
              <DifficultyBadge level={q.difficulty} />
              <Badge>{q.topic}</Badge>
            </div>
            <h2 className="text-[19px] font-semibold">{q.title}</h2>
            <p className="text-[14.5px] leading-relaxed text-muted">
              <Inline text={q.context} />
            </p>
            <p className="text-[15px] leading-relaxed text-fg">
              <Inline text={q.statement} />
            </p>
            <div className="flex flex-wrap gap-1.5">
              {q.tables.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[12.5px] text-muted">
                  <Table2 size={12} aria-hidden /> {t}
                </span>
              ))}
            </div>
            <div>
              <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-subtle">Expected columns</div>
              <ol className="flex flex-wrap gap-1.5">
                {q.expectedColumns.map((c, i) => (
                  <li key={c} className="rounded-md border border-accent-line bg-accent-soft px-2 py-0.5 font-mono text-[12.5px]">
                    {i + 1}. {c}
                  </li>
                ))}
              </ol>
              <p className="mt-2 flex items-start gap-1.5 text-[13px] text-muted">
                <ListOrdered size={14} className="mt-0.5 shrink-0 text-subtle" aria-hidden />
                {q.orderMatters ? <span>Order matters: <Inline text={q.orderNote ?? ''} /></span> : 'Row order does not matter.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4" role="tabpanel" id="panel-schema" aria-labelledby="tab-schema">
            <SchemaPanel target="reference" highlight={q.tables} />
          </div>
        )}
      </Card>
    </div>
  )

  const right = (
    <div className="space-y-4 lg:pl-1">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
          <Button size="sm" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => update({ sql: starter(q) })}>
            Reset
          </Button>
          <div className="ml-auto flex gap-2">
            <Button size="sm" variant="secondary" icon={<Play size={14} />} onClick={run} loading={runs[q.id]?.status === 'running'}>
              Run
            </Button>
            <Button size="sm" variant="primary" icon={<Send size={14} />} onClick={submit} loading={busy === q.id}>
              Submit
            </Button>
          </div>
        </div>
        <SqlEditor key={q.id} value={answer.sql} onChange={(v) => update({ sql: v })} onRun={run} schema={schema} fontSize={settings.editorFontSize} minHeight={260} className="max-h-[46vh]" ariaLabel={`Answer for ${q.title}`} autoFocus />
      </Card>
      {answer.lastMessage && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-lg border px-4 py-3 text-[13.5px]',
            answer.correct && answer.lastSubmittedSql === answer.sql ? 'border-success/35 bg-success-soft text-fg' : 'border-line bg-surface text-fg',
          )}
          role="status"
        >
          {answer.lastMessage.startsWith('Accepted') ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" aria-hidden /> : <XCircle size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden />}
          <span>
            {answer.lastMessage}
            <span className="ml-1 text-subtle">({answer.attempts} submission{answer.attempts === 1 ? '' : 's'})</span>
          </span>
        </div>
      )}
      <RunResult state={runs[q.id] ?? { status: 'idle' }} maxHeight="40vh" idleText="Run shows the result of your query on a clean database." />
    </div>
  )

  return (
    <div className="flex flex-col lg:h-[calc(100dvh-3.5rem)]">
      <div className="sticky top-14 z-20 flex flex-wrap items-center gap-3 border-b border-line bg-canvas/95 px-4 py-2.5 backdrop-blur sm:px-6 lg:px-8">
        <div className="mr-2 min-w-0">
          <div className="truncate text-[13px] font-semibold">{set.title}</div>
          <div className="text-[11.5px] text-subtle">Mock exam in progress</div>
        </div>
        <div role="tablist" aria-label="Questions" className="flex gap-1.5">
          {set.questions.map((question, i) => {
            const a = exam.answers[question.id]
            return (
              <button
                key={question.id}
                role="tab"
                aria-selected={current === question.id}
                onClick={() => setCurrent(question.id)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium',
                  current === question.id ? 'border-accent-line bg-accent-soft text-fg' : 'border-line bg-surface text-muted hover:text-fg',
                )}
              >
                Question {i + 1}
                <span className={cn('size-1.5 rounded-full', a.correct ? 'bg-success' : a.attempts ? 'bg-warning' : 'bg-line-strong')} aria-label={a.correct ? 'accepted' : a.attempts ? 'submitted' : 'not submitted'} />
              </button>
            )
          })}
        </div>
        <div
          className={cn(
            'ml-auto inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-[15px] font-semibold tabular-nums',
            critical ? 'border-danger/50 bg-danger-soft text-danger' : low ? 'border-warning/50 bg-warning-soft text-warning' : 'border-line bg-surface text-fg',
          )}
          role="timer"
          aria-live={critical ? 'assertive' : 'off'}
          aria-label={`Time remaining ${formatClock(remaining)}`}
        >
          <Timer size={15} aria-hidden /> {formatClock(remaining)}
        </div>
        <Button size="sm" variant="outline" icon={<Flag size={14} />} onClick={() => setConfirmFinish(true)} loading={finishing}>
          Finish exam
        </Button>
      </div>
      <div className="min-h-0 flex-1 px-4 py-5 sm:px-6 lg:px-8">
        <SplitPane storageKey="mock" initial={0.4} left={left} right={right} />
      </div>
      <ConfirmDialog
        open={confirmFinish}
        onClose={() => setConfirmFinish(false)}
        onConfirm={() => void finish(false)}
        title="Finish the exam now?"
        description="Answers you changed since your last submission are submitted automatically. You will then see your score and the solutions."
        confirmLabel="Finish and see results"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ExamReview({
  attempt,
  set,
  results,
  onBack,
  onRetry,
}: {
  attempt: MockAttempt
  set: MockExamSet
  results: Record<string, EvaluationResult | null>
  onBack: () => void
  onRetry: () => void
}) {
  const score = attempt.results.filter((r) => r.correct).length
  const minutes = useMemo(() => Math.floor(attempt.secondsUsed / 60), [attempt.secondsUsed])
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Mock exam result" title={set.title} actions={<><Button variant="ghost" onClick={onBack}>All sets</Button><Button variant="primary" icon={<RotateCcw size={14} />} onClick={onRetry}>Retake this set</Button></>} />
      <Card className="mb-6 flex flex-wrap items-center gap-6 p-5">
        <div>
          <div className="text-[12px] uppercase tracking-wider text-subtle">Score</div>
          <div className={cn('text-3xl font-semibold', score === 2 ? 'text-success' : score === 1 ? 'text-warning' : 'text-danger')}>{score} / 2</div>
        </div>
        <div>
          <div className="text-[12px] uppercase tracking-wider text-subtle">Time used</div>
          <div className="text-xl font-semibold">
            {minutes} min {attempt.secondsUsed % 60} s
          </div>
        </div>
        {attempt.autoSubmitted && <Badge tone="warning">Time ran out: answers were submitted automatically</Badge>}
        <p className="basis-full text-[13.5px] text-muted">
          {score === 2
            ? 'Both answers were correct. Try another set, or retake this one faster.'
            : 'Read the explanation and the common pitfalls below, then retry the related practice exercises before taking another set.'}
        </p>
      </Card>
      <div className="space-y-6">
        {set.questions.map((q, i) => {
          const r = attempt.results.find((x) => x.questionId === q.id)!
          const evaluation = results[q.id]
          return (
            <Card key={q.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-subtle">Question {i + 1}</span>
                <DifficultyBadge level={q.difficulty} />
                <Badge tone={r.correct ? 'success' : 'danger'}>{r.correct ? 'Correct' : 'Not correct'}</Badge>
                <span className="text-[12px] text-subtle">{r.attempts} submission{r.attempts === 1 ? '' : 's'}</span>
              </div>
              <h2 className="mt-2 text-[18px] font-semibold">{q.title}</h2>
              <p className="mt-1 text-[14px] text-muted">
                <Inline text={q.statement} />
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4">
                <SqlCode sql={r.submittedSql || '-- no answer'} caption="Your final answer" tone={r.correct ? 'right' : 'wrong'} />
                {evaluation && !r.correct && <Feedback result={evaluation} sql={r.submittedSql} />}
                <SqlCode sql={q.solution} caption="Reference solution" />
                <div>
                  <h3 className="mb-1 text-[13px] font-semibold">Why it works</h3>
                  <p className="text-[14.5px] leading-relaxed text-muted">
                    <Inline text={q.explanation} />
                  </p>
                </div>
                <div>
                  <h3 className="mb-1 text-[13px] font-semibold">Common pitfalls</h3>
                  <ul className="list-disc space-y-1 pl-5 text-[14px] text-muted">
                    {q.pitfalls.map((pf) => (
                      <li key={pf}>
                        <Inline text={pf} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
