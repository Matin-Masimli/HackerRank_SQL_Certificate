import { PG_TYPE_NAMES } from '../db/pgOptions'
import { compareResults } from './compare'
import { commandName, hasTransactionControl, positionToLineColumn, splitStatements } from './sqlText'
import type { CompareOptions, EvaluationResult, ResultSet, RunOutcome, SqlError, StatementSummary } from './types'

/** The subset of the PGlite API the runner needs (also satisfied by PGlite in Node tests). */
export interface PgLike {
  exec(sql: string, options?: { rowMode?: 'array' | 'object' }): Promise<Array<{ rows: unknown[]; fields: { name: string; dataTypeID: number }[]; affectedRows?: number }>>
  clone?(): Promise<PgLike>
  close?(): Promise<void>
  isInTransaction?(): boolean
}

export interface RunOptions {
  /** Max rows to keep for display. The full row count is still reported. */
  maxRows?: number
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

export function toSqlError(err: unknown, sql: string): SqlError {
  const e = (err ?? {}) as Record<string, unknown>
  const message = typeof e.message === 'string' ? e.message : String(err)
  const out: SqlError = { message }
  if (typeof e.code === 'string') out.code = e.code
  if (typeof e.detail === 'string' && e.detail) out.detail = e.detail
  if (typeof e.hint === 'string' && e.hint) out.hint = e.hint
  const pos = Number(e.position)
  if (Number.isFinite(pos) && pos > 0) {
    out.position = pos
    Object.assign(out, positionToLineColumn(sql, pos))
  }
  return out
}

/** Runs SQL (one or many statements) and returns the last result that has columns. */
export async function runSql(db: PgLike, sql: string, options: RunOptions = {}): Promise<RunOutcome> {
  const maxRows = options.maxRows ?? 2000
  const start = now()
  const statementsText = splitStatements(sql)
  const inTx = () => (db.isInTransaction ? db.isInTransaction() : undefined)
  if (!statementsText.length) {
    return { ok: false, durationMs: 0, statements: [], error: { message: 'There is no SQL to run. Type a query first.' } }
  }
  try {
    const results = await db.exec(sql, { rowMode: 'array' })
    // PGlite reports affectedRows as a running total for the whole batch,
    // so the rows changed by one statement are the difference to the previous total.
    let previousTotal = 0
    const statements: StatementSummary[] = results.map((r, i) => {
      const returnsRows = r.fields.length > 0
      const total = r.affectedRows ?? previousTotal
      const changed = Math.max(0, total - previousTotal)
      previousTotal = Math.max(previousTotal, total)
      const command = commandName(statementsText[i] ?? '')
      const isDml = ['INSERT', 'UPDATE', 'DELETE', 'MERGE'].includes(command)
      return {
        command,
        rows: returnsRows ? r.rows.length : isDml ? changed : 0,
        returnsRows,
      }
    })
    let result: ResultSet | null = null
    for (let i = results.length - 1; i >= 0; i--) {
      const r = results[i]
      if (r.fields.length > 0) {
        const rows = r.rows as unknown[][]
        result = {
          columns: r.fields.map((f) => ({ name: f.name, typeId: Number(f.dataTypeID), typeName: PG_TYPE_NAMES[Number(f.dataTypeID)] ?? 'value' })),
          rows: rows.length > maxRows ? rows.slice(0, maxRows) : rows,
          rowCount: rows.length,
          truncated: rows.length > maxRows,
        }
        break
      }
    }
    return { ok: true, durationMs: now() - start, statements, result, inTransaction: inTx() }
  } catch (err) {
    return { ok: false, durationMs: now() - start, statements: [], error: toSqlError(err, sql), inTransaction: inTx() }
  }
}

/**
 * Runs SQL against a database without leaving any trace:
 * - normally inside BEGIN ... ROLLBACK
 * - SQL that controls transactions itself runs on a throw-away clone.
 */
export async function runIsolated(db: PgLike, sql: string, options: RunOptions = {}): Promise<RunOutcome> {
  if (hasTransactionControl(sql) && db.clone) {
    const copy = await db.clone()
    try {
      const out = await runSql(copy, sql, options)
      return { ...out, inTransaction: false }
    } finally {
      await copy.close?.()
    }
  }
  await db.exec('BEGIN')
  try {
    const out = await runSql(db, sql, options)
    return { ...out, inTransaction: false }
  } finally {
    await db.exec('ROLLBACK')
  }
}

export function truncateOutcome(outcome: RunOutcome, maxRows: number): RunOutcome {
  if (!outcome.ok || !outcome.result || outcome.result.rows.length <= maxRows) return outcome
  return { ...outcome, result: { ...outcome.result, rows: outcome.result.rows.slice(0, maxRows), truncated: true } }
}

/**
 * Grades a submission: runs the reference solution and the learner's SQL on
 * the clean reference database and compares the result sets (not the SQL text).
 */
export async function evaluateSubmission(
  db: PgLike,
  userSql: string,
  referenceSql: string,
  options: CompareOptions = {},
  cachedExpected?: ResultSet,
): Promise<EvaluationResult & { expectedFull: ResultSet }> {
  let expected = cachedExpected
  if (!expected) {
    const ref = await runIsolated(db, referenceSql, { maxRows: Number.MAX_SAFE_INTEGER })
    if (!ref.ok) throw new Error('The reference solution failed: ' + ref.error.message)
    if (!ref.result) throw new Error('The reference solution returned no result set.')
    expected = ref.result
  }
  const user = await runIsolated(db, userSql, { maxRows: Number.MAX_SAFE_INTEGER })
  let verdict: EvaluationResult['verdict']
  if (!user.ok) verdict = { status: 'error', error: user.error }
  else if (!user.result) verdict = { status: 'no-result', message: 'Your SQL ran, but no statement returned rows. The last part of your answer must be a query (SELECT) that returns the requested columns.' }
  else verdict = compareResults(expected, user.result, options)
  return {
    verdict,
    user: truncateOutcome(user, 500),
    expected: { ...expected, rows: expected.rows.slice(0, 500), truncated: expected.rows.length > 500 },
    expectedFull: expected,
  }
}
