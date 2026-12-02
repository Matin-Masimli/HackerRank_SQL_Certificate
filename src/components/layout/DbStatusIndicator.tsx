import { Link } from 'react-router-dom'
import { useDbStatus } from '../../hooks/useDb'
import { cn } from '../../lib/cn'

export function DbStatusIndicator() {
  const s = useDbStatus()
  const ready = s.state === 'ready'
  const error = s.state === 'error'
  const label = ready
    ? `PostgreSQL ${s.info?.pgVersion?.split(' ')[0] ?? ''} · ${s.info?.persistence === 'indexeddb' ? 'saved locally' : 'in memory'}`
    : error
      ? 'SQL engine error'
      : s.message
  return (
    <Link to="/explorer" className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[12px] text-subtle hover:bg-hover hover:text-muted" title={s.error ?? label}>
      <span className="relative flex size-2">
        {!ready && !error && <span className="absolute inline-flex size-full animate-ping rounded-full bg-warning opacity-60" />}
        <span className={cn('relative inline-flex size-2 rounded-full', ready ? 'bg-success' : error ? 'bg-danger' : 'bg-warning')} />
      </span>
      <span className="truncate">{label}</span>
    </Link>
  )
}
