import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Pencil, Play, SquareTerminal, Table2, X } from 'lucide-react'
import type { Example } from '../../content/types'
import { Inline } from './Inline'
import { SqlCode } from '../sql/SqlCode'
import { ResultTable } from '../sql/ResultTable'
import { SqlErrorBox } from '../sql/SqlErrorBox'
import { SqlEditor } from '../sql/SqlEditor'
import { RunResult, type RunState } from '../sql/RunResult'
import { Button } from '../ui/Button'
import { useReferenceQuery } from '../../hooks/useReferenceQuery'
import { loadIntoPlayground } from '../../lib/openInPlayground'
import { dbClient } from '../../db/client'
import { useSettings } from '../../progress/settings'
import { useEditorSchema } from '../../hooks/useEditorSchema'

export function LiveExample({ example, index }: { example: Example; index: number }) {
  const { outcome, loading } = useReferenceQuery(example.sql)
  const navigate = useNavigate()
  const settings = useSettings()
  const schema = useEditorSchema('reference')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(example.sql)
  const [run, setRun] = useState<RunState>({ status: 'idle' })

  const runDraft = async () => {
    setRun({ status: 'running' })
    const o = await dbClient.runReference(draft)
    setRun({ status: 'done', outcome: o, sql: draft })
  }

  return (
    <article id={example.id} className="scroll-mt-20 rounded-xl border border-line bg-surface">
      <header className="border-b border-line px-5 py-4">
        <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">Example {index + 1}</div>
        <h3 className="mt-1 text-[17px] font-semibold text-fg">{example.title}</h3>
      </header>
      <div className="space-y-5 px-5 py-5">
        <div>
          <h4 className="mb-1 text-[13px] font-semibold text-fg">Problem</h4>
          <p className="text-[15px] leading-relaxed text-muted">
            <Inline text={example.problem} />
          </p>
          {example.tables.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px] text-subtle">
            <Table2 size={13} aria-hidden /> Tables:
            {example.tables.map((t) => (
              <Link key={t} to={`/explorer/${t}`} className="rounded-md border border-line bg-surface-2 px-1.5 py-px font-mono text-[12px] text-muted hover:border-accent-line hover:text-fg">
                {t}
              </Link>
            ))}
          </div>
          )}
        </div>

        {!editing ? (
          <SqlCode
            sql={example.sql}
            caption="Query"
            actions={
              <>
                <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-subtle hover:bg-hover hover:text-fg" aria-label="Edit and run this example">
                  <Pencil size={13} /> <span className="hidden sm:inline">Edit</span>
                </button>
                <button
                  onClick={() => {
                    loadIntoPlayground(example.sql)
                    navigate('/playground')
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-subtle hover:bg-hover hover:text-fg"
                  aria-label="Open this example in the playground"
                >
                  <SquareTerminal size={13} /> <span className="hidden sm:inline">Playground</span>
                </button>
              </>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-accent-line bg-surface-2">
            <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
              <span className="text-[12px] font-medium text-subtle">Edit the query and run it on the clean database</span>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" icon={<X size={13} />} onClick={() => { setEditing(false); setDraft(example.sql); setRun({ status: 'idle' }) }}>
                  Close
                </Button>
                <Button size="sm" variant="primary" icon={<Play size={13} />} onClick={runDraft} loading={run.status === 'running'}>
                  Run
                </Button>
              </div>
            </div>
            <SqlEditor value={draft} onChange={setDraft} onRun={runDraft} schema={schema} fontSize={settings.editorFontSize - 1} minHeight={120} ariaLabel={`Edit example ${index + 1}`} />
            {run.status !== 'idle' && (
              <div className="border-t border-line p-3">
                <RunResult state={run} maxHeight={320} />
              </div>
            )}
          </div>
        )}

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-fg">Actual output</h4>
            {outcome?.ok && outcome.result && (
              <span className="text-[12px] text-subtle">
                {outcome.result.rowCount} row{outcome.result.rowCount === 1 ? '' : 's'} · executed live on querylab_db
              </span>
            )}
          </div>
          {loading && <div className="h-28 rounded-lg bg-surface-2 animate-soft-pulse" aria-label="Running the example query" />}
          {outcome && !outcome.ok && <SqlErrorBox error={outcome.error} sql={example.sql} />}
          {outcome?.ok && outcome.result && <ResultTable result={outcome.result} maxHeight={340} caption={`Output of example ${index + 1}`} />}
          {outcome?.ok && !outcome.result && <p className="text-[13px] text-muted">The statements ran without returning rows.</p>}
        </div>

        <div className="space-y-4 border-t border-line pt-5">
          <section>
            <h4 className="mb-1 text-[13px] font-semibold text-fg">How it works</h4>
            <p className="text-[15px] leading-[1.75] text-muted">
              <Inline text={example.explanation} />
            </p>
          </section>
          {example.lineNotes.length > 0 && (
            <section>
              <h4 className="mb-2 text-[13px] font-semibold text-fg">Line by line</h4>
              <dl className="space-y-2">
                {example.lineNotes.map((n, i) => (
                  <div key={i} className="grid grid-cols-1 gap-1 sm:grid-cols-[minmax(0,240px)_1fr] sm:gap-4">
                    <dt>
                      <code className="block w-fit max-w-full overflow-x-auto whitespace-pre rounded-md border border-line bg-surface-2 px-2 py-1 font-mono text-[12.5px] text-fg">{n.code}</code>
                    </dt>
                    <dd className="text-[14.5px] leading-relaxed text-muted">
                      <Inline text={n.note} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <section className="rounded-lg border border-line bg-surface-2 px-4 py-3">
            <h4 className="mb-1 text-[13px] font-semibold text-fg">Why these rows?</h4>
            <p className="text-[14.5px] leading-relaxed text-muted">
              <Inline text={example.whyRows} />
            </p>
          </section>
        </div>
      </div>
    </article>
  )
}
