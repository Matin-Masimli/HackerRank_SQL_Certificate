import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createSeededDb } from './helpers/db'
import { compareResults } from '../src/engine/compare'
import { normalizeCell } from '../src/engine/normalize'
import { evaluateSubmission, runIsolated, runSql, type PgLike } from '../src/engine/runner'
import { commandName, hasTransactionControl, splitStatements } from '../src/engine/sqlText'
import type { ResultSet } from '../src/engine/types'

const rs = (names: string[], rows: unknown[][]): ResultSet => ({
  columns: names.map((name) => ({ name, typeId: 25, typeName: 'text' })),
  rows,
  rowCount: rows.length,
  truncated: false,
})

describe('normalizeCell', () => {
  it('treats numeric text and numbers alike', () => {
    expect(normalizeCell('12.50')).toBe(normalizeCell(12.5))
    expect(normalizeCell(12.4999999)).toBe(normalizeCell('12.50'))
    expect(normalizeCell('0012')).toBe(normalizeCell(12))
  })
  it('keeps NULL distinct from text', () => {
    expect(normalizeCell(null)).not.toBe(normalizeCell('NULL'))
    expect(normalizeCell(null)).toBe(normalizeCell(undefined))
  })
})

describe('compareResults', () => {
  const expected = rs(['name', 'total'], [['a', '10.00'], ['b', '5.50'], ['b', '5.50'], [null, 1]])
  it('accepts the same rows in any order when order does not matter', () => {
    const actual = rs(['NAME', 'Total'], [[null, 1], ['b', 5.5], ['a', 10], ['b', '5.5']])
    expect(compareResults(expected, actual).status).toBe('correct')
  })
  it('respects duplicate rows', () => {
    const actual = rs(['name', 'total'], [['a', 10], ['b', 5.5], [null, 1]])
    const v = compareResults(expected, actual)
    expect(v.status).toBe('rows')
    if (v.status === 'rows') expect(v.missingCount).toBe(1)
  })
  it('reports unexpected rows', () => {
    const actual = rs(['name', 'total'], [['a', 10], ['b', 5.5], ['b', 5.5], [null, 1], ['c', 2]])
    const v = compareResults(expected, actual)
    expect(v.status).toBe('rows')
    if (v.status === 'rows') expect(v.unexpectedCount).toBe(1)
  })
  it('enforces order when required', () => {
    const actual = rs(['name', 'total'], [['b', 5.5], ['a', 10], ['b', 5.5], [null, 1]])
    expect(compareResults(expected, actual, { orderMatters: true }).status).toBe('order')
    expect(compareResults(expected, expected, { orderMatters: true }).status).toBe('correct')
  })
  it('checks the output structure', () => {
    expect(compareResults(expected, rs(['name'], [['a']])).status).toBe('structure')
    expect(compareResults(expected, rs(['name', 'amount'], expected.rows)).status).toBe('structure')
    expect(compareResults(expected, rs(['name', 'amount'], expected.rows), { checkColumnNames: false }).status).toBe('correct')
  })
})

describe('sqlText', () => {
  it('splits statements and ignores semicolons in strings and comments', () => {
    expect(splitStatements("SELECT 'a;b'; -- x;y\nSELECT 2;")).toHaveLength(2)
  })
  it('detects transaction control but not CASE ... END', () => {
    expect(hasTransactionControl('BEGIN; UPDATE products SET stock_quantity = 0; ROLLBACK;')).toBe(true)
    expect(hasTransactionControl("SELECT CASE WHEN 1=1 THEN 'begin' END FROM products")).toBe(false)
    expect(hasTransactionControl('select 1; commit')).toBe(true)
  })
  it('names commands', () => {
    expect(commandName('create or replace view v as select 1')).toBe('CREATE VIEW')
    expect(commandName('WITH x AS (SELECT 1) SELECT * FROM x')).toBe('SELECT')
    expect(commandName('create unique index i on t(a)')).toBe('CREATE INDEX')
  })
})

describe('runner against querylab_db', () => {
  let db: PGlite
  let pg: PgLike
  beforeAll(async () => {
    db = await createSeededDb()
    pg = db as unknown as PgLike
  })
  afterAll(async () => db.close())

  it('returns real rows, column names and duplicate column names', async () => {
    const out = await runSql(pg, 'SELECT c.customer_id, o.customer_id FROM customers c JOIN orders o ON o.customer_id = c.customer_id ORDER BY o.order_id LIMIT 3')
    expect(out.ok).toBe(true)
    if (out.ok) {
      expect(out.result?.columns.map((c) => c.name)).toEqual(['customer_id', 'customer_id'])
      expect(out.result?.rows).toHaveLength(3)
    }
  })

  it('reports readable errors with positions', async () => {
    const out = await runSql(pg, 'SELECT nam FROM customers')
    expect(out.ok).toBe(false)
    if (!out.ok) {
      expect(out.error.code).toBe('42703')
      expect(out.error.line).toBe(1)
    }
  })

  it('reports rows changed per statement in a multi-statement batch', async () => {
    const out = await runIsolated(pg, `BEGIN;
UPDATE products SET stock_quantity = stock_quantity - 1 WHERE product_id = 27;
UPDATE products SET stock_quantity = stock_quantity + 1 WHERE category_id = 4;
ROLLBACK;
SELECT COUNT(*) FROM products;`)
    expect(out.ok).toBe(true)
    expect(out.statements.map((s) => [s.command, s.rows])).toEqual([
      ['BEGIN', 0],
      ['UPDATE', 1],
      ['UPDATE', 10],
      ['ROLLBACK', 0],
      ['SELECT', 1],
    ])
  })

  it('isolated runs never change the database', async () => {
    const del = await runIsolated(pg, 'DELETE FROM returns; SELECT COUNT(*) AS n FROM returns')
    expect(del.ok && del.result?.rows[0][0]).toBe(0)
    const tx = await runIsolated(pg, 'BEGIN; DELETE FROM returns; COMMIT; SELECT COUNT(*) AS n FROM returns')
    expect(tx.ok && tx.result?.rows[0][0]).toBe(0)
    const after = await runSql(pg, 'SELECT COUNT(*) FROM returns')
    expect(after.ok && after.result?.rows[0][0]).toBe(120)
  })

  it('grades by result, not by SQL text', async () => {
    const reference = `SELECT d.department_name, COUNT(e.employee_id) AS employee_count
      FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id
      GROUP BY d.department_name`
    const correct = `SELECT department_name, (SELECT COUNT(*) FROM employees e WHERE e.department_id = d.department_id) AS employee_count
      FROM departments d ORDER BY 2 DESC`
    const wrong = `SELECT d.department_name, COUNT(*) AS employee_count FROM departments d
      JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_name`
    expect((await evaluateSubmission(pg, correct, reference)).verdict.status).toBe('correct')
    const v = (await evaluateSubmission(pg, wrong, reference)).verdict
    expect(v.status).toBe('rows')
    expect((await evaluateSubmission(pg, 'SELECT * FROM nowhere', reference)).verdict.status).toBe('error')
    expect((await evaluateSubmission(pg, 'CREATE TEMP TABLE t (x int)', reference)).verdict.status).toBe('no-result')
  })
})
