import { useState } from 'react'
import type { ResultSet } from '../../engine/types'
import { cn } from '../../lib/cn'

const NUMERIC = new Set([20, 21, 23, 700, 701, 1700])
const INITIAL_ROWS = 300

export function NullPill() {
  return (
    <span className="inline-flex items-center rounded border border-dashed border-line-strong px-1 font-mono text-[10.5px] font-medium uppercase tracking-wide text-subtle">
      null
    </span>
  )
}

export function formatCell(value: unknown): string {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function Cell({ value, numeric }: { value: unknown; numeric: boolean }) {
  if (value === null || value === undefined) return <NullPill />
  const text = formatCell(value)
  if (typeof value === 'boolean') return <span className={value ? 'text-success' : 'text-subtle'}>{text}</span>
  return (
    <span className={cn(numeric && 'tabular-nums')} title={text.length > 60 ? text : undefined}>
      {text.length > 120 ? text.slice(0, 117) + '…' : text}
    </span>
  )
}

/** Displays a real result set: row numbers, typed headers, NULL markers, horizontal scrolling. */
export function ResultTable({
  result,
  maxHeight = 420,
  className,
  showTypes = true,
  caption,
}: {
  result: ResultSet
  maxHeight?: number | string
  className?: string
  showTypes?: boolean
  caption?: string
}) {
  const [limit, setLimit] = useState(INITIAL_ROWS)
  const rows = result.rows.slice(0, limit)
  return (
    <div className={cn('overflow-hidden rounded-lg border border-line bg-surface', className)}>
      <div className="overflow-auto" style={{ maxHeight }} tabIndex={0} role="region" aria-label={caption ?? 'Query result'}>
        <table className="w-full border-collapse text-left font-mono text-[12.5px]">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="sticky top-0 z-10 bg-surface-2">
            <tr>
              <th scope="col" className="w-10 border-b border-line px-3 py-2 text-right font-normal text-subtle">
                #
              </th>
              {result.columns.map((c, i) => (
                <th
                  key={i}
                  scope="col"
                  className={cn('whitespace-nowrap border-b border-l border-line px-3 py-1.5 font-semibold text-fg', NUMERIC.has(c.typeId) && 'text-right')}
                >
                  <div>{c.name}</div>
                  {showTypes && <div className="text-[10.5px] font-normal text-subtle">{c.typeName}</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className="even:bg-surface-2/40 hover:bg-hover/70">
                <td className="border-b border-line/70 px-3 py-1.5 text-right text-subtle tabular-nums">{r + 1}</td>
                {row.map((v, c) => {
                  const numeric = NUMERIC.has(result.columns[c]?.typeId ?? 0)
                  return (
                    <td key={c} className={cn('whitespace-nowrap border-b border-l border-line/70 px-3 py-1.5 text-fg', numeric && 'text-right')}>
                      <Cell value={v} numeric={numeric} />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {result.rows.length === 0 && <div className="px-4 py-6 text-center text-[13px] text-muted">The query ran successfully and returned no rows.</div>}
      </div>
      {(result.rows.length > limit || result.truncated) && (
        <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-[12px] text-muted">
          <span>
            Showing {Math.min(limit, result.rows.length).toLocaleString()} of {result.rowCount.toLocaleString()} rows
            {result.truncated && result.rows.length <= limit && ' (display limit reached)'}
          </span>
          {result.rows.length > limit && (
            <button className="font-medium text-accent hover:underline" onClick={() => setLimit((l) => l + 1000)}>
              Show more
            </button>
          )}
        </div>
      )}
    </div>
  )
}
