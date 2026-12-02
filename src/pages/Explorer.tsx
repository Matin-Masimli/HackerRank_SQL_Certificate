import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Download, KeyRound, Link2, Network, Search, Table2 } from 'lucide-react'
import { PageHeader, Card, EmptyState } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Tabs } from '../components/ui/Tabs'
import { ErDiagram } from '../components/er/ErDiagram'
import { ResultTable } from '../components/sql/ResultTable'
import { useDbStatus, useSchema } from '../hooks/useDb'
import { dbClient } from '../db/client'
import { TABLE_DOC_BY_NAME, RELATIONSHIP_NOTES } from '../content/tableDocs'
import type { TableInfo } from '../db/introspection'
import type { ResultSet } from '../engine/types'
import { downloadSchemaSql, downloadSeedSql } from '../lib/downloads'
import { cn } from '../lib/cn'
import { PageSpinner } from '../components/ui/PageSpinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { SqlCode } from '../components/sql/SqlCode'

type View = 'tables' | 'diagram' | 'relationships'

export default function Explorer() {
  useDocumentTitle('Database Explorer')
  const { table: tableParam } = useParams()
  const navigate = useNavigate()
  const { schema, error } = useSchema('practice')
  const [view, setView] = useState<View>(tableParam ? 'tables' : 'diagram')
  const [filter, setFilter] = useState('')

  useEffect(() => {
    if (tableParam) setView('tables')
  }, [tableParam])

  const tables = useMemo(() => {
    if (!schema) return []
    const f = filter.toLowerCase().trim()
    return schema.tables.filter(
      (t) =>
        !f ||
        t.name.includes(f) ||
        t.columns.some((c) => c.name.includes(f) || (TABLE_DOC_BY_NAME[t.name]?.columns[c.name] ?? '').toLowerCase().includes(f)),
    )
  }, [schema, filter])

  const selected = schema?.tables.find((t) => t.name === tableParam) ?? (view === 'tables' ? tables[0] : undefined)

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="querylab_db"
        title="Database Explorer"
        description="Every table, column, key and relationship below is read live from the PostgreSQL catalog of your practice database."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={<Download size={14} />} onClick={downloadSchemaSql}>
              schema.sql
            </Button>
            <Button variant="secondary" size="sm" icon={<Download size={14} />} onClick={downloadSeedSql}>
              seed.sql
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          label="Explorer view"
          value={view}
          onChange={(v) => {
            setView(v)
            if (v !== 'tables') navigate('/explorer', { replace: true })
          }}
          items={[
            { id: 'diagram', label: <><Network size={14} aria-hidden /> ER diagram</> },
            { id: 'tables', label: <><Table2 size={14} aria-hidden /> Tables</> },
            { id: 'relationships', label: <><Link2 size={14} aria-hidden /> Relationships</> },
          ]}
        />
        {schema && (
          <p className="text-[12.5px] text-subtle">
            {schema.tables.filter((t) => t.kind === 'table').length} tables · {schema.tables.filter((t) => t.kind === 'view').length} views ·{' '}
            {schema.relationships.length} foreign keys
          </p>
        )}
      </div>

      {error && <p className="text-danger">Could not read the schema: {error}</p>}
      {!schema && !error && <PageSpinner label="Reading the schema from PostgreSQL…" />}

      {schema && view === 'diagram' && (
        <div role="tabpanel" id="panel-diagram" aria-labelledby="tab-diagram">
          <ErDiagram schema={schema} onSelect={(t) => navigate(`/explorer/${t}`)} />
          {schema.tables.some((t) => !TABLE_DOC_BY_NAME[t.name]) && (
            <p className="mt-3 text-[12.5px] text-subtle">
              Tables and views you created yourself are listed in the Tables view; the diagram shows the original nine tables.
            </p>
          )}
        </div>
      )}

      {schema && view === 'relationships' && <Relationships schemaRels={schema.relationships} />}

      {schema && view === 'tables' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)]" role="tabpanel" id="panel-tables" aria-labelledby="tab-tables">
          <Card className="h-fit p-3 lg:sticky lg:top-20">
            <label className="relative mb-2 block">
              <span className="sr-only">Search tables and columns</span>
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search tables and columns"
                className="h-9 w-full rounded-md border border-line bg-surface-2 pl-8 pr-2 text-[13px] placeholder:text-subtle focus:border-accent-line focus:outline-none"
              />
            </label>
            <ul className="space-y-0.5" aria-label="Tables">
              {tables.map((t) => {
                const matchCols = filter ? t.columns.filter((c) => c.name.includes(filter.toLowerCase())).map((c) => c.name) : []
                return (
                  <li key={t.name}>
                    <Link
                      to={`/explorer/${t.name}`}
                      className={cn(
                        'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px]',
                        selected?.name === t.name ? 'bg-accent-soft text-fg' : 'text-muted hover:bg-hover hover:text-fg',
                      )}
                      aria-current={selected?.name === t.name ? 'page' : undefined}
                    >
                      <Table2 size={14} className={selected?.name === t.name ? 'text-accent' : 'text-subtle'} aria-hidden />
                      <span className="truncate font-mono">{t.name}</span>
                      {t.kind === 'view' && <Badge tone="info">view</Badge>}
                      <span className="ml-auto text-[11px] tabular-nums text-subtle">{t.rowCount.toLocaleString()}</span>
                    </Link>
                    {matchCols.length > 0 && <div className="ml-8 truncate pb-1 font-mono text-[11px] text-accent">{matchCols.join(', ')}</div>}
                  </li>
                )
              })}
              {tables.length === 0 && <li className="px-2 py-3 text-[13px] text-subtle">No table or column matches “{filter}”.</li>}
            </ul>
          </Card>
          {selected ? <TableDetails table={selected} /> : <EmptyState title="Select a table" />}
        </div>
      )}
    </div>
  )
}

