import { CheckCircle2, CircleAlert, Columns3, ListOrdered, Rows3, XCircle } from 'lucide-react'
import type { EvaluationResult, ResultSet } from '../../engine/types'
import { SqlErrorBox } from '../sql/SqlErrorBox'
import { ResultTable } from '../sql/ResultTable'

function sampleSet(columns: string[], rows: unknown[][]): ResultSet {
  return { columns: columns.map((name) => ({ name, typeId: 25, typeName: '' })), rows, rowCount: rows.length, truncated: false }
}

/** Explains the grader's verdict in plain language. */
export function Feedback({ result, sql }: { result: EvaluationResult; sql: string }) {
  const v = result.verdict
  if (v.status === 'correct') {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-success/35 bg-success-soft px-4 py-3.5 animate-fade-in" role="status">
        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" aria-hidden />
        <div>
          <div className="font-semibold text-success">Correct answer</div>
          <p className="mt-0.5 text-[13.5px] text-fg">
            Your result matches the expected result exactly ({v.rowCount} row{v.rowCount === 1 ? '' : 's'}). The solution and explanation are now unlocked.
          </p>
        </div>
      </div>
    )
  }
  if (v.status === 'error') {
    return (
      <div className="space-y-2 animate-fade-in">
        <Heading icon={<XCircle size={18} className="text-danger" />} title="SQL execution error" text="Your query could not run, so it was not compared with the expected result." />
        <SqlErrorBox error={v.error} sql={sql} />
      </div>
    )
  }
  if (v.status === 'no-result') {
    return <Heading icon={<CircleAlert size={18} className="text-warning" />} title="No result set" text={v.message} boxed />
  }
  if (v.status === 'structure') {
    return (
      <div className="space-y-3 animate-fade-in">
        <Heading icon={<Columns3 size={18} className="text-warning" />} title="Incorrect output structure" text={v.message} boxed />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ColumnList title="Expected columns" cols={v.expectedColumns} />
          <ColumnList title="Your columns" cols={v.actualColumns} />
        </div>
      </div>
    )
  }
  if (v.status === 'order') {
    return <Heading icon={<ListOrdered size={18} className="text-warning" />} title="Rows in the wrong order" text={v.message} boxed />
  }
  return (
    <div className="space-y-3 animate-fade-in">
      <Heading
        icon={<Rows3 size={18} className="text-danger" />}
        title={v.missingCount && v.unexpectedCount ? 'Incorrect result: missing and unexpected rows' : v.missingCount ? 'Incorrect result: missing rows' : 'Incorrect result: unexpected rows'}
        text={v.message}
        boxed
      />
      {v.missingSample.length > 0 && (
        <div>
          <div className="mb-1.5 text-[12.5px] font-semibold text-fg">
            Expected rows that your result does not contain{v.missingCount > v.missingSample.length ? ` (first ${v.missingSample.length} of ${v.missingCount})` : ''}
          </div>
          <ResultTable result={sampleSet(v.columns, v.missingSample)} maxHeight={200} showTypes={false} caption="Missing rows" />
        </div>
      )}
      {v.unexpectedSample.length > 0 && (
        <div>
          <div className="mb-1.5 text-[12.5px] font-semibold text-fg">
            Rows in your result that should not be there{v.unexpectedCount > v.unexpectedSample.length ? ` (first ${v.unexpectedSample.length} of ${v.unexpectedCount})` : ''}
          </div>
          <ResultTable result={sampleSet(v.columns, v.unexpectedSample)} maxHeight={200} showTypes={false} caption="Unexpected rows" />
        </div>
      )}
    </div>
  )
}

function Heading({ icon, title, text, boxed }: { icon: React.ReactNode; title: string; text: string; boxed?: boolean }) {
  const content = (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0" aria-hidden>
        {icon}
      </span>
      <div>
        <div className="font-semibold text-fg">{title}</div>
        <p className="mt-0.5 text-[13.5px] text-muted">{text}</p>
      </div>
    </div>
  )
  return boxed ? <div className="rounded-lg border border-line bg-surface px-4 py-3.5 animate-fade-in" role="status">{content}</div> : content
}

function ColumnList({ title, cols }: { title: string; cols: string[] }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-3">
      <div className="mb-1.5 text-[12px] font-semibold text-subtle">{title}</div>
      <ol className="flex flex-wrap gap-1.5">
        {cols.map((c, i) => (
          <li key={i} className="rounded border border-line bg-surface-2 px-1.5 py-px font-mono text-[12px] text-fg">
            {i + 1}. {c}
          </li>
        ))}
      </ol>
    </div>
  )
}
