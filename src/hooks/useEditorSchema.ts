import { useMemo } from 'react'
import { useSchema } from './useDb'
import { STATIC_SCHEMA } from '../content/tableDocs'
import type { DbTarget } from '../db/protocol'

/** table -> columns map for CodeMirror autocomplete (live when available). */
export function useEditorSchema(target: DbTarget = 'reference'): Record<string, string[]> {
  const { schema } = useSchema(target)
  return useMemo(() => {
    if (!schema) return STATIC_SCHEMA
    return Object.fromEntries(schema.tables.map((t) => [t.name, t.columns.map((c) => c.name)]))
  }, [schema])
}
