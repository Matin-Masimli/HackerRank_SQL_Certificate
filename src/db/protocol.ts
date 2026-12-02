import type { SchemaInfo } from './introspection'
import type { CompareOptions, EvaluationResult, RunOutcome } from '../engine/types'

export type DbTarget = 'practice' | 'reference'

export interface InitInfo {
  persistence: 'indexeddb' | 'memory'
  pgVersion: string
  /** The practice database was created (seeded) during this start-up. */
  freshlySeeded: boolean
  /** The practice database was created by an older seed version. */
  seedOutdated: boolean
  /** Explains why IndexedDB could not be used, when relevant. */
  persistenceNote?: string
}

export type WorkerRequest =
  | { type: 'init' }
  | { type: 'run'; target: DbTarget; sql: string; maxRows?: number }
  | { type: 'runIsolated'; sql: string; maxRows?: number }
  | { type: 'evaluate'; key: string; userSql: string; referenceSql: string; options?: CompareOptions }
  | { type: 'resetPractice' }
  | { type: 'schema'; target: DbTarget }
  | { type: 'preview'; table: string; limit?: number }

export type WorkerResponseMap = {
  init: InitInfo
  run: RunOutcome
  runIsolated: RunOutcome
  evaluate: EvaluationResult
  resetPractice: { ok: true }
  schema: SchemaInfo
  preview: { columns: string[]; rows: unknown[][] }
}

export interface WorkerEnvelope {
  id: number
  request: WorkerRequest
}

export type WorkerReply =
  | { id: number; ok: true; data: unknown }
  | { id: number; ok: false; error: string }
  | { id: -1; progress: string }
