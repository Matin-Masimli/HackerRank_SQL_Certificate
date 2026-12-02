import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/cn'
import { NAV_ITEMS } from './nav'
import { useProgress } from '../../progress/store'
import { moduleStats } from '../../progress/analytics'
import { DbStatusIndicator } from './DbStatusIndicator'
import { Link } from 'react-router-dom'
import { lessonsOfModule } from '../../content/curriculum'

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const p = useProgress()
  const stats = moduleStats(p)
  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Main" className="px-3 pt-4">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group flex h-9 items-center gap-3 rounded-lg px-3 text-[13.5px] font-medium transition-colors',
                    isActive ? 'bg-accent-soft text-fg' : 'text-muted hover:bg-hover hover:text-fg',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={17} className={cn('shrink-0', isActive ? 'text-accent' : 'text-subtle group-hover:text-muted')} aria-hidden />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-6 my-5 h-px bg-line" />

      <section aria-labelledby="sidebar-modules" className="px-6">
        <h2 id="sidebar-modules" className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">
          Modules
        </h2>
        <ul className="space-y-3">
          {stats.map((s) => {
            const first = lessonsOfModule(s.module.id)[0]
            return (
              <li key={s.module.id}>
                <Link
                  to={first ? `/lessons/${first.id}` : '/lessons'}
                  onClick={onNavigate}
                  className="group block rounded-md"
                >
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="truncate text-muted group-hover:text-fg">
                      <span className="mr-1.5 font-mono text-subtle">{s.module.number}</span>
                      {s.module.title}
                    </span>
                    <span className="shrink-0 tabular-nums text-subtle">{Math.round(s.completion * 100)}%</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-accent/80" style={{ width: `${Math.round(s.completion * 100)}%` }} />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <div className="mt-auto border-t border-line px-4 py-3">
        <DbStatusIndicator />
      </div>
    </div>
  )
}
