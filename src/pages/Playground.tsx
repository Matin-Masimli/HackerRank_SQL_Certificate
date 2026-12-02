import { useCallback, useRef, useState } from 'react'
import { AlertTriangle, DatabaseBackup, HardDrive, Sparkles } from 'lucide-react'
import { SqlEditor, type SqlEditorHandle } from '../components/sql/SqlEditor'
import { EditorToolbar } from '../components/sql/EditorToolbar'
import { RunResult, type RunState } from '../components/sql/RunResult'
import { SchemaPanel } from '../components/sql/SchemaPanel'
import { SplitPane } from '../components/sql/SplitPane'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/Dialog'
import { Tabs } from '../components/ui/Tabs'
import { dbClient } from '../db/client'
import { useDbStatus } from '../hooks/useDb'
import { useEditorSchema } from '../hooks/useEditorSchema'
import { progress, useProgress } from '../progress/store'
import { useSettings } from '../progress/settings'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const DEFAULT_SQL = `-- Welcome to the QueryLab playground.
-- This is a real PostgreSQL database running in your browser.
-- Press Ctrl+Enter (Cmd+Enter on Mac) to run.

SELECT c.first_name, c.last_name, COUNT(o.order_id) AS orders
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.first_name, c.last_name
ORDER BY orders DESC, c.last_name
LIMIT 10;
`

const SAMPLES: { title: string; sql: string }[] = [
  { title: 'Orders with customer names (INNER JOIN)', sql: `SELECT o.order_id, o.order_date, c.first_name, c.last_name\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nORDER BY o.order_id\nLIMIT 20;` },
  { title: 'Customers who never ordered (LEFT JOIN)', sql: `SELECT c.customer_id, c.first_name, c.last_name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.order_id IS NULL\nORDER BY c.customer_id;` },
  { title: 'Employees and their managers (SELF JOIN)', sql: `SELECT e.first_name || ' ' || e.last_name AS employee,\n       m.first_name || ' ' || m.last_name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.employee_id = e.manager_id\nORDER BY e.employee_id;` },
  { title: 'All cities we know (UNION)', sql: `SELECT city FROM customers WHERE city IS NOT NULL\nUNION\nSELECT shipping_city FROM orders WHERE shipping_city IS NOT NULL\nORDER BY city;` },
  { title: 'Products above their category average (correlated subquery)', sql: `SELECT p.product_name, p.unit_price, p.category_id\nFROM products p\nWHERE p.unit_price > (\n  SELECT AVG(p2.unit_price) FROM products p2\n  WHERE p2.category_id = p.category_id\n)\nORDER BY p.category_id, p.unit_price DESC;` },
  { title: 'Revenue per month (GROUP BY)', sql: `SELECT DATE_TRUNC('month', o.order_date)::date AS month,\n       ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage / 100)), 2) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.order_status <> 'cancelled'\nGROUP BY 1\nORDER BY 1;` },
  { title: 'Create a view, then query it', sql: `CREATE OR REPLACE VIEW customer_order_counts AS\nSELECT customer_id, COUNT(*) AS order_count\nFROM orders\nGROUP BY customer_id;\n\nSELECT * FROM customer_order_counts ORDER BY order_count DESC LIMIT 5;` },
]

