import { Play, RotateCcw } from 'lucide-react'
import { Button } from '../ui/Button'
import { Kbd } from '../ui/Card'
import { CopyButton } from './SqlCode'
import type { ReactNode } from 'react'

export function EditorToolbar({
  onRun,
  onReset,
  sql,
  running,
  runLabel = 'Run',
  extra,
  title,
}: {
  onRun: () => void
  onReset?: () => void
  sql: string
  running?: boolean
  runLabel?: string
  extra?: ReactNode
  title?: ReactNode
}) {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
      {title && <div className="mr-auto text-[12.5px] font-medium text-muted">{title}</div>}
      <div className={title ? 'flex items-center gap-1' : 'mr-auto flex items-center gap-1'}>
        {onReset && (
          <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={onReset} title="Reset the editor">
            Reset
          </Button>
        )}
        <CopyButton text={sql} className="h-8 px-2" />
      </div>
      {extra}
      <Button variant="primary" size="sm" icon={<Play size={14} />} onClick={onRun} loading={running} title={`${runLabel} (${isMac ? '⌘' : 'Ctrl'}+Enter)`}>
        {runLabel}
        <span className="ml-1 hidden items-center gap-0.5 opacity-80 md:inline-flex">
          <Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>↵</Kbd>
        </span>
      </Button>
    </div>
  )
}
