import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createSeededDb } from './helpers/db'
import { readSeedVersion, resetDatabase, SEED_VERSION } from '../src/db/seedDatabase'
import { schemaSql, seedSql } from './helpers/db'

let db: PGlite
const one = async <T = number>(sql: string): Promise<T> => {
  const r = await db.query<Record<string, T>>(sql)
  return Object.values(r.rows[0])[0]
}

beforeAll(async () => {
  db = await createSeededDb()
})
afterAll(async () => {
  await db.close()
})

describe('querylab_db seed data', () => {
  it('has the documented row counts', async () => {
    const expected: Record<string, number> = {
      customers: 350, departments: 8, employees: 24, categories: 12, products: 100,
      orders: 900, order_items: 2200, payments: 850, returns: 120,
    }
    for (const [table, count] of Object.entries(expected)) {
      expect(await one(`SELECT COUNT(*) FROM ${table}`), table).toBe(count)
    }
  })

  it('marks the seed version', async () => {
    expect(await readSeedVersion(db)).toBe(SEED_VERSION)
  })

  it('contains customers without orders', async () => {
    expect(await one(`SELECT COUNT(*) FROM customers c WHERE NOT EXISTS
      (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)`)).toBe(40)
  })

  it('contains products that were never ordered and a category without products', async () => {
    expect(await one(`SELECT COUNT(*) FROM products p WHERE NOT EXISTS
      (SELECT 1 FROM order_items oi WHERE oi.product_id = p.product_id)`)).toBe(8)
    expect(await one(`SELECT COUNT(*) FROM categories c WHERE NOT EXISTS
      (SELECT 1 FROM products p WHERE p.category_id = c.category_id)`)).toBe(1)
    expect(await one(`SELECT COUNT(*) FROM products WHERE category_id IS NULL`)).toBe(2)
  })

  it('has an employee hierarchy with useful edge cases', async () => {
    expect(await one(`SELECT COUNT(*) FROM employees WHERE manager_id IS NULL`)).toBe(1)
    expect(await one(`SELECT COUNT(*) FROM employees WHERE department_id IS NULL`)).toBe(1)
    expect(await one(`SELECT COUNT(*) FROM departments d WHERE NOT EXISTS
      (SELECT 1 FROM employees e WHERE e.department_id = d.department_id)`)).toBe(2)
    expect(await one(`SELECT COUNT(*) FROM employees e WHERE NOT EXISTS
      (SELECT 1 FROM employees s WHERE s.manager_id = e.employee_id)`)).toBeGreaterThan(10)
    // depth of the hierarchy = 4 levels
    expect(await one(`WITH RECURSIVE t AS (
        SELECT employee_id, 1 AS lvl FROM employees WHERE manager_id IS NULL
        UNION ALL SELECT e.employee_id, t.lvl + 1 FROM employees e JOIN t ON e.manager_id = t.employee_id)
      SELECT MAX(lvl) FROM t`)).toBe(4)
    // sales rep 15 has no orders yet
    expect(await one(`SELECT COUNT(*) FROM orders WHERE sales_rep_id = 15`)).toBe(0)
  })

  it('has orders without payments and payments that are not completed', async () => {
    expect(await one(`SELECT COUNT(*) FROM orders o WHERE NOT EXISTS
      (SELECT 1 FROM payments p WHERE p.order_id = o.order_id)`)).toBe(50)
    expect(await one(`SELECT COUNT(*) FROM payments WHERE payment_status <> 'completed'`)).toBeGreaterThan(30)
  })

  it('has multi-item orders, web orders and NULLs in optional columns', async () => {
    expect(await one(`SELECT COUNT(*) FROM (SELECT order_id FROM order_items GROUP BY order_id HAVING COUNT(*) > 1) x`))
      .toBeGreaterThan(400)
    expect(await one(`SELECT COUNT(*) FROM orders WHERE sales_rep_id IS NULL`)).toBeGreaterThan(100)
    expect(await one(`SELECT COUNT(*) FROM customers WHERE city IS NULL`)).toBeGreaterThan(5)
    expect(await one(`SELECT COUNT(*) FROM customers WHERE customer_segment IS NULL`)).toBeGreaterThan(5)
    expect(await one(`SELECT COUNT(*) FROM returns WHERE return_reason IS NULL`)).toBeGreaterThan(5)
  })

  it('is internally consistent', async () => {
    // orders never happen before the customer signed up
    expect(await one(`SELECT COUNT(*) FROM orders o JOIN customers c USING (customer_id)
      WHERE o.order_date < c.signup_date`)).toBe(0)
    // order dates are in 2023-2024
    expect(await one(`SELECT COUNT(*) FROM orders WHERE order_date NOT BETWEEN '2023-01-01' AND '2024-12-31'`)).toBe(0)
    // payment amounts equal the order totals
    expect(await one(`SELECT COUNT(*) FROM payments p JOIN (
        SELECT order_id, ROUND(SUM(quantity * unit_price * (1 - discount_percentage / 100)), 2) AS total
        FROM order_items GROUP BY order_id) t USING (order_id) WHERE p.amount <> t.total`)).toBe(0)
    // payments never before the order
    expect(await one(`SELECT COUNT(*) FROM payments p JOIN orders o USING (order_id)
      WHERE p.payment_date < o.order_date`)).toBe(0)
    // returns come after delivery and never exceed the bought quantity
    expect(await one(`SELECT COUNT(*) FROM returns r JOIN order_items oi USING (order_item_id)
      JOIN orders o USING (order_id) WHERE r.return_date <= o.order_date OR r.quantity > oi.quantity
      OR o.order_status <> 'delivered'`)).toBe(0)
    // sales reps were hired before their orders
    expect(await one(`SELECT COUNT(*) FROM orders o JOIN employees e ON e.employee_id = o.sales_rep_id
      WHERE e.hire_date > o.order_date`)).toBe(0)
  })

  it('can be reset after the learner changes it', async () => {
    await db.exec(`DELETE FROM returns; CREATE TABLE scratch (x int); CREATE VIEW v AS SELECT 1 AS one;
      CREATE SCHEMA sandbox; CREATE TABLE sandbox.t (y int);`)
    expect(await one(`SELECT COUNT(*) FROM returns`)).toBe(0)
    await resetDatabase(db, schemaSql, seedSql)
    expect(await one(`SELECT COUNT(*) FROM returns`)).toBe(120)
    expect(await one(`SELECT COUNT(*) FROM pg_tables WHERE tablename = 'scratch'`)).toBe(0)
    expect(await one(`SELECT COUNT(*) FROM pg_namespace WHERE nspname = 'sandbox'`)).toBe(0)
    expect(await readSeedVersion(db)).toBe(SEED_VERSION)
  })
})