export default function Playground() {
  useDocumentTitle('SQL Playground')
  const p = useProgress()
  const settings = useSettings()
  const status = useDbStatus()
  const schema = useEditorSchema('practice')
  const [sql, setSql] = useState(p.playgroundSql ?? DEFAULT_SQL)
  const [run, setRun] = useState<RunState>({ status: 'idle' })
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [leftTab, setLeftTab] = useState<'schema' | 'samples'>('schema')
  const editor = useRef<SqlEditorHandle>(null)

  const onChange = (v: string) => {
    setSql(v)
    progress.setPlaygroundSql(v)
  }

  const execute = useCallback(async () => {
    const text = editor.current?.getSelectionOrAll() ?? sql
    setRun({ status: 'running' })
    const outcome = await dbClient.runPractice(text)
    setRun({ status: 'done', outcome, sql: text })
  }, [sql])

  const resetDb = async () => {
    setResetting(true)
    try {
      await dbClient.resetPractice()
      setRun({ status: 'idle' })
    } finally {
      setResetting(false)
    }
  }

  const left = (
    <Card className="flex h-full flex-col overflow-hidden lg:mr-1">
      <div className="border-b border-line px-3 py-2">
        <Tabs
          label="Playground side panel"
          size="sm"
          value={leftTab}
          onChange={setLeftTab}
          items={[
            { id: 'schema', label: 'Schema' },
            { id: 'samples', label: 'Sample queries' },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3" role="tabpanel" id={`panel-${leftTab}`} aria-labelledby={`tab-${leftTab}`}>
        {leftTab === 'schema' ? (
          <SchemaPanel target="practice" onInsert={(t) => editor.current?.insert(t)} />
        ) : (
          <ul className="space-y-1.5">
            {SAMPLES.map((s) => (
              <li key={s.title}>
                <button
                  onClick={() => {
                    onChange(s.sql)
                    setRun({ status: 'idle' })
                  }}
                  className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-left text-[13px] text-muted transition-colors hover:border-accent-line hover:text-fg"
                >
                  <Sparkles size={13} className="mr-1.5 inline text-accent" aria-hidden />
                  {s.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )

  const right = (
    <div className="flex min-h-0 flex-col gap-4 lg:ml-1">
      <Card className="overflow-hidden">
        <EditorToolbar
          sql={sql}
          onRun={execute}
          running={run.status === 'running'}
          onReset={() => onChange(DEFAULT_SQL)}
          title={<span className="font-mono">querylab_db</span>}
        />
        <SqlEditor
          ref={editor}
          value={sql}
          onChange={onChange}
          onRun={execute}
          schema={schema}
          fontSize={settings.editorFontSize}
          minHeight={240}
          className="max-h-[46vh]"
          ariaLabel="Playground SQL editor"
          autoFocus
        />
      </Card>
      <RunResult state={run} maxHeight="52vh" idleText="Write any SQL and press Run. Select part of the text to run only that part." />
    </div>
  )

  return (
    <div className="flex flex-col px-4 py-5 sm:px-6 lg:h-[calc(100dvh-3.5rem)] lg:px-8">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">SQL Playground</h1>
          <p className="text-[13.5px] text-muted">
            Free practice on your own copy of <span className="font-mono text-fg">querylab_db</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1 text-[12px] text-muted">
            <HardDrive size={13} aria-hidden />
            {status.info?.persistence === 'indexeddb' ? 'Changes are saved in this browser' : status.info ? 'Changes are kept until you close the tab' : 'Starting…'}
          </span>
          <Button variant="outline" size="sm" icon={<DatabaseBackup size={14} />} onClick={() => setConfirmReset(true)} loading={resetting}>
            Restore original data
          </Button>
        </div>
      </div>
      <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-[13px] text-fg">
        <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warning" aria-hidden />
        <p>
          INSERT, UPDATE, DELETE and DDL here change your saved practice database and the Database Explorer. Lessons, exercises and the mock exam
          always use a separate clean copy, so they are not affected. Use <strong>Restore original data</strong> to undo everything.
          {status.info?.seedOutdated && ' A newer version of the dataset is available: restore to update it.'}
          {status.info?.persistenceNote && ` ${status.info.persistenceNote}`}
        </p>
      </div>
      <div className="min-h-0 flex-1">
        <SplitPane storageKey="playground" initial={0.28} min={0.2} max={0.45} left={left} right={right} />
      </div>
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDb}
        title="Restore the original dataset?"
        description="All your changes to the practice database are removed: edited rows, new tables, views and indexes. Your learning progress is not affected."
        confirmLabel="Restore data"
        danger
      />
    </div>
  )
}
