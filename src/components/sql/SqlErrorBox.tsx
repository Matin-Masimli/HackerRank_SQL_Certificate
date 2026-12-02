import { AlertTriangle, Lightbulb } from 'lucide-react'
import type { SqlError } from '../../engine/types'
import { errorTip } from '../../engine/errorTips'

export function SqlErrorBox({ error, sql }: { error: SqlError; sql?: string }) {
  const tip = errorTip(error)
  const lineText = sql && error.line ? sql.split('\n')[error.line - 1] : undefined
  return (
    <div className="rounded-lg border border-danger/35 bg-danger-soft p-4 text-[13.5px]" role="alert">
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-danger">
            {error.code === 'TIMEOUT' ? 'Query stopped' : 'SQL error'}
            {error.code && error.code !== 'TIMEOUT' && <span className="ml-2 font-mono text-[11.5px] font-normal opacity-80">code {error.code}</span>}
            {error.line && (
              <span className="ml-2 font-mono text-[11.5px] font-normal opacity-80">
                line {error.line}, column {error.column}
              </span>
            )}
          </div>
          <p className="mt-1 break-words font-mono text-[12.5px] text-fg">{error.message}</p>
          {lineText !== undefined && error.column && (
            <pre className="mt-2 overflow-x-auto rounded-md bg-surface/70 px-3 py-2 font-mono text-[12px] leading-5 text-fg">
              {lineText}
              {'\n'}
              <span className="text-danger">{' '.repeat(Math.max(0, error.column - 1))}^</span>
            </pre>
          )}
          {error.detail && <p className="mt-2 text-[12.5px] text-muted">Detail: {error.detail}</p>}
          {error.hint && <p className="mt-1 text-[12.5px] text-muted">PostgreSQL hint: {error.hint}</p>}
          {tip && (
            <p className="mt-3 flex items-start gap-2 border-t border-danger/20 pt-3 text-[13px] text-fg">
              <Lightbulb size={14} className="mt-0.5 shrink-0 text-warning" aria-hidden />
              <span>{tip}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
