/** Types shared by the SQL worker, the evaluator and the UI. */

export type Cell = unknown

export interface ResultColumn {
  name: string
  typeId: number
  typeName: string
}

export interface ResultSet {
  columns: ResultColumn[]
  rows: Cell[][]
  /** Total number of rows returned by the statement (rows may be truncated for display). */
  rowCount: number
  truncated: boolean
}

export interface StatementSummary {
  /** e.g. SELECT, INSERT, CREATE VIEW. Derived from the SQL text. */
  command: string
  /** Rows returned for queries, rows changed for INSERT/UPDATE/DELETE. */
  rows: number
  returnsRows: boolean
}

export interface SqlError {
  message: string
  code?: string
  detail?: string
  hint?: string
  /** 1-based character position in the submitted SQL, when PostgreSQL reports one. */
  position?: number
  line?: number
  column?: number
}

export type RunOutcome =
  | {
      ok: true
      durationMs: number
      statements: StatementSummary[]
      /** The last statement that returned rows (or null when nothing returned rows). */
      result: ResultSet | null
      inTransaction?: boolean
    }
  | { ok: false; durationMs: number; error: SqlError; statements: StatementSummary[]; inTransaction?: boolean }

export interface CompareOptions {
  /** Rows must appear in the same order as the reference (the task asks for ORDER BY). */
  orderMatters?: boolean
  /** Compare column names (case-insensitive). Default true. */
  checkColumnNames?: boolean
  /** Number of decimal places used when comparing numbers. Default 2. */
  decimals?: number
}

export type Verdict =
  | { status: 'correct'; rowCount: number }
  | { status: 'error'; error: SqlError }
  | { status: 'no-result'; message: string }
  | { status: 'structure'; message: string; expectedColumns: string[]; actualColumns: string[] }
  | {
      status: 'rows'
      message: string
      expectedCount: number
      actualCount: number
      missingCount: number
      unexpectedCount: number
      missingSample: Cell[][]
      unexpectedSample: Cell[][]
      columns: string[]
    }
  | { status: 'order'; message: string; firstDifferentRow: number }

export interface EvaluationResult {
  verdict: Verdict
  user: RunOutcome
  /** The reference result is returned so the UI can show it after the learner solves or reveals. */
  expected: ResultSet | null
}
