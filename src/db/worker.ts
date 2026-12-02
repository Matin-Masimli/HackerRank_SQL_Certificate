/// <reference lib="webworker" />
/**
 * SQL worker. Hosts two PostgreSQL databases (PGlite) off the main thread:
 *  - practice:  the learner's own copy, saved in IndexedDB (Playground, Explorer)
 *  - reference: a clean in-memory copy used for lesson examples and grading
 * The main thread can terminate this worker if a query runs too long.
 */
import { PGlite } from '@electric-sql/pglite'
import schemaSql from '../../database/schema.sql?raw'
import seedSql from '../../database/seed.sql?raw'
import { pgParsers } from './pgOptions'
import { readSeedVersion, resetDatabase, SEED_VERSION, seedDatabase } from './seedDatabase'
import { previewTable, readSchema } from './introspection'
import { evaluateSubmission, runIsolated, runSql, type PgLike } from '../engine/runner'
import type { InitInfo, WorkerEnvelope, WorkerReply, WorkerRequest } from './protocol'
import type { ResultSet } from '../engine/types'

declare const self: DedicatedWorkerGlobalScope

const PRACTICE_DIR = 'idb://querylab_db'

let practice: PGlite | null = null
let reference: PGlite | null = null
let initPromise: Promise<InitInfo> | null = null
const expectedCache = new Map<string, ResultSet>()

/** Serialises work per database so BEGIN ... ROLLBACK blocks never interleave. */
function makeLock() {
  let tail: Promise<unknown> = Promise.resolve()
  return <T>(fn: () => Promise<T>): Promise<T> => {
    const run = tail.then(fn, fn)
    tail = run.catch(() => undefined)
    return run
  }
}
const withPractice = makeLock()
const withReference = makeLock()

const progress = (message: string) => self.postMessage({ id: -1, progress: message } satisfies WorkerReply)

async function deleteQuerylabIndexedDb() {
  try {
    const dbs = (await indexedDB.databases?.()) ?? []
    await Promise.all(
      dbs
        .filter((d) => d.name && d.name.includes('querylab_db'))
        .map((d) => new Promise<void>((resolve) => {
          const req = indexedDB.deleteDatabase(d.name!)
          req.onsuccess = req.onerror = req.onblocked = () => resolve()
        })),
    )
  } catch {
    /* ignore */
  }
}

async function openPractice(): Promise<{ db: PGlite; persistence: InitInfo['persistence']; note?: string }> {
  if (typeof indexedDB === 'undefined') {
    return { db: await PGlite.create({ parsers: pgParsers }), persistence: 'memory', note: 'IndexedDB is not available in this browser.' }
  }
  try {
    return { db: await PGlite.create(PRACTICE_DIR, { parsers: pgParsers, relaxedDurability: true }), persistence: 'indexeddb' }
  } catch (first) {
    // A damaged store (for example after the tab was closed mid-write): delete it and try once more.
    await deleteQuerylabIndexedDb()
    try {
      return {
        db: await PGlite.create(PRACTICE_DIR, { parsers: pgParsers, relaxedDurability: true }),
        persistence: 'indexeddb',
        note: 'The saved practice database could not be opened, so a fresh copy was created.',
      }
    } catch {
      return {
        db: await PGlite.create({ parsers: pgParsers }),
        persistence: 'memory',
        note: 'Saving to IndexedDB failed (' + String((first as Error)?.message ?? first) + '). Changes will be lost when the page closes.',
      }
    }
  }
}

async function init(): Promise<InitInfo> {
  progress('Starting PostgreSQL')
  reference = await PGlite.create({ parsers: pgParsers })
  progress('Loading the reference dataset')
  await seedDatabase(reference, schemaSql, seedSql)

  progress('Opening your practice database')
  const opened = await openPractice()
  practice = opened.db
  let freshlySeeded = false
  let seedOutdated = false
  const version = await readSeedVersion(practice)
  if (version !== SEED_VERSION) {
    const tables = await practice.query<{ n: number }>(
      "SELECT COUNT(*)::int AS n FROM pg_tables WHERE schemaname = 'public'",
    )
    if (Number(tables.rows[0]?.n ?? 0) === 0) {
      // First visit (or the learner dropped every table): create the dataset.
      progress('Creating querylab_db (first visit)')
      await seedDatabase(practice, schemaSql, seedSql)
      freshlySeeded = true
    } else if (version?.startsWith('querylab-seed')) {
      seedOutdated = true
    }
  }
  const v = await reference.query<{ v: string }>("SELECT current_setting('server_version') AS v")
  return {
    persistence: opened.persistence,
    pgVersion: v.rows[0]?.v ?? 'unknown',
    freshlySeeded,
    seedOutdated,
    persistenceNote: opened.note,
  }
}

function ready(): Promise<InitInfo> {
  if (!initPromise) initPromise = init()
  return initPromise
}

async function handle(request: WorkerRequest): Promise<unknown> {
  if (request.type === 'init') return ready()
  await ready()
  const p = practice as PGlite
  const r = reference as PGlite
  switch (request.type) {
    case 'run':
      if (request.target === 'practice') return withPractice(() => runSql(p as unknown as PgLike, request.sql, { maxRows: request.maxRows }))
      return withReference(() => runIsolated(r as unknown as PgLike, request.sql, { maxRows: request.maxRows }))
    case 'runIsolated':
      return withReference(() => runIsolated(r as unknown as PgLike, request.sql, { maxRows: request.maxRows }))
    case 'evaluate':
      return withReference(async () => {
        const res = await evaluateSubmission(r as unknown as PgLike, request.userSql, request.referenceSql, request.options, expectedCache.get(request.key))
        expectedCache.set(request.key, res.expectedFull)
        const { expectedFull: _drop, ...rest } = res
        void _drop
        return rest
      })
    case 'resetPractice':
      return withPractice(async () => {
        await resetDatabase(p, schemaSql, seedSql)
        return { ok: true }
      })
    case 'schema':
      return request.target === 'practice' ? withPractice(() => readSchema(p)) : withReference(() => readSchema(r))
    case 'preview':
      return withPractice(() => previewTable(p, request.table, request.limit))
  }
}

self.onmessage = async (event: MessageEvent<WorkerEnvelope>) => {
  const { id, request } = event.data
  try {
    const data = await handle(request)
    self.postMessage({ id, ok: true, data } satisfies WorkerReply)
  } catch (err) {
    self.postMessage({ id, ok: false, error: err instanceof Error ? err.message : String(err) } satisfies WorkerReply)
  }
}
