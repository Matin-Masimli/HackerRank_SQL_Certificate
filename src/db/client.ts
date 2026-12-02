/**
 * Main-thread client for the SQL worker.
 * - typed request/response
 * - a time limit per request: a query that runs too long terminates the
 *   worker, which is then restarted (the practice DB is safe in IndexedDB)
 * - a small status store for React (useSyncExternalStore)
 */
import type { InitInfo, WorkerReply, WorkerRequest, WorkerResponseMap, DbTarget } from './protocol'
import type { CompareOptions, EvaluationResult, RunOutcome } from '../engine/types'
import type { SchemaInfo } from './introspection'

export type DbState = 'idle' | 'starting' | 'ready' | 'restarting' | 'error'

export interface DbStatus {
  state: DbState
  message: string
  info: InitInfo | null
  error: string | null
  /** Increases whenever the practice database changes shape (reset, DDL) so views can refresh. */
  schemaVersion: number
}

export const QUERY_TIMEOUT_MS = 15000
const SLOW_TIMEOUT_MS = 120000

class TimeoutError extends Error {}

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }

class DbClient {
  private worker: Worker | null = null
  private nextId = 1
  private pending = new Map<number, Pending>()
  private listeners = new Set<() => void>()
  private ready: Promise<InitInfo> | null = null
  status: DbStatus = { state: 'idle', message: 'Not started', info: null, error: null, schemaVersion: 0 }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  getStatus = () => this.status

  private setStatus(patch: Partial<DbStatus>) {
    this.status = { ...this.status, ...patch }
    this.listeners.forEach((l) => l())
  }

  bumpSchemaVersion() {
    this.setStatus({ schemaVersion: this.status.schemaVersion + 1 })
  }

  private spawn() {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'querylab-sql' })
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const msg = event.data
      if ('progress' in msg) {
        this.setStatus({ message: msg.progress })
        return
      }
      const p = this.pending.get(msg.id)
      if (!p) return
      clearTimeout(p.timer)
      this.pending.delete(msg.id)
      if (msg.ok) p.resolve(msg.data)
      else p.reject(new Error(msg.error))
    }
    worker.onerror = (event) => {
      this.setStatus({ state: 'error', error: event.message || 'The SQL engine crashed.' })
    }
    this.worker = worker
  }

  /** Starts the engine (idempotent). */
  start(): Promise<InitInfo> {
    if (this.ready) return this.ready
    this.setStatus({ state: this.status.state === 'restarting' ? 'restarting' : 'starting', message: 'Starting PostgreSQL', error: null })
    this.spawn()
    this.ready = this.send<'init'>({ type: 'init' }, SLOW_TIMEOUT_MS)
      .then((info) => {
        this.setStatus({ state: 'ready', info, message: 'Ready' })
        return info
      })
      .catch((err: Error) => {
        this.setStatus({ state: 'error', error: err.message })
        this.ready = null
        throw err
      })
    return this.ready
  }

  /** Kills the worker (used after a timeout) and starts a fresh one. */
  restart() {
    this.worker?.terminate()
    this.worker = null
    for (const [, p] of this.pending) {
      clearTimeout(p.timer)
      p.reject(new TimeoutError('The SQL engine was restarted.'))
    }
    this.pending.clear()
    this.ready = null
    this.setStatus({ state: 'restarting', message: 'Restarting the SQL engine' })
    void this.start().catch(() => undefined)
  }

  private send<K extends keyof WorkerResponseMap>(request: WorkerRequest & { type: K }, timeoutMs: number): Promise<WorkerResponseMap[K]> {
    if (!this.worker) this.spawn()
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new TimeoutError(`Stopped after ${Math.round(timeoutMs / 1000)} seconds.`))
        this.restart()
      }, timeoutMs)
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, timer })
      this.worker!.postMessage({ id, request })
    })
  }

  private async call<K extends keyof WorkerResponseMap>(request: WorkerRequest & { type: K }, timeoutMs = QUERY_TIMEOUT_MS) {
    await this.start()
    return this.send<K>(request, timeoutMs)
  }

  private timeoutOutcome(err: unknown): RunOutcome {
    const isTimeout = err instanceof TimeoutError
    return {
      ok: false,
      durationMs: isTimeout ? QUERY_TIMEOUT_MS : 0,
      statements: [],
      error: isTimeout
        ? { code: 'TIMEOUT', message: `The query was stopped because it ran for more than ${QUERY_TIMEOUT_MS / 1000} seconds. The SQL engine has been restarted.` }
        : { message: err instanceof Error ? err.message : String(err) },
    }
  }

  /** Runs SQL on the learner's practice DB (changes are saved). */
  async runPractice(sql: string, maxRows = 2000): Promise<RunOutcome> {
    try {
      const out = await this.call<'run'>({ type: 'run', target: 'practice', sql, maxRows })
      if (out.ok && out.statements.some((s) => /^(CREATE|DROP|ALTER|TRUNCATE)/.test(s.command))) this.bumpSchemaVersion()
      return out
    } catch (err) {
      return this.timeoutOutcome(err)
    }
  }

  /** Runs SQL on the clean reference DB; nothing is kept. */
  async runReference(sql: string, maxRows = 500): Promise<RunOutcome> {
    try {
      return await this.call<'runIsolated'>({ type: 'runIsolated', sql, maxRows })
    } catch (err) {
      return this.timeoutOutcome(err)
    }
  }

  async evaluate(key: string, userSql: string, referenceSql: string, options?: CompareOptions): Promise<EvaluationResult> {
    try {
      return await this.call<'evaluate'>({ type: 'evaluate', key, userSql, referenceSql, options }, QUERY_TIMEOUT_MS * 2)
    } catch (err) {
      const user = this.timeoutOutcome(err)
      return { verdict: { status: 'error', error: (user as Extract<RunOutcome, { ok: false }>).error }, user, expected: null }
    }
  }

  async resetPractice(): Promise<void> {
    await this.call<'resetPractice'>({ type: 'resetPractice' }, SLOW_TIMEOUT_MS)
    this.setStatus({ info: this.status.info ? { ...this.status.info, seedOutdated: false } : null })
    this.bumpSchemaVersion()
  }

  schema(target: DbTarget = 'practice'): Promise<SchemaInfo> {
    return this.call<'schema'>({ type: 'schema', target }, 30000)
  }

  preview(table: string, limit = 50) {
    return this.call<'preview'>({ type: 'preview', table, limit })
  }
}

export const dbClient = new DbClient()
