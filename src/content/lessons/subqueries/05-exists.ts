import type { Lesson } from '../../types'

export const existsLesson: Lesson = {
  id: 'exists',
  moduleId: 'subqueries',
  number: '3.5',
  title: 'EXISTS and NOT EXISTS',
  summary: 'Check whether related rows exist, with correlated subqueries that are clear, fast and safe with NULLs.',
  topics: ['EXISTS and NOT EXISTS'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: '`EXISTS (subquery)` is true when the subquery returns **at least one row**, and false when it returns none. It does not care what the rows contain, only whether there are any. `NOT EXISTS` is the opposite: true when there are no rows.',
    },
    {
      type: 'p',
      text: 'EXISTS is almost always **correlated**: the subquery refers to the current outer row (`WHERE o.customer_id = c.customer_id`). It reads like plain English: “customers for whom an order exists”, “departments for which no employee exists”.',
    },
  ],
  concepts: [
    {
      id: 'select-one',
      title: 'Why you often see SELECT 1',
      blocks: [
        {
          type: 'p',
          text: 'Because EXISTS only checks for rows, the select list of the subquery is ignored. `SELECT 1`, `SELECT *` and `SELECT o.order_id` behave the same. `SELECT 1` is a common convention that tells the reader “only existence matters”.',
        },
      ],
    },
    {
      id: 'exists-vs-in',
      title: 'EXISTS vs IN, NOT EXISTS vs NOT IN',
      blocks: [
        {
          type: 'table',
          headers: ['', 'IN / NOT IN', 'EXISTS / NOT EXISTS'],
          rows: [
            ['Correlated?', 'usually not', 'usually yes'],
            ['NULL in subquery', 'NOT IN returns no rows', 'not affected'],
            ['Several conditions to match', 'awkward', 'easy: put them all in the subquery WHERE'],
            ['Stops searching at first match', '—', 'yes'],
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          text: 'For “rows without a related row”, NOT EXISTS is the safest choice. LEFT JOIN … IS NULL gives the same result; pick whichever you read most easily.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT ...
FROM outer_table AS o
WHERE [NOT] EXISTS (SELECT 1
                    FROM inner_table AS i
                    WHERE i.fk = o.pk
                      AND <extra conditions>);`,
    parts: [
      { part: 'EXISTS ( ... )', meaning: 'True if the subquery returns any row.' },
      { part: 'NOT EXISTS ( ... )', meaning: 'True if the subquery returns no row.' },
      { part: 'i.fk = o.pk', meaning: 'The correlation that ties the subquery to the current outer row.' },
      { part: 'SELECT 1', meaning: 'Convention: the selected value is irrelevant.' },
    ],
  },
  examples: [
    {
      id: 'ex-returners',
      title: 'EXISTS: Canadian customers who returned something',
      problem: 'Find Canadian customers who have returned at least one item.',
      tables: ['customers', 'orders', 'order_items', 'returns'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name
FROM customers AS c
WHERE c.country = 'Canada'
  AND EXISTS (SELECT 1
              FROM orders AS o
              JOIN order_items AS oi ON oi.order_id = o.order_id
              JOIN returns AS r      ON r.order_item_id = oi.order_item_id
              WHERE o.customer_id = c.customer_id)
ORDER BY c.customer_id;`,
      explanation:
        'For each Canadian customer, the subquery looks for a return that belongs to one of their orders. As soon as one is found, EXISTS is true and the customer is kept, once.',
      lineNotes: [
        { code: 'EXISTS (SELECT 1 ...)', note: 'Only “is there at least one row?” matters.' },
        { code: 'WHERE o.customer_id = c.customer_id', note: 'Correlation to the current customer.' },
      ],
      whyRows: 'Seven Canadian customers have at least one return. Customers with several returns still appear only once.',
      expect: { rowCount: 7, firstRow: [31, 'Kevin', 'Wright'] },
    },
    {
      id: 'ex-empty-departments',
      title: 'NOT EXISTS: departments with nobody in them',
      problem: 'Which departments have no employees?',
      tables: ['departments', 'employees'],
      sql: `SELECT d.department_id,
       d.department_name
FROM departments AS d
WHERE NOT EXISTS (SELECT 1
                  FROM employees AS e
                  WHERE e.department_id = d.department_id)
ORDER BY d.department_id;`,
      explanation:
        'For each department, the subquery looks for an employee in it. Departments where it finds none are kept. The contractor with a NULL department does not disturb anything, unlike with NOT IN.',
      lineNotes: [{ code: 'NOT EXISTS', note: 'True when the subquery returns no row for this department.' }],
      whyRows: 'Research & Development (7) and Legal (8) have no employees: 2 rows.',
      expect: { rowCount: 2, firstRow: [7, 'Research & Development'] },
    },
    {
      id: 'ex-big-payment',
      title: 'EXISTS with several conditions',
      problem: 'Which customers have made at least one **completed** payment above **4,000**?',
      tables: ['customers', 'orders', 'payments'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name,
       c.country
FROM customers AS c
WHERE EXISTS (SELECT 1
              FROM orders AS o
              JOIN payments AS p ON p.order_id = o.order_id
              WHERE o.customer_id = c.customer_id
                AND p.amount > 4000
                AND p.payment_status = 'completed')
ORDER BY c.customer_id;`,
      explanation:
        'All the conditions that define a “qualifying payment” live inside the subquery. This is where EXISTS shines: the outer query stays simple, and no duplicates appear even if a customer has several large payments.',
      lineNotes: [
        { code: 'p.amount > 4000', note: 'Condition on the related row.' },
        { code: "p.payment_status = 'completed'", note: 'Another condition on the same row.' },
      ],
      whyRows: '16 customers have at least one completed payment above 4,000.',
      expect: { rowCount: 16, firstRow: [11, 'Susan', 'Miller', 'India'] },
    },
  ],
  mistakes: [
    {
      title: 'Forgetting the correlation',
      explanation:
        'Without `WHERE o.customer_id = c.customer_id`, the subquery asks “does any order anywhere have a return?”. That is true, so **every** customer is returned.',
      wrongSql: `SELECT COUNT(*) AS customers_found
FROM customers c
WHERE c.country = 'Canada'
  AND EXISTS (SELECT 1 FROM orders o
              JOIN order_items oi ON oi.order_id = o.order_id
              JOIN returns r ON r.order_item_id = oi.order_item_id);`,
      fixedSql: `SELECT COUNT(*) AS customers_found
FROM customers c
WHERE c.country = 'Canada'
  AND EXISTS (SELECT 1 FROM orders o
              JOIN order_items oi ON oi.order_id = o.order_id
              JOIN returns r ON r.order_item_id = oi.order_item_id
              WHERE o.customer_id = c.customer_id);`,
      runnable: true,
    },
    {
      title: 'Thinking the selected column matters',
      explanation:
        '`EXISTS (SELECT NULL FROM ...)` is still true when rows exist. EXISTS never looks at the values. If you need a value from the related table, you need a join or a scalar subquery instead.',
    },
  ],
  dialect: [
    {
      title: 'Portable everywhere',
      postgres: `WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)`,
      sqlServer: `WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)`,
      note: 'EXISTS and NOT EXISTS are identical in PostgreSQL, SQL Server, MySQL and Oracle, which makes them a good default in tests where you can choose the engine.',
    },
  ],
  recap: {
    concepts: [
      'EXISTS is true when the subquery returns at least one row.',
      'It is usually correlated to the outer row.',
      'NOT EXISTS is not affected by NULLs, unlike NOT IN.',
    ],
    syntax: ['WHERE EXISTS (SELECT 1 FROM t WHERE t.fk = o.pk)', 'WHERE NOT EXISTS (SELECT 1 FROM t WHERE t.fk = o.pk)'],
    takeaways: [
      'Use EXISTS for “has at least one …” and NOT EXISTS for “has no …”.',
      'Put all conditions on the related row inside the subquery.',
      'Never forget the correlation condition.',
    ],
  },
  references: ['pgSubquery', 'msSubqueries'],
  related: ['in-not-in', 'correlated-subqueries', 'left-join'],
}
