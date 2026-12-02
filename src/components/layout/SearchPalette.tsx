import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Columns3, Dumbbell, FileText, Hash, LayoutGrid, Search, Table2 } from 'lucide-react'
import { search, type SearchKind } from '../../lib/search'
import { cn } from '../../lib/cn'
import { Kbd } from '../ui/Card'

const ICONS: Record<SearchKind, typeof BookOpen> = {
  page: LayoutGrid,
  lesson: BookOpen,
  topic: Hash,
  exercise: Dumbbell,
  table: Table2,
  column: Columns3,
}

const SUGGESTIONS = ['left join', 'union all', 'not exists', 'correlated', 'having', 'self join', 'customers', 'coalesce']

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const results = useMemo(() => search(q), [q])

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      setQ('')
      setActive(0)
      setTimeout(() => input.current?.focus(), 0)
    }
    if (!open && el.open) el.close()
  }, [open])

  useEffect(() => setActive(0), [q])

  const go = (href: string) => {
    onClose()
    navigate(href)
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="mx-auto mt-[12vh] w-[calc(100%-2rem)] max-w-xl rounded-xl border border-line-strong bg-raised p-0 text-fg shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-[2px]"
      aria-label="Search QueryLab"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={17} className="text-subtle" aria-hidden />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(results.length - 1, a + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(0, a - 1))
            } else if (e.key === 'Enter' && results[active]) {
              e.preventDefault()
              go(results[active].href)
            }
          }}
          placeholder="Search lessons, topics, exercises, tables, columns…"
          className="h-13 w-full bg-transparent text-[15px] text-fg placeholder:text-subtle focus:outline-none"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
          aria-activedescendant={results[active] ? `search-item-${active}` : undefined}
          aria-label="Search"
        />
        <Kbd>Esc</Kbd>
      </div>
      <div className="max-h-[55vh] overflow-y-auto p-2">
        {!q && (
          <div className="px-2 py-3">
            <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-subtle">Try</div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => setQ(s)} className="rounded-md border border-line bg-surface-2 px-2 py-1 font-mono text-[12px] text-muted hover:border-line-strong hover:text-fg">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {q && results.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">No matches for “{q}”.</p>}
        <ul id="search-results" role="listbox" aria-label="Search results">
          {results.map((r, i) => {
            const Icon = ICONS[r.kind] ?? FileText
            return (
              <li key={r.kind + r.href + r.title} id={`search-item-${i}`} role="option" aria-selected={i === active}>
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r.href)}
                  className={cn('flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left', i === active ? 'bg-hover' : '')}
                >
                  <Icon size={16} className={cn('mt-0.5 shrink-0', i === active ? 'text-accent' : 'text-subtle')} aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium text-fg">{r.title}</span>
                    <span className="block truncate text-[12px] text-subtle">{r.subtitle}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </dialog>
  )
}
