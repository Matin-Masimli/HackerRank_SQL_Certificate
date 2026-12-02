import { CheckCircle2, Clock, Database, Rows3, XCircle } from 'lucide-react'
import type { RunOutcome } from '../../engine/types'
import { ResultTable } from './ResultTable'
import { SqlErrorBox } from './SqlErrorBox'
import { EmptyState } from '../ui/Card'

export type RunState = { status: 'idle' } | { status: 'running' } | { status: 'done'; outcome: RunOutcome; sql: string }

export function RunResult({ state, maxHeight = 420, idleText = 'Run a query to see its result here.' }: { state: RunState; maxHeight?: number | string; idleText?: string }) {
  if (state.status === 'idle') {
    return (
      <div className="rounded-lg border border-dashed border-line">
        <EmptyState icon={<Database size={22} />} title="No results yet">
          {idleText}
        </EmptyState>
      </div>
    )
  }
  if (state.status === 'running') {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-5 text-[13px] text-muted" role="status" aria-live="polite">
        <span className="size-4 animate-spin rounded-full border-2 border-accent border-r-transparent" aria-hidden />
        Running your query on PostgreSQL…
      </div>
    )
  }
  const { outcome, sql } = state
  return (
    <div className="space-y-3 animate-fade-in" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-muted">
        {outcome.ok ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-success">
            <CheckCircle2 size={14} aria-hidden /> Success
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-medium text-danger">
            <XCircle size={14} aria-hidden /> Failed
          </span>
        )}
        {outcome.ok && outcome.result && (
          <span className="inline-flex items-center gap-1.5">
            <Rows3 size={13} aria-hidden /> {outcome.result.rowCount.toLocaleString()} row{outcome.result.rowCount === 1 ? '' : 's'}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Clock size={13} aria-hidden /> {outcome.durationMs < 1 ? '<1' : Math.round(outcome.durationMs)} ms
        </span>
        {outcome.statements.length > 1 && <span>{outcome.statements.length} statements</span>}
        {outcome.inTransaction && (
          <span className="rounded-md border border-warning/40 bg-warning-soft px-1.5 py-px font-medium text-warning">Transaction open: run COMMIT or ROLLBACK</span>
        )}
      </div>
      {outcome.statements.length > 1 || (outcome.ok && !outcome.result) ? (
        <ul className="flex flex-wrap gap-1.5">
          {outcome.statements.map((s, i) => (
            <li key={i} className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[11.5px] text-muted">
              {s.command}
              {s.returnsRows ? ` · ${s.rows} row${s.rows === 1 ? '' : 's'}` : ['INSERT', 'UPDATE', 'DELETE'].includes(s.command) ? ` · ${s.rows} affected` : ''}
            </li>
          ))}
        </ul>
      ) : null}
      {!outcome.ok && <SqlErrorBox error={outcome.error} sql={sql} />}
      {outcome.ok && outcome.result && <ResultTable result={outcome.result} maxHeight={maxHeight} />}
      {outcome.ok && !outcome.result && (
        <p className="rounded-lg border border-line bg-surface px-4 py-3 text-[13px] text-muted">
          The statement{outcome.statements.length === 1 ? '' : 's'} ran successfully. No rows were returned.
        </p>
      )}
    </div>
  )
}
