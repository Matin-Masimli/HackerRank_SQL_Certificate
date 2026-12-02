import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { classHighlighter, highlightCode } from '@lezer/highlight'
import { PostgreSQL } from '@codemirror/lang-sql'
import { cn } from '../../lib/cn'

const parser = PostgreSQL.language.parser

type Span = { text: string; cls: string }

function highlight(code: string): Span[][] {
  const lines: Span[][] = [[]]
  highlightCode(
    code,
    parser.parse(code),
    classHighlighter,
    (text, classes) => lines[lines.length - 1].push({ text, cls: classes }),
    () => lines.push([]),
  )
  return lines
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function CopyButton({ text, label = 'Copy SQL', className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true)
          setTimeout(() => setDone(false), 1400)
        }
      }}
      className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-subtle transition-colors hover:bg-hover hover:text-fg', className)}
      aria-label={label}
      title={label}
    >
      {done ? <Check size={13} className="text-success" /> : <Copy size={13} />}
      <span className="hidden sm:inline">{done ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

/** Read-only, syntax highlighted SQL. */
export function SqlCode({
  sql,
  caption,
  className,
  lineNumbers = true,
  actions,
  tone = 'default',
}: {
  sql: string
  caption?: string
  className?: string
  lineNumbers?: boolean
  actions?: React.ReactNode
  tone?: 'default' | 'wrong' | 'right'
}) {
  const code = sql.replace(/\s+$/, '')
  const lines = useMemo(() => highlight(code), [code])
  return (
    <figure
      className={cn(
        'group overflow-hidden rounded-lg border bg-surface-2',
        tone === 'wrong' ? 'border-danger/35' : tone === 'right' ? 'border-success/35' : 'border-line',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-1.5">
        <figcaption className="truncate text-[12px] font-medium text-subtle">{caption ?? 'SQL'}</figcaption>
        <div className="flex items-center gap-1">
          {actions}
          <CopyButton text={code} />
        </div>
      </div>
      <pre className="overflow-x-auto py-3 text-[13px] leading-[1.7]">
        <code className="block min-w-max font-mono">
          {lines.map((line, i) => (
            <span key={i} className="flex">
              {lineNumbers && (
                <span className="w-10 shrink-0 select-none pr-3 text-right text-subtle/70" aria-hidden>
                  {i + 1}
                </span>
              )}
              <span className={cn('pr-4', !lineNumbers && 'pl-4')}>
                {line.length === 0 ? '\u00a0' : line.map((s, j) => (s.cls ? <span key={j} className={s.cls}>{s.text}</span> : s.text))}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  )
}
