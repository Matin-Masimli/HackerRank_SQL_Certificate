import { Link } from 'react-router-dom'
import { Menu, Monitor, Moon, Search, Sun } from 'lucide-react'
import { Logo } from './Logo'
import { IconButton } from '../ui/Button'
import { Kbd } from '../ui/Card'
import { ProgressRing } from '../ui/Progress'
import { useProgress } from '../../progress/store'
import { overallCompletion } from '../../progress/analytics'
import { updateSettings, useSettings, type ThemeSetting } from '../../progress/settings'

const NEXT_THEME: Record<ThemeSetting, ThemeSetting> = { dark: 'light', light: 'system', system: 'dark' }

export function TopBar({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const p = useProgress()
  const settings = useSettings()
  const overall = overallCompletion(p)
  const ThemeIcon = settings.theme === 'dark' ? Moon : settings.theme === 'light' ? Sun : Monitor
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-3 backdrop-blur-md sm:px-4 lg:px-5">
      <IconButton label="Open navigation" onClick={onMenu} className="lg:hidden">
        <Menu size={19} />
      </IconButton>
      <div className="lg:w-[220px]">
        <Logo />
      </div>

      <button
        onClick={onSearch}
        className="ml-auto flex h-9 w-9 items-center justify-center gap-2.5 rounded-lg border border-line bg-surface text-[13px] text-subtle transition-colors hover:border-line-strong hover:text-muted sm:w-64 sm:justify-start sm:px-3 md:ml-4 md:w-80"
        aria-label="Search (Ctrl+K)"
      >
        <Search size={15} aria-hidden />
        <span className="hidden sm:inline">Search lessons, exercises, tables…</span>
        <span className="ml-auto hidden items-center gap-0.5 sm:flex">
          <Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="flex items-center gap-1 md:ml-auto">
        <Link
          to="/progress"
          className="hidden items-center gap-2.5 rounded-lg px-2 py-1 hover:bg-hover sm:flex"
          title={`${overall.lessonsDone}/${overall.lessonsTotal} lessons, ${overall.solved}/${overall.exercisesTotal} exercises`}
        >
          <ProgressRing value={overall.completion} size={32} stroke={3} label={`Curriculum ${Math.round(overall.completion * 100)}% complete`} />
          <span className="hidden text-left leading-tight xl:block">
            <span className="block text-[12px] font-medium text-fg">Curriculum</span>
            <span className="block text-[11px] text-subtle">
              {overall.lessonsDone}/{overall.lessonsTotal} lessons · {overall.solved}/{overall.exercisesTotal} solved
            </span>
          </span>
        </Link>
        <IconButton
          label={`Theme: ${settings.theme}. Switch to ${NEXT_THEME[settings.theme]}`}
          onClick={() => updateSettings({ theme: NEXT_THEME[settings.theme] })}
        >
          <ThemeIcon size={17} />
        </IconButton>
        <Link to="/settings" className="ml-1 flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-hover" aria-label={`Profile: ${p.profileName}`}>
          <span className="flex size-8 items-center justify-center rounded-full border border-accent-line bg-accent-soft text-[12px] font-semibold text-accent">
            {p.profileName.slice(0, 2).toUpperCase()}
          </span>
          <span className="hidden max-w-28 truncate text-[13px] font-medium text-fg md:block">{p.profileName}</span>
        </Link>
      </div>
    </header>
  )
}
