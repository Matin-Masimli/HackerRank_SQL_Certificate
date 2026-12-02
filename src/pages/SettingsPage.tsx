import { useState } from 'react'
import { DatabaseBackup, Download, ExternalLink, Monitor, Moon, RotateCcw, Sun } from 'lucide-react'
import { PageHeader, Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/Dialog'
import { updateSettings, useSettings, type ThemeSetting } from '../progress/settings'
import { progress, useProgress } from '../progress/store'
import { useDbStatus } from '../hooks/useDb'
import { dbClient } from '../db/client'
import { downloadSchemaSql, downloadSeedSql, downloadText } from '../lib/downloads'
import { REFERENCES } from '../content/references'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { cn } from '../lib/cn'

export default function SettingsPage() {
  useDocumentTitle('Settings')
  const settings = useSettings()
  const p = useProgress()
  const db = useDbStatus()
  const [name, setName] = useState(p.profileName)
  const [confirm, setConfirm] = useState<'db' | 'progress' | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const themes: { id: ThemeSetting; label: string; icon: typeof Moon }[] = [
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'system', label: 'System', icon: Monitor },
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title="Settings" description="Everything is stored locally in this browser. QueryLab has no account and sends nothing to a server." />
      {message && (
        <div className="mb-4 rounded-lg border border-success/35 bg-success-soft px-4 py-2.5 text-[13.5px]" role="status">
          {message}
        </div>
      )}
      <div className="space-y-5">
        <Card>
          <CardHeader title="Profile" description="Shown on the dashboard and in the top bar." />
          <form
            className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault()
              progress.setProfileName(name)
              setMessage('Profile name saved.')
            }}
          >
            <label className="flex-1">
              <span className="mb-1 block text-[13px] font-medium">Display name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                className="h-9 w-full rounded-lg border border-line bg-surface-2 px-3 text-[14px] focus:border-accent-line focus:outline-none"
              />
            </label>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Appearance and editor" />
          <div className="space-y-5 p-5">
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium">Theme</legend>
              <div className="flex flex-wrap gap-2">
                {themes.map((t) => (
                  <label
                    key={t.id}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[13.5px]',
                      settings.theme === t.id ? 'border-accent-line bg-accent-soft' : 'border-line hover:bg-hover',
                    )}
                  >
                    <input type="radio" name="theme" className="sr-only" checked={settings.theme === t.id} onChange={() => updateSettings({ theme: t.id })} />
                    <t.icon size={15} aria-hidden /> {t.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium">Editor font size</span>
              <select
                value={settings.editorFontSize}
                onChange={(e) => updateSettings({ editorFontSize: Number(e.target.value) })}
                className="h-9 rounded-lg border border-line bg-surface-2 px-3 text-[14px] focus:border-accent-line focus:outline-none"
              >
                {[12, 13, 14, 15, 16, 18].map((n) => (
                  <option key={n} value={n}>
                    {n} px
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={settings.showDialectNotes}
                onChange={(e) => updateSettings({ showDialectNotes: e.target.checked })}
                className="mt-1 size-4 accent-[var(--ql-accent)]"
              />
              <span>
                <span className="block text-[13.5px] font-medium">Show SQL Server notes in lessons</span>
                <span className="block text-[12.5px] text-subtle">T-SQL equivalents such as TOP, ISNULL, DATEADD and GETDATE.</span>
              </span>
            </label>
          </div>
        </Card>

        <Card>
          <CardHeader title="Practice database" description="Your own copy of querylab_db used by the Playground and the Database Explorer." />
          <div className="space-y-4 p-5 text-[13.5px]">
            <dl className="grid grid-cols-[140px_1fr] gap-y-1.5">
              <dt className="text-subtle">Engine</dt>
              <dd>{db.info ? `PostgreSQL ${db.info.pgVersion} (PGlite, WebAssembly)` : db.message}</dd>
              <dt className="text-subtle">Storage</dt>
              <dd>{db.info?.persistence === 'indexeddb' ? 'IndexedDB (kept between visits)' : db.info ? 'Memory only (lost when the tab closes)' : '—'}</dd>
              <dt className="text-subtle">Status</dt>
              <dd className="capitalize">{db.state}</dd>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" icon={<DatabaseBackup size={14} />} onClick={() => setConfirm('db')} loading={busy}>
                Restore original data
              </Button>
              <Button variant="secondary" icon={<Download size={14} />} onClick={downloadSchemaSql}>
                schema.sql
              </Button>
              <Button variant="secondary" icon={<Download size={14} />} onClick={downloadSeedSql}>
                seed.sql
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Learning progress" description="Lessons completed, exercise attempts, drafts and mock exam results." />
          <div className="flex flex-wrap gap-2 p-5">
            <Button variant="secondary" icon={<Download size={14} />} onClick={() => downloadText('querylab-progress.json', progress.exportJson(), 'application/json')}>
              Export as JSON
            </Button>
            <Button variant="danger" icon={<RotateCcw size={14} />} onClick={() => setConfirm('progress')}>
              Reset progress
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="About QueryLab" />
          <div className="space-y-2 p-5 text-[13.5px] text-muted">
            <p>
              QueryLab runs a real PostgreSQL database in your browser with PGlite. Lessons use official documentation from PostgreSQL and Microsoft, and the certification scope from HackerRank. Practice questions are original.
            </p>
            <ul className="space-y-1">
              {(['hrCertification', 'hrSkillsDirectory', 'pgSelect', 'pglite'] as const).map((k) => (
                <li key={k}>
                  <a href={REFERENCES[k].url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                    {REFERENCES[k].title} <ExternalLink size={12} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirm === 'db'}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          setBusy(true)
          try {
            await dbClient.resetPractice()
            setMessage('The practice database was restored to the original dataset.')
          } finally {
            setBusy(false)
          }
        }}
        title="Restore the original dataset?"
        description="All changes in your practice database (edited rows, new tables, views, indexes) are removed. Your learning progress is kept."
        confirmLabel="Restore data"
        danger
      />
      <ConfirmDialog
        open={confirm === 'progress'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          progress.resetAll()
          setName('Learner')
          setMessage('Your learning progress was reset.')
        }}
        title="Reset all learning progress?"
        description="Completed lessons, exercise attempts, saved drafts and mock exam history are deleted from this browser. This cannot be undone. Export first if you want a copy."
        confirmLabel="Reset progress"
        danger
      />
    </div>
  )
}
