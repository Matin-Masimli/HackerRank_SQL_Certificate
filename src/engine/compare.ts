import { rowKey } from './normalize'
import type { Cell, CompareOptions, ResultSet, Verdict } from './types'

const SAMPLE = 5

/**
 * Compares a learner's result set with the reference result set.
 * Duplicate rows count (multiset comparison). Order is only checked when
 * the exercise asks for a specific ORDER BY.
 */
export function compareResults(expected: ResultSet, actual: ResultSet, options: CompareOptions = {}): Verdict {
  const { orderMatters = false, checkColumnNames = true, decimals = 2 } = options
  const expectedNames = expected.columns.map((c) => c.name)
  const actualNames = actual.columns.map((c) => c.name)

  if (expectedNames.length !== actualNames.length) {
    return {
      status: 'structure',
      message: `Your query returns ${actualNames.length} column${actualNames.length === 1 ? '' : 's'}, but the task expects ${expectedNames.length}.`,
      expectedColumns: expectedNames,
      actualColumns: actualNames,
    }
  }
  if (checkColumnNames) {
    const wrong = expectedNames.findIndex((n, i) => n.toLowerCase() !== actualNames[i].toLowerCase())
    if (wrong !== -1) {
      return {
        status: 'structure',
        message: `Column ${wrong + 1} should be named "${expectedNames[wrong]}" but is "${actualNames[wrong]}". Check your column list, its order and your aliases.`,
        expectedColumns: expectedNames,
        actualColumns: actualNames,
      }
    }
  }

  const expKeys = expected.rows.map((r) => rowKey(r, decimals))
  const actKeys = actual.rows.map((r) => rowKey(r, decimals))

  const counts = new Map<string, { n: number; row: Cell[] }>()
  expKeys.forEach((k, i) => {
    const e = counts.get(k)
    if (e) e.n++
    else counts.set(k, { n: 1, row: expected.rows[i] })
  })
  const unexpected: Cell[][] = []
  let unexpectedCount = 0
  actKeys.forEach((k, i) => {
    const e = counts.get(k)
    if (e && e.n > 0) e.n--
    else {
      unexpectedCount++
      if (unexpected.length < SAMPLE) unexpected.push(actual.rows[i])
    }
  })
  const missing: Cell[][] = []
  let missingCount = 0
  for (const { n, row } of counts.values()) {
    if (n > 0) {
      missingCount += n
      for (let i = 0; i < n && missing.length < SAMPLE; i++) missing.push(row)
    }
  }

  if (missingCount || unexpectedCount) {
    const parts: string[] = []
    if (expKeys.length !== actKeys.length) parts.push(`Expected ${expKeys.length} row${expKeys.length === 1 ? '' : 's'} but your query returned ${actKeys.length}.`)
    if (missingCount) parts.push(`${missingCount} expected row${missingCount === 1 ? ' is' : 's are'} missing.`)
    if (unexpectedCount) parts.push(`${unexpectedCount} row${unexpectedCount === 1 ? '' : 's'} should not be in the result.`)
    return {
      status: 'rows',
      message: parts.join(' '),
      expectedCount: expKeys.length,
      actualCount: actKeys.length,
      missingCount,
      unexpectedCount,
      missingSample: missing,
      unexpectedSample: unexpected,
      columns: expectedNames,
    }
  }

  if (orderMatters) {
    const diff = expKeys.findIndex((k, i) => k !== actKeys[i])
    if (diff !== -1) {
      return {
        status: 'order',
        message: `All the right rows are there, but the order is different starting at row ${diff + 1}. Check your ORDER BY columns and directions (ASC/DESC).`,
        firstDifferentRow: diff + 1,
      }
    }
  }
  return { status: 'correct', rowCount: actKeys.length }
}
