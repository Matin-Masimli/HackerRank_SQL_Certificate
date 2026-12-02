import type { Cell } from './types'

const NUMERIC_TEXT = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/
const NULL_KEY = '\u2400NULL'

/**
 * Turns a cell into a comparable string.
 * - NULL is its own value (NULL equals NULL for grading purposes).
 * - Numbers and numeric text (PostgreSQL NUMERIC values arrive as text) are
 *   rounded to `decimals` places, so 12.5, '12.50' and 12.4999999 match.
 * - Booleans, strings and everything else compare by their text.
 */
export function normalizeCell(value: Cell, decimals = 2): string {
  if (value === null || value === undefined) return NULL_KEY
  if (typeof value === 'number' || typeof value === 'bigint') return formatNumber(Number(value), decimals)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'string') {
    const trimmed = value.trimEnd()
    if (NUMERIC_TEXT.test(trimmed)) return formatNumber(Number(trimmed), decimals)
    return 's:' + trimmed
  }
  if (value instanceof Date) return 'd:' + value.toISOString()
  return 'o:' + JSON.stringify(value)
}

function formatNumber(n: number, decimals: number): string {
  if (!Number.isFinite(n)) return 'n:' + String(n)
  const factor = 10 ** decimals
  const rounded = Math.round((n + Number.EPSILON * Math.sign(n)) * factor) / factor
  // avoid "-0"
  return 'n:' + (Object.is(rounded, -0) ? 0 : rounded).toFixed(decimals)
}

export function rowKey(row: Cell[], decimals = 2): string {
  return JSON.stringify(row.map((c) => normalizeCell(c, decimals)))
}
