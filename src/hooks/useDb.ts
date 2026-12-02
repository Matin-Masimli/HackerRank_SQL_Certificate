import { useEffect, useState, useSyncExternalStore } from 'react'
import { dbClient } from '../db/client'
import type { SchemaInfo } from '../db/introspection'
import type { DbTarget } from '../db/protocol'

export function useDbStatus() {
  return useSyncExternalStore(dbClient.subscribe, dbClient.getStatus)
}

/** Loads real schema information; refreshes after resets and DDL. */
export function useSchema(target: DbTarget = 'practice') {
  const status = useDbStatus()
  const [schema, setSchema] = useState<SchemaInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (status.state !== 'ready') return
    let alive = true
    dbClient
      .schema(target)
      .then((s) => alive && (setSchema(s), setError(null)))
      .catch((e: Error) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [status.state, status.schemaVersion, target])
  return { schema, error, loading: !schema && !error }
}
