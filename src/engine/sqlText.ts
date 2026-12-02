/**
 * Small, dependency-free helpers that look at SQL text.
 * They strip comments and quoted text first so keywords inside strings
 * (for example 'Commit message') are never mistaken for statements.
 */

export function stripCommentsAndStrings(sql: string): string {
  let out = ''
  let i = 0
  while (i < sql.length) {
    const ch = sql[i]
    const next = sql[i + 1]
    if (ch === '-' && next === '-') {
      while (i < sql.length && sql[i] !== '\n') i++
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i++
      i += 2
      out += ' '
      continue
    }
    if (ch === "'" || ch === '"') {
      const quote = ch
      i++
      while (i < sql.length) {
        if (sql[i] === quote && sql[i + 1] === quote) i += 2
        else if (sql[i] === quote) break
        else i++
      }
      i++
      out += quote === "'" ? "''" : '"x"'
      continue
    }
    if (ch === '$') {
      const m = /^\$[A-Za-z_]*\$/.exec(sql.slice(i))
      if (m) {
        const tag = m[0]
        const end = sql.indexOf(tag, i + tag.length)
        i = end === -1 ? sql.length : end + tag.length
        out += "''"
        continue
      }
    }
    out += ch
    i++
  }
  return out
}

/** Splits SQL into statements (ignores semicolons inside strings/comments). */
export function splitStatements(sql: string): string[] {
  return stripCommentsAndStrings(sql)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
}

const TX_FIRST_WORDS = new Set(['BEGIN', 'COMMIT', 'ROLLBACK', 'SAVEPOINT', 'RELEASE', 'START', 'END', 'ABORT', 'PREPARE'])

/** True when the SQL controls transactions itself (BEGIN, COMMIT, ROLLBACK, ...). */
export function hasTransactionControl(sql: string): boolean {
  return splitStatements(sql).some((s) => TX_FIRST_WORDS.has(s.split(/\s+/)[0].toUpperCase()))
}

/** Short command name for a statement, e.g. "SELECT", "CREATE VIEW", "UPDATE". */
export function commandName(statement: string): string {
  const words = statement.trim().split(/\s+/).map((w) => w.toUpperCase().replace(/[^A-Z_]/g, ''))
  const first = words[0] ?? ''
  if (first === 'WITH') {
    // WITH ... SELECT/INSERT/UPDATE/DELETE: find the main verb after the CTEs
    const main = words.slice(1).reverse().find((w) => ['SELECT', 'INSERT', 'UPDATE', 'DELETE'].includes(w))
    return main ?? 'SELECT'
  }
  if (first === 'CREATE' || first === 'DROP' || first === 'ALTER') {
    const skip = new Set(['OR', 'REPLACE', 'UNIQUE', 'TEMP', 'TEMPORARY', 'MATERIALIZED', 'IF', 'NOT', 'EXISTS', 'CONCURRENTLY', 'RECURSIVE'])
    const obj = words.slice(1).find((w) => w && !skip.has(w))
    const isMaterialized = words.includes('MATERIALIZED')
    return `${first} ${isMaterialized ? 'MATERIALIZED ' : ''}${obj ?? ''}`.trim()
  }
  if (first === 'START') return 'START TRANSACTION'
  if (first === '' && statement.trim().startsWith('(')) return 'SELECT'
  return first || 'STATEMENT'
}

/** Converts a 1-based character position into line/column numbers. */
export function positionToLineColumn(sql: string, position: number): { line: number; column: number } {
  const before = sql.slice(0, Math.max(0, position - 1))
  const lines = before.split('\n')
  return { line: lines.length, column: lines[lines.length - 1].length + 1 }
}
