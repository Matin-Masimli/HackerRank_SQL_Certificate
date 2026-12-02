import { useMemo, useState } from 'react'
import type { SchemaInfo } from '../../db/introspection'
import { cn } from '../../lib/cn'

/** Hand-placed layout for the nine querylab_db tables. */
const LAYOUT: Record<string, { x: number; y: number }> = {
  customers: { x: 30, y: 30 },
  orders: { x: 335, y: 30 },
  order_items: { x: 640, y: 30 },
  products: { x: 945, y: 30 },
  employees: { x: 30, y: 330 },
  payments: { x: 335, y: 330 },
  returns: { x: 640, y: 330 },
  categories: { x: 945, y: 330 },
  departments: { x: 30, y: 590 },
}
const W = 244
const HEAD = 34
const ROW = 22
const VIEW_W = 1220
const VIEW_H = 760

type Box = { name: string; x: number; y: number; h: number; cols: { name: string; type: string; pk: boolean; fk: boolean }[] }

export function ErDiagram({ schema, selected, onSelect }: { schema: SchemaInfo; selected?: string | null; onSelect?: (table: string) => void }) {
  const [hover, setHover] = useState<string | null>(null)
  const focus = hover ?? selected ?? null

  const boxes = useMemo(() => {
    const map: Record<string, Box> = {}
    for (const t of schema.tables) {
      const pos = LAYOUT[t.name]
      if (!pos) continue
      map[t.name] = {
        name: t.name,
        ...pos,
        h: HEAD + t.columns.length * ROW + 8,
        cols: t.columns.map((c) => ({
          name: c.name,
          type: c.dataType.replace('character varying', 'varchar').replace('numeric', 'num'),
          pk: c.isPrimaryKey,
          fk: !!c.references,
        })),
      }
    }
    return map
  }, [schema])

  const rels = schema.relationships.filter((r) => boxes[r.fromTable] && boxes[r.toTable])

  const anchorY = (b: Box, col: string) => {
    const i = b.cols.findIndex((c) => c.name === col)
    return b.y + HEAD + Math.max(0, i) * ROW + ROW / 2 + 2
  }

  const path = (r: (typeof rels)[number]) => {
    const a = boxes[r.fromTable]
    const b = boxes[r.toTable]
    const ay = anchorY(a, r.fromColumn)
    const by = anchorY(b, r.toColumn)
    if (a === b) {
      // self reference: loop on the right side
      const x = a.x + W
      return { d: `M ${x} ${ay} h 26 V ${by} h -26`, end: { x, y: by }, start: { x, y: ay } }
    }
    if (Math.abs(a.x - b.x) < 5) {
      // same column: route on the left side
      const x = a.x
      return { d: `M ${x} ${ay} h -18 V ${by} h 18`, end: { x, y: by }, start: { x, y: ay } }
    }
    const fromRight = a.x < b.x
    const ax = fromRight ? a.x + W : a.x
    const bx = fromRight ? b.x : b.x + W
    const mid = (ax + bx) / 2 + (fromRight ? 0 : 0)
    return { d: `M ${ax} ${ay} H ${mid} V ${by} H ${bx}`, end: { x: bx, y: by }, start: { x: ax, y: ay } }
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="block min-w-[880px]"
        role="img"
        aria-labelledby="er-title er-desc"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        <title id="er-title">Entity relationship diagram of querylab_db</title>
        <desc id="er-desc">
          {rels.map((r) => `${r.fromTable}.${r.fromColumn} references ${r.toTable}.${r.toColumn}`).join('. ')}
        </desc>
        <defs>
          <pattern id="er-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="var(--ql-border)" />
          </pattern>
          {(['muted', 'accent'] as const).map((tone) => (
            <g key={tone}>
              <marker id={`one-${tone}`} viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
                <path d="M 3 1 V 11 M 7 1 V 11" stroke={tone === 'accent' ? 'var(--ql-accent)' : 'var(--ql-subtle)'} strokeWidth="1.5" fill="none" />
              </marker>
              <marker id={`many-${tone}`} viewBox="0 0 14 14" refX="1" refY="7" markerWidth="14" markerHeight="14" orient="auto-start-reverse">
                <path d="M 13 7 L 1 1 M 13 7 L 1 13 M 13 7 H 1" stroke={tone === 'accent' ? 'var(--ql-accent)' : 'var(--ql-subtle)'} strokeWidth="1.5" fill="none" />
              </marker>
            </g>
          ))}
        </defs>
        <rect width={VIEW_W} height={VIEW_H} fill="url(#er-grid)" />

        {rels.map((r) => {
          const active = focus && (r.fromTable === focus || r.toTable === focus)
          const { d } = path(r)
          const tone = active ? 'accent' : 'muted'
          return (
            <path
              key={r.constraint + r.fromColumn}
              d={d}
              fill="none"
              stroke={active ? 'var(--ql-accent)' : 'var(--ql-border-strong)'}
              strokeWidth={active ? 2 : 1.4}
              markerStart={`url(#many-${tone})`}
              markerEnd={`url(#one-${tone})`}
              opacity={focus && !active ? 0.35 : 1}
            />
          )
        })}

        {Object.values(boxes).map((b) => {
          const isFocus = focus === b.name
          const related = focus ? rels.some((r) => (r.fromTable === focus && r.toTable === b.name) || (r.toTable === focus && r.fromTable === b.name)) : false
          const dim = focus && !isFocus && !related
          return (
            <g
              key={b.name}
              transform={`translate(${b.x} ${b.y})`}
              opacity={dim ? 0.45 : 1}
              onMouseEnter={() => setHover(b.name)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect?.(b.name)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect?.(b.name)}
              tabIndex={0}
              role="button"
              aria-label={`Table ${b.name}, ${b.cols.length} columns. Open details.`}
              className={cn('cursor-pointer outline-none')}
              style={{ transition: 'opacity 150ms' }}
            >
              <rect
                width={W}
                height={b.h}
                rx={10}
                fill="var(--ql-surface-2)"
                stroke={isFocus ? 'var(--ql-accent)' : related ? 'var(--ql-accent-line)' : 'var(--ql-border-strong)'}
                strokeWidth={isFocus ? 2 : 1}
              />
              <path d={`M 0 10 a 10 10 0 0 1 10 -10 h ${W - 20} a 10 10 0 0 1 10 10 v ${HEAD - 10} h -${W} z`} fill={isFocus ? 'var(--ql-accent-soft)' : 'var(--ql-raised)'} />
              <line x1={0} x2={W} y1={HEAD} y2={HEAD} stroke="var(--ql-border)" />
              <text x={12} y={22} fontSize={13} fontWeight={600} fill="var(--ql-fg)">
                {b.name}
              </text>
              {b.cols.map((c, i) => (
                <g key={c.name} transform={`translate(0 ${HEAD + i * ROW + 4})`}>
                  <text x={12} y={14} fontSize={10} fill={c.pk ? 'var(--ql-warning)' : c.fk ? 'var(--ql-info)' : 'var(--ql-subtle)'} fontWeight={600}>
                    {c.pk ? 'PK' : c.fk ? 'FK' : ''}
                  </text>
                  <text x={34} y={14} fontSize={11.5} fill={c.pk || c.fk ? 'var(--ql-fg)' : 'var(--ql-muted)'}>
                    {c.name}
                  </text>
                  <text x={W - 10} y={14} fontSize={10} textAnchor="end" fill="var(--ql-subtle)">
                    {c.type.length > 14 ? c.type.slice(0, 13) + '…' : c.type}
                  </text>
                </g>
              ))}
            </g>
          )
        })}
      </svg>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-4 py-2.5 text-[12px] text-subtle">
        <span>
          <span className="font-mono font-semibold text-warning">PK</span> primary key
        </span>
        <span>
          <span className="font-mono font-semibold text-info">FK</span> foreign key
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="34" height="12" aria-hidden>
            <path d="M 12 6 L 1 1 M 12 6 L 1 11 M 12 6 H 1 M 12 6 H 26 M 27 1 V 11 M 31 1 V 11" stroke="var(--ql-subtle)" strokeWidth="1.4" fill="none" />
          </svg>
          many → one
        </span>
        <span>Hover or select a table to highlight its relationships.</span>
      </div>
    </div>
  )
}
