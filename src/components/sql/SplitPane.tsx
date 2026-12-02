import { useCallback, useRef, useState, type ReactNode } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { readJson, writeJson } from '../../lib/storage'

/**
 * Two resizable columns on large screens; stacked on small screens.
 * The divider is keyboard accessible (arrow keys).
 */
export function SplitPane({ left, right, storageKey, initial = 0.42, min = 0.25, max = 0.65 }: { left: ReactNode; right: ReactNode; storageKey: string; initial?: number; min?: number; max?: number }) {
  const wide = useMediaQuery('(min-width: 1024px)')
  const [ratio, setRatio] = useState(() => readJson<number>(`querylab.split.${storageKey}`, initial))
  const box = useRef<HTMLDivElement>(null)

  const update = useCallback(
    (r: number) => {
      const v = Math.min(max, Math.max(min, r))
      setRatio(v)
      writeJson(`querylab.split.${storageKey}`, v)
    },
    [max, min, storageKey],
  )

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault()
    const rect = box.current?.getBoundingClientRect()
    if (!rect) return
    const move = (ev: PointerEvent) => update((ev.clientX - rect.left) / rect.width)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  if (!wide) {
    return (
      <div className="flex flex-col gap-4">
        <div className="min-w-0">{left}</div>
        <div className="min-w-0">{right}</div>
      </div>
    )
  }
  return (
    <div ref={box} className="grid h-full min-h-0" style={{ gridTemplateColumns: `minmax(0, ${ratio}fr) 12px minmax(0, ${1 - ratio}fr)` }}>
      <div className="min-h-0 min-w-0 overflow-y-auto">{left}</div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panels"
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(max * 100)}
        aria-valuenow={Math.round(ratio * 100)}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') update(ratio - 0.03)
          if (e.key === 'ArrowRight') update(ratio + 0.03)
        }}
        className="group flex cursor-col-resize items-stretch justify-center"
      >
        <div className="w-px bg-line transition-colors group-hover:bg-accent group-focus-visible:bg-accent" />
      </div>
      <div className="min-h-0 min-w-0 overflow-y-auto">{right}</div>
    </div>
  )
}
