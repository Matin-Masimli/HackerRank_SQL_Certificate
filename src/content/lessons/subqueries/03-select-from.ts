import type { Lesson } from '../../types'

export const subqueriesSelectFrom: Lesson = {
  id: 'subqueries-select-from',
  moduleId: 'subqueries',
  number: '3.3',
  title: 'Subqueries in SELECT and in FROM',
  summary: 'Compute an extra value per row with a scalar subquery in SELECT, and build intermediate tables with derived tables in FROM.',
  topics: ['Subqueries in SELECT', 'Subqueries in FROM'],
  minutes: 20,
  intro: [
    {
      type: 'p',
      text: 'Subqueries are not limited to filters. In the **SELECT list**, a scalar subquery adds a computed column: “for each department, how many employees?”. In the **FROM clause**, a subquery becomes a temporary table, called a **derived table**, that the outer query can filter, join and aggregate again.',
    },
    {
      type: 'p',
      text: 'Derived tables are the standard way to do analysis in **two steps**: first summarise (totals per customer), then work with the summary (only customers above 10,000, ranked). They are also the clean fix for the fan-out problem from lesson 1.9.',
    },
  ],
  concepts: [
    {
      id: 'select-list',
      title: 'Scalar subqueries in the SELECT list',
      blocks: [
        {
          type: 'p',
          text: 'A subquery in SELECT must return **one value for each outer row**. It is usually correlated: it uses a column of the current outer row, like `WHERE e.department_id = d.department_id`. If it finds no rows, the value is NULL (for COUNT it is 0, because COUNT of nothing is 0).',
        },
      ],
    },
    {
      id: 'derived-tables',
      title: 'Derived tables in FROM',
      blocks: [
        {
          type: 'p',
          text: 'A derived table must have an **alias**: `FROM (SELECT ...) AS t`. Columns computed inside it need names (aliases) so the outer query can refer to them: `COUNT(*) AS orders`.',
        },
        {
          type: 'callout',
          tone: 'tip',
          text: 'You can also write a derived table as a common table expression: `WITH t AS (SELECT ...) SELECT ... FROM t`. It means the same thing and is often easier to read when there are several steps.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT d.name,
       (SELECT COUNT(*) FROM child c WHERE c.parent_id = d.id) AS child_count
FROM parent d;

SELECT t.key, t.total
FROM (SELECT key, SUM(amount) AS total
      FROM detail
      GROUP BY key) AS t
WHERE t.total > 1000;`,
    parts: [
      { part: '(SELECT COUNT(*) ... ) AS child_count', meaning: 'A scalar subquery in SELECT; one value per outer row.' },
      { part: 'FROM ( ... ) AS t', meaning: 'A derived table. The alias is required.' },
      { part: 'SUM(amount) AS total', meaning: 'Name every computed column inside the derived table.' },
      { part: 'WHERE t.total > 1000', meaning: 'Filter on the aggregated value, after the inner GROUP BY.' },
    ],
  },
  examples: [
    {
      id: 'sf-department-counts',
      title: 'Scalar subqueries in SELECT: department summary',
      problem: 'For every department, show the number of employees and the highest salary.',
      tables: ['departments', 'employees'],
      sql: `SELECT d.department_name,
       (SELECT COUNT(*)
        FROM employees AS e
        WHERE e.department_id = d.department_id) AS employee_count,
       (SELECT MAX(e.salary)
        FROM employees AS e
        WHERE e.department_id = d.department_id) AS top_salary
FROM departments AS d
ORDER BY d.department_id;`,
      explanation:
        'For each department row, the two correlated subqueries count and inspect the employees of **that** department. No GROUP BY is needed in the outer query, and every department appears, including empty ones.',
      lineNotes: [
        { code: 'WHERE e.department_id = d.department_id', note: 'Correlation to the current department.' },
        { code: 'COUNT(*) ... AS employee_count', note: 'COUNT over no rows is 0.' },
        { code: 'MAX(e.salary) ... AS top_salary', note: 'MAX over no rows is NULL.' },
      ],
      whyRows:
        'There are 8 departments, so 8 rows. Research & Development and Legal show 0 employees and a NULL top salary. Sales is the largest department with 11 people.',
      expect: { rowCount: 8, firstRow: ['Executive', 2, '215000.00'] },
    },
    {
      id: 'sf-derived-top-customers',
      title: 'A derived table: customers who paid more than 10,000',
      problem: 'Find the customers whose completed payments add up to more than 10,000, with their number of paid orders.',
      tables: ['orders', 'payments', 'customers'],
      sql: `SELECT t.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       t.paid_orders,
       t.total_paid
FROM (SELECT o.customer_id,
             COUNT(*)      AS paid_orders,
             SUM(p.amount) AS total_paid
      FROM orders AS o
      JOIN payments AS p ON p.order_id = o.order_id
      WHERE p.payment_status = 'completed'
      GROUP BY o.customer_id) AS t
JOIN customers AS c ON c.customer_id = t.customer_id
WHERE t.total_paid > 10000
ORDER BY t.total_paid DESC;`,
      explanation:
        'Step 1 (inside): one row per customer with their paid orders and total. Step 2 (outside): keep customers above 10,000 and join the customer table for the name. The derived table behaves like a real table called `t`.',
      lineNotes: [
        { code: 'FROM ( ... ) AS t', note: 'The summary table: one row per customer.' },
        { code: 'JOIN customers AS c ON c.customer_id = t.customer_id', note: 'You can join a derived table like any table.' },
        { code: 'WHERE t.total_paid > 10000', note: 'Filters the summary rows (this could also be HAVING inside).' },
      ],
      whyRows: 'Six customers have paid more than 10,000. Noah Morris leads with 14,876.10 over 8 orders.',
      expect: { rowCount: 6, firstRow: [124, 'Noah Morris', 8, '14876.10'] },
    },
    {
      id: 'sf-two-level-aggregation',
      title: 'Aggregating an aggregate: average lines per order',
      problem: 'For each order status, how many lines does an order have on average, and what is the maximum?',
      tables: ['orders', 'order_items'],
      sql: `SELECT per_order.order_status,
       ROUND(AVG(per_order.line_count), 2) AS avg_lines,
       MAX(per_order.line_count)           AS max_lines
FROM (SELECT o.order_id,
             o.order_status,
             COUNT(*) AS line_count
      FROM orders AS o
      JOIN order_items AS oi ON oi.order_id = o.order_id
      GROUP BY o.order_id, o.order_status) AS per_order
GROUP BY per_order.order_status
ORDER BY per_order.order_status;`,
      explanation:
        'You cannot write `AVG(COUNT(*))` in one query. The derived table first counts lines per order; the outer query then averages those counts per status. This “aggregate twice” pattern is very common in test questions.',
      lineNotes: [
        { code: 'COUNT(*) AS line_count', note: 'Inner level: one number per order.' },
        { code: 'AVG(per_order.line_count)', note: 'Outer level: average of those numbers per status.' },
      ],
      whyRows: 'There are 5 different order statuses, so 5 rows. Delivered orders have 2.46 lines on average; no order has more than 5 lines.',
      expect: { rowCount: 5, firstRow: ['cancelled', '2.35', 5] },
    },
  ],
  mistakes: [
    {
      title: 'Derived table without an alias',
      explanation: 'PostgreSQL 16 and later accept a FROM subquery without an alias, but many other databases (and older PostgreSQL versions) do not. Always give it a name.',
    },
    {
      title: 'Nesting aggregate functions',
      explanation: 'Aggregates cannot be nested in one query level. Compute the inner aggregate in a derived table first.',
      wrongSql: `SELECT AVG(COUNT(*)) FROM order_items GROUP BY order_id;`,
      fixedSql: `SELECT ROUND(AVG(line_count), 2) AS avg_lines
FROM (SELECT order_id, COUNT(*) AS line_count
      FROM order_items GROUP BY order_id) AS t;`,
      runnable: true,
    },
    {
      title: 'A SELECT-list subquery that returns several rows',
      explanation:
        'A subquery in SELECT must return one value per outer row. Without the correlation (or an aggregate) it returns many rows and the query fails.',
      wrongSql: `SELECT d.department_name,
       (SELECT e.last_name FROM employees e WHERE e.department_id = d.department_id) AS member
FROM departments d;`,
      fixedSql: `SELECT d.department_name,
       (SELECT MIN(e.last_name) FROM employees e WHERE e.department_id = d.department_id) AS first_member
FROM departments d;`,
      runnable: true,
    },
  ],
  recap: {
    concepts: [
      'Scalar subqueries in SELECT add one computed value per row.',
      'Derived tables in FROM are temporary result tables with an alias.',
      'Two-step analysis (aggregate, then aggregate or filter again) needs a derived table.',
    ],
    syntax: ['(SELECT COUNT(*) FROM e WHERE e.fk = d.pk) AS cnt', 'FROM (SELECT ... GROUP BY ...) AS t', 'WITH t AS (SELECT ...) SELECT ... FROM t'],
    takeaways: [
      'Give every derived table and computed column a name.',
      'Use a derived table to aggregate twice; never nest aggregates.',
      'SELECT-list subqueries keep every outer row, like a LEFT JOIN with aggregation.',
    ],
  },
  references: ['pgSubqueryFrom', 'pgScalarSubquery', 'pgSelect', 'msSubqueries'],
  related: ['joins-aggregation', 'nested-aggregate-subqueries'],
}