function TableDetails({ table }: { table: TableInfo }) {
  const doc = TABLE_DOC_BY_NAME[table.name]
  const status = useDbStatus()
  const [preview, setPreview] = useState<ResultSet | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setPreview(null)
    setPreviewError(null)
    dbClient
      .preview(table.name, 50)
      .then((r) => {
        if (!alive) return
        const cols = table.columns
        setPreview({
          columns: r.columns.map((name) => {
            const c = cols.find((x) => x.name === name)
            const t = c?.dataType ?? ''
            const typeId = /integer|bigint|smallint/.test(t) ? 23 : /numeric/.test(t) ? 1700 : 25
            return { name, typeId, typeName: t.replace('character varying', 'varchar') }
          }),
          rows: r.rows,
          rowCount: r.rows.length,
          truncated: false,
        })
      })
      .catch((e: Error) => alive && setPreviewError(e.message))
    return () => {
      alive = false
    }
  }, [table.name, table.columns, status.schemaVersion])

  return (
    <div className="min-w-0 space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-mono text-lg font-semibold">{table.name}</h2>
          <Badge tone={table.kind === 'view' ? 'info' : 'neutral'}>{table.kind}</Badge>
          <Badge>{table.rowCount.toLocaleString()} rows</Badge>
          <Link to="/playground" className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
            Query it in the playground <ArrowRight size={13} aria-hidden />
          </Link>
        </div>
        {doc ? (
          <div className="mt-3 space-y-2 text-[14px] text-muted">
            <p>{doc.description}</p>
            <p>
              <span className="font-medium text-fg">Grain:</span> {doc.grain}
            </p>
            {doc.notes && (
              <ul className="list-disc space-y-1 pl-5 text-[13.5px]">
                {doc.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <p className="mt-3 text-[14px] text-muted">You created this {table.kind} in your practice database.</p>
        )}
        {table.viewDefinition && <SqlCode className="mt-4" sql={table.viewDefinition} caption="View definition (from pg_get_viewdef)" />}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-line px-5 py-3">
          <h3 className="text-[14px] font-semibold">Columns</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-surface-2 text-[12px] text-subtle">
              <tr>
                <th scope="col" className="px-5 py-2 font-medium">Column</th>
                <th scope="col" className="px-3 py-2 font-medium">Type</th>
                <th scope="col" className="px-3 py-2 font-medium">Null?</th>
                <th scope="col" className="px-3 py-2 font-medium">Key</th>
                <th scope="col" className="px-3 py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody>
              {table.columns.map((c) => (
                <tr key={c.name} className="border-t border-line align-top">
                  <td className="whitespace-nowrap px-5 py-2 font-mono font-medium text-fg">{c.name}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[12px] text-muted">{c.dataType}</td>
                  <td className="px-3 py-2 text-muted">{c.nullable ? 'NULL' : 'NOT NULL'}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-col gap-1">
                      {c.isPrimaryKey && (
                        <Badge tone="warning">
                          <KeyRound size={11} aria-hidden /> PK
                        </Badge>
                      )}
                      {c.isUnique && <Badge>UNIQUE</Badge>}
                      {c.references && (
                        <Link to={`/explorer/${c.references.table}`} className="w-fit">
                          <Badge tone="info">
                            <Link2 size={11} aria-hidden /> {c.references.table}.{c.references.column}
                          </Badge>
                        </Link>
                      )}
                    </div>
                  </td>
                  <td className="min-w-[220px] px-3 py-2 text-muted">
                    {doc?.columns[c.name] ?? ''}
                    {c.defaultValue && <div className="mt-0.5 font-mono text-[11.5px] text-subtle">default {c.defaultValue}</div>}
                    {c.checks.map((ch) => (
                      <div key={ch} className="mt-0.5 font-mono text-[11.5px] text-subtle">
                        {ch}
                      </div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {table.indexes.length > 0 && (
          <div className="border-t border-line px-5 py-3">
            <h4 className="mb-1.5 text-[12.5px] font-semibold text-muted">Indexes</h4>
            <ul className="space-y-1">
              {table.indexes.map((i) => (
                <li key={i.name} className="break-all font-mono text-[12px] text-subtle">
                  {i.definition}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <section aria-labelledby="preview-heading">
        <div className="mb-2 flex items-baseline justify-between">
          <h3 id="preview-heading" className="text-[14px] font-semibold">
            Data preview
          </h3>
          <span className="font-mono text-[12px] text-subtle">SELECT * FROM {table.name} LIMIT 50</span>
        </div>
        {previewError && <p className="text-[13px] text-danger">{previewError}</p>}
        {!preview && !previewError && <div className="h-40 rounded-lg bg-surface-2 animate-soft-pulse" />}
        {preview && <ResultTable result={preview} maxHeight={460} caption={`First rows of ${table.name}`} />}
      </section>
    </div>
  )
}

function Relationships({ schemaRels }: { schemaRels: { constraint: string; fromTable: string; fromColumn: string; toTable: string; toColumn: string }[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2" role="tabpanel" id="panel-relationships" aria-labelledby="tab-relationships">
      <Card className="p-5">
        <h2 className="text-[15px] font-semibold">How the tables connect</h2>
        <p className="mt-1 text-[13.5px] text-muted">Read each line as “many rows on the left point to one row on the right”.</p>
        <ul className="mt-4 divide-y divide-line">
          {RELATIONSHIP_NOTES.map((r) => (
            <li key={r.from} className="py-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[13px]">
                <span className="text-fg">{r.from}</span>
                <ArrowRight size={13} className="text-subtle" aria-hidden />
                <span className="text-fg">{r.to}</span>
                <Badge tone="accent">{r.kind}</Badge>
              </div>
              <p className="mt-1 text-[13.5px] text-muted">{r.text}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="h-fit p-5">
        <h2 className="text-[15px] font-semibold">Foreign key constraints (live)</h2>
        <p className="mt-1 text-[13.5px] text-muted">Read from pg_constraint in your practice database.</p>
        <ul className="mt-4 space-y-2">
          {schemaRels.map((r) => (
            <li key={r.constraint + r.fromColumn} className="rounded-md border border-line bg-surface-2 px-3 py-2 font-mono text-[12.5px]">
              <div className="text-subtle">{r.constraint}</div>
              <div className="text-fg">
                {r.fromTable}.{r.fromColumn} → {r.toTable}.{r.toColumn}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
