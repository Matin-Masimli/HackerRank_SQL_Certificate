import type { Lesson } from '../../types'

export const subqueriesWhere: Lesson = {
  id: 'subqueries-where',
  moduleId: 'subqueries',
  number: '3.2',
  title: 'Subqueries in WHERE: scalar, single-row and multiple-row',
  summary: 'Match the comparison operator to what the subquery returns: one value, one row, or many rows.',
  topics: ['Subqueries in WHERE', 'Scalar subqueries', 'Single-row and multiple-row subqueries'],
  minutes: 18,
  intro: [
    {
      type: 'p',
      text: 'The WHERE clause is the most common place for a subquery. What you can write depends on **how many rows and columns** the subquery returns. Getting this right avoids the error “more than one row returned by a subquery used as an expression”.',
    },
  ],
  concepts: [
    {
      id: 'scalar',
      title: 'Scalar subqueries: exactly one value',
      blocks: [
        {
          type: 'p',
          text: 'A **scalar subquery** returns one row with one column. It can be used anywhere a single value is allowed, with operators like `=`, `<>`, `>`, `<`. Aggregate functions without GROUP BY (`AVG`, `MAX`, `COUNT`) always return exactly one row, so they make safe scalar subqueries.',
        },
        {
          type: 'p',
          text: 'If a scalar subquery returns **no rows**, its value is NULL, and a comparison with NULL is never true. If it returns **more than one row**, PostgreSQL stops with an error.',
        },
      ],
    },
    {
      id: 'single-vs-multi',
      title: 'Single-row vs multiple-row subqueries',
      blocks: [
        {
          type: 'table',
          headers: ['Subquery returns', 'Called', 'Use with'],
          rows: [
            ['1 row, 1 column', 'scalar / single-row', '`=`, `<>`, `<`, `>`, `<=`, `>=`'],
            ['many rows, 1 column', 'multiple-row', '`IN`, `NOT IN`, `= ANY`, `> ALL`, …'],
            ['any rows', '—', '`EXISTS`, `NOT EXISTS`'],
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          text: 'A subquery that returns one row **today** may return several rows tomorrow (for example, when two employees have the same name). If more than one row is possible, use IN instead of `=`.',
        },
      ],
    },
  ],
  syntax: {
    sql: `-- single value
WHERE column = (SELECT single_value FROM ... )
-- many values
WHERE column IN (SELECT one_column FROM ... )`,
    parts: [
      { part: '= ( ... )', meaning: 'The subquery must return at most one row.' },
      { part: 'IN ( ... )', meaning: 'The subquery may return any number of rows (one column).' },
      { part: 'AVG / MAX / COUNT', meaning: 'Aggregates without GROUP BY always produce one row: a safe scalar subquery.' },
    ],
  },
  examples: [
    {
      id: 'sw-same-department',
      title: 'Single-row subquery: same department as a colleague',
      problem: 'List everyone who works in the same department as Rachel Adams.',
      tables: ['employees'],
      sql: `SELECT e.employee_id,
       e.first_name,
       e.last_name
FROM employees AS e
WHERE e.department_id = (SELECT department_id
                         FROM employees
                         WHERE first_name = 'Rachel'
                           AND last_name  = 'Adams')
ORDER BY e.employee_id;`,
      explanation:
        'The subquery finds Rachel’s department_id (4). There is only one Rachel Adams, so it returns one row and `=` is allowed. The outer query then lists everyone in department 4, including Rachel herself.',
      lineNotes: [
        { code: '(SELECT department_id ... )', note: 'Returns one value: 4.' },
        { code: 'e.department_id = ( ... )', note: 'A single-row comparison.' },
      ],
      whyRows: 'Customer Support (department 4) has three employees: Rachel Adams, Ben Torres and Chloe Nguyen.',
      expect: { rowCount: 3, firstRow: [16, 'Rachel', 'Adams'] },
    },
    {
      id: 'sw-above-average-payment',
      title: 'Scalar aggregate subquery: unusually large payments',
      problem: 'Which completed payments in the last days of December 2024 were larger than the average completed payment?',
      tables: ['payments'],
      sql: `SELECT p.payment_id,
       p.order_id,
       p.amount
FROM payments AS p
WHERE p.payment_status = 'completed'
  AND p.payment_date >= '2024-12-20'
  AND p.amount > (SELECT AVG(amount)
                  FROM payments
                  WHERE payment_status = 'completed')
ORDER BY p.amount DESC;`,
      explanation:
        'The subquery calculates the average of all completed payments (927.87). The outer query filters recent completed payments and keeps those above that average.',
      lineNotes: [
        { code: "WHERE payment_status = 'completed'", note: 'Appears twice: once for the average, once for the outer rows. They are independent.' },
        { code: 'p.amount > (SELECT AVG(amount) ...)', note: 'Compare each payment with one number.' },
      ],
      whyRows: 'Eight completed payments from 20 December onwards exceed 927.87. The largest is payment 845 for order 891 (2,679.95).',
      expect: { rowCount: 8, firstRow: [845, 891, '2679.95'] },
    },
    {
      id: 'sw-multi-row',
      title: 'Multiple-row subquery with IN',
      problem: 'Customer success wants to contact French customers who have returned at least one item.',
      tables: ['customers', 'orders', 'order_items', 'returns'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name
FROM customers AS c
WHERE c.country = 'France'
  AND c.customer_id IN (SELECT o.customer_id
                        FROM returns AS r
                        JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
                        JOIN orders AS o       ON o.order_id = oi.order_id)
ORDER BY c.customer_id;`,
      explanation:
        'The subquery returns the customer id of every return: many rows, possibly with repeats. IN only asks “is this customer in the list?”, so repeats do not create duplicate output rows.',
      lineNotes: [
        { code: 'IN (SELECT o.customer_id FROM returns ...)', note: 'A multiple-row subquery; a join inside it is fine.' },
        { code: "c.country = 'France'", note: 'Outer filter.' },
      ],
      whyRows: 'Eight French customers have at least one return. A customer with two returns still appears once, because each customer row is tested once.',
      expect: { rowCount: 8, firstRow: [64, 'Paul', 'Lewis'] },
    },
  ],
  mistakes: [
    {
      title: 'Using = with a subquery that returns several rows',
      explanation:
        'Sales has 11 employees, so this subquery returns 11 salaries and PostgreSQL raises “more than one row returned by a subquery used as an expression”. Use IN, or an aggregate such as MAX.',
      wrongSql: `SELECT first_name, last_name FROM employees
WHERE salary = (SELECT salary FROM employees WHERE department_id = 2);`,
      fixedSql: `SELECT first_name, last_name FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees WHERE department_id = 2);`,
      runnable: true,
    },
    {
      title: 'A scalar subquery that returns no row',
      explanation:
        'If nobody matches inside the subquery, its value is NULL and the outer comparison is never true. The query returns nothing, without an error. Check spelling and case in subquery filters.',
      wrongSql: `SELECT first_name FROM employees
WHERE department_id = (SELECT department_id FROM employees WHERE last_name = 'adams');`,
      fixedSql: `SELECT first_name FROM employees
WHERE department_id = (SELECT department_id FROM employees WHERE last_name = 'Adams');`,
      runnable: true,
    },
    {
      title: 'Returning two columns where one is expected',
      explanation: 'A subquery after `=` or `IN` must return exactly one column. `(SELECT customer_id, country FROM ...)` fails with “subquery has too many columns”.',
    },
  ],
  dialect: [
    {
      title: 'Same rules in SQL Server',
      postgres: `SELECT name FROM t WHERE x = (SELECT MAX(x) FROM t);`,
      sqlServer: `SELECT name FROM t WHERE x = (SELECT MAX(x) FROM t);`,
      note: 'SQL Server raises a similar error (“Subquery returned more than 1 value…”) when a subquery used with `=` returns several rows.',
    },
  ],
  recap: {
    concepts: [
      'Scalar subqueries return one value and work with comparison operators.',
      'Multiple-row subqueries need IN, ANY, ALL or EXISTS.',
      'An empty scalar subquery returns NULL.',
    ],
    syntax: ['WHERE x = (SELECT MAX(x) FROM t)', 'WHERE id IN (SELECT id FROM t)'],
    takeaways: [
      'Ask: how many rows can this subquery return? Then choose the operator.',
      'Aggregates without GROUP BY make safe scalar subqueries.',
      'Prefer IN when more than one row is possible.',
    ],
  },
  references: ['pgScalarSubquery', 'pgSubquery', 'msSubqueries'],
  related: ['understanding-subqueries', 'in-not-in'],
}
