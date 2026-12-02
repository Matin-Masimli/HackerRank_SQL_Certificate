import { useEffect, useState } from 'react'
import { dbClient } from '../db/client'
import { useDbStatus } from './useDb'
import type { RunOutcome } from '../engine/types'

/** Runs SQL on the clean reference database once the engine is ready. */
export function useReferenceQuery(sql: string | null, enabled = true) {
  const status = useDbStatus()
  const [outcome, setOutcome] = useState<RunOutcome | null>(null)
  useEffect(() => {
    if (!sql || !enabled || status.state !== 'ready') return
    let alive = true
    setOutcome(null)
    dbClient.runReference(sql, 200).then((o) => alive && setOutcome(o))
    return () => {
      alive = false
    }
  }, [sql, enabled, status.state])
  return { outcome, loading: enabled && !!sql && !outcome, engineState: status.state }
}
