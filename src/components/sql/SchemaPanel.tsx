import { useMemo, useState } from 'react'
import { ChevronRight, KeyRound, Link2, Search } from 'lucide-react'
import { useSchema } from '../../hooks/useDb'
import type { DbTarget } from '../../db/protocol'
import { TABLE_DOC_BY_NAME } from '../../content/tableDocs'
import { cn } from '../../lib/cn'

/** Compact live schema browser. Clicking a column or table inserts its name into the editor. */
export function SchemaPanel({
  target = 'reference',
  highlight = [],
  onInsert,
  compact,
}: {
  target?: DbTarget
  highlight?: string[]
  onInsert?: (text: string) => void
  compact?: boolean
}) {
  const { schema, error, loading } = useSchema(target)
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(highlight.map((t) => [t, true])))

  const tables = useMemo(() => {
    if (!schema) return []
    const f = filter.toLowerCase().trim()
    const list = schema.tables.filter((t) => !f || t.name.includes(f) || t.columns.some((c) => c.name.includes(f)))
    return list.sort((a, b) => Number(highlight.includes(b.name)) - Number(highlight.includes(a.name)))
  }, [schema, filter, highlight])

  if (error) return <p className="p-3 text-[13px] text-danger">Could not read the schema: {error}</p>
  if (loading) {
    return (
      <div className="space-y-2 p-1" aria-busy="true" aria-label="Loading schema">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-7 rounded-md bg-surface-2 animate-soft-pulse" />
        ))}
      </div>
    )
  }
  return (
    <div className="text-[13px]">
      {!compact && (
        <label className="relative mb-2 block">
          <span className="sr-only">Filter tables and columns</span>
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter tables or columns"
            className="h-8 w-full rounded-md border border-line bg-surface-2 pl-8 pr-2 text-[13px] text-fg placeholder:text-subtle focus:border-accent-line focus:outline-none"
          />
        </label>
      )}
      <ul className="space-y-0.5">
        {tables.map((t) => {
          const isOpen = open[t.name] || (!!filter && t.columns.some((c) => c.name.includes(filter.toLowerCase())))
          const relevant = highlight.includes(t.name)
          return (
            <li key={t.name}>
              <div className="flex items-center">
                <button
                  className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 text-left hover:bg-hover"
                  onClick={() => setOpen((o) => ({ ...o, [t.name]: !isOpen }))}
                  aria-expanded={isOpen}
                >
                  <ChevronRight size={13} className={cn('shrink-0 text-subtle transition-transform', isOpen && 'rotate-90')} aria-hidden />
                  <span className={cn('truncate font-mono text-[12.5px]', relevant ? 'font-semibold text-accent' : 'text-fg')}>{t.name}</span>
                  {t.kind === 'view' && <span className="rounded bg-info-soft px-1 text-[10px] text-info">view</span>}
                  <span className="ml-auto shrink-0 text-[11px] tabular-nums text-subtle">{t.rowCount >= 0 ? t.rowCount.toLocaleString() : ''}</span>
                </button>
                {onInsert && (
                  <button
                    onClick={() => onInsert(t.name)}
                    className="ml-0.5 rounded px-1.5 py-0.5 text-[11px] text-subtle hover:bg-hover hover:text-accent"
                    title={`Insert ${t.name}`}
                    aria-label={`Insert table name ${t.name} into the editor`}
                  >
                    +
                  </button>
                )}
              </div>
              {isOpen && (
                <ul className="mb-1 ml-[18px] border-l border-line pl-2">
                  {t.columns.map((c) => (
                    <li key={c.name}>
                      <button
                        className="group flex w-full items-center gap-1.5 rounded px-1.5 py-[3px] text-left hover:bg-hover disabled:cursor-default"
                        onClick={() => onInsert?.(c.name)}
                        disabled={!onInsert}
                        title={TABLE_DOC_BY_NAME[t.name]?.columns[c.name] ?? c.dataType}
                      >
                        {c.isPrimaryKey ? (
                          <KeyRound size={11} className="shrink-0 text-warning" aria-label="Primary key" />
                        ) : c.references ? (
                          <Link2 size={11} className="shrink-0 text-info" aria-label={`Foreign key to ${c.references.table}`} />
                        ) : (
                          <span className="w-[11px] shrink-0" />
                        )}
                        <span className="truncate font-mono text-[12px] text-muted group-hover:text-fg">{c.name}</span>
                        <span className="ml-auto shrink-0 font-mono text-[10.5px] text-subtle">
                          {c.dataType.replace('character varying', 'varchar').replace(/\(.*\)/, '')}
                          {c.nullable ? '' : ' ·nn'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-3 px-1.5 text-[11px] leading-relaxed text-subtle">
        <KeyRound size={10} className="inline text-warning" aria-hidden /> primary key · <Link2 size={10} className="inline text-info" aria-hidden /> foreign key · nn = NOT NULL
      </p>
    </div>
  )
}
