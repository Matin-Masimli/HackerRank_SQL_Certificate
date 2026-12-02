import type { Lesson } from '../../types'

export const joinVsSubquery: Lesson = {
  id: 'join-vs-subquery',
  moduleId: 'subqueries',
  number: '3.9',
  title: 'JOIN vs subquery, and common subquery mistakes',
  summary: 'Decide when a join and when a subquery is the better tool, and avoid the NULL and duplicate traps that cause wrong answers.',
  topics: ['JOIN vs Subquery: when to use each', 'Common subquery mistakes and NULL-related issues'],
  minutes: 20,
  intro: [
    {
      type: 'p',
      text: 'Many questions can be answered either with a join or with a subquery. Both are correct SQL, but they behave differently with **duplicates** and **NULLs**, and one is usually clearer for a given question. Choosing well saves you from subtle wrong answers under time pressure.',
    },
  ],
  concepts: [
    {
      id: 'decision',
      title: 'Which one should I use?',
      blocks: [
        {
          type: 'table',
          headers: ['Situation', 'Prefer', 'Why'],
          rows: [
            ['You need columns from both tables', 'JOIN', 'A WHERE subquery can only filter; it cannot add columns.'],
            ['You only filter on “has / has no related row”', 'EXISTS / NOT EXISTS', 'No duplicates, NULL-safe, reads like the question.'],
            ['Compare with an aggregate (average, max)', 'Subquery', 'The aggregate is computed separately and compared.'],
            ['Compare with a per-group aggregate', 'Correlated subquery, or JOIN to a derived table', 'Both work; the derived table is often faster on big data.'],
            ['Summaries from several one-to-many tables', 'Derived tables, then JOIN', 'Avoids fan-out.'],
          ],
        },
      ],
    },
    {
      id: 'mistake-checklist',
      title: 'A checklist of common subquery mistakes',
      blocks: [
        {
          type: 'list',
          items: [
            '`NOT IN` over a column that can be NULL → returns nothing. Use NOT EXISTS.',
            '`=` with a subquery that can return several rows → runtime error. Use IN or an aggregate.',
            'Missing correlation in EXISTS → condition is true for every row.',
            'Same alias inside and outside → accidental self-comparison.',
            'Joining instead of EXISTS → duplicated rows. Add DISTINCT or switch to EXISTS.',
            '`> ALL` on an empty list → true for every row.',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `-- filter only: EXISTS
SELECT c.* FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);

-- need order columns too: JOIN
SELECT c.customer_id, o.order_id, o.order_date
FROM customers c JOIN orders o ON o.customer_id = c.customer_id;`,
    parts: [
      { part: 'EXISTS', meaning: 'One output row per customer, whatever the number of orders.' },
      { part: 'JOIN', meaning: 'One output row per (customer, order) pair, with columns from both.' },
    ],
  },
  examples: [
    {
      id: 'jv-join-duplicates',
      title: 'A join duplicates the outer rows',
      problem: 'Which Dutch customers ordered since 1 November 2024? First attempt with a join:',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands'
  AND o.order_date >= '2024-11-01'
ORDER BY c.customer_id;`,
      explanation: 'The join returns one row per matching **order**. A customer with two recent orders appears twice, which is not what “which customers” asks for.',
      lineNotes: [{ code: 'JOIN orders AS o', note: 'One row per order, so customers repeat.' }],
      whyRows: 'Six customers qualify, but Hannah (311) placed two orders in the period, so the join returns 7 rows.',
      expect: { rowCount: 7, firstRow: [55, 'Lisa'] },
    },
    {
      id: 'jv-exists',
      title: 'The same question with EXISTS',
      problem: 'Same question: which Dutch customers ordered since 1 November 2024?',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name
FROM customers AS c
WHERE c.country = 'Netherlands'
  AND EXISTS (SELECT 1
              FROM orders AS o
              WHERE o.customer_id = c.customer_id
                AND o.order_date >= '2024-11-01')
ORDER BY c.customer_id;`,
      explanation: 'EXISTS tests each customer once, so each customer appears once. `SELECT DISTINCT` on the join would also work, but EXISTS expresses the question directly.',
      lineNotes: [{ code: 'AND EXISTS ( ... )', note: 'A yes/no test per customer: no duplicates.' }],
      whyRows: 'The same six customers, each once: 6 rows.',
      expect: { rowCount: 6, firstRow: [55, 'Lisa'] },
    },
    {
      id: 'jv-derived-join',
      title: 'Join to a derived table instead of a correlated subquery',
      problem: 'For David Mitchell (customer 128), which of his paid orders were above his own average payment?',
      tables: ['orders', 'payments'],
      sql: `SELECT o.order_id,
       p.amount,
       ROUND(a.avg_amount, 2) AS customer_avg
FROM orders AS o
JOIN payments AS p ON p.order_id = o.order_id
JOIN (SELECT o2.customer_id, AVG(p2.amount) AS avg_amount
      FROM orders AS o2
      JOIN payments AS p2 ON p2.order_id = o2.order_id
      GROUP BY o2.customer_id) AS a
  ON a.customer_id = o.customer_id
WHERE o.customer_id = 128
  AND p.amount > a.avg_amount
ORDER BY o.order_id;`,
      explanation:
        'Instead of a correlated subquery, the derived table `a` computes every customer’s average once, and a join attaches it to each order. Because it is a join, we can also **show** the average as a column, which a WHERE subquery cannot do.',
      lineNotes: [
        { code: 'JOIN ( ... GROUP BY o2.customer_id ) AS a', note: 'One row per customer with their average payment.' },
        { code: 'p.amount > a.avg_amount', note: 'Same comparison a correlated subquery would make.' },
      ],
      whyRows: 'David’s average payment is 1,287.10. Four of his payments are above it: orders 367, 413, 823 and 890.',
      expect: { rowCount: 4, firstRow: [367, '3155.65', '1287.10'] },
    },
  ],
  mistakes: [
    {
      title: 'NOT IN with NULLs (again)',
      explanation:
        'This is the mistake that costs the most points. Searching for customers in a list that contains NULL returns nothing. `customers.city` has NULLs, so the second query below silently returns no rows.',
      wrongSql: `SELECT COUNT(*) AS cities_without_customers
FROM (VALUES ('Paris'), ('Atlantis')) AS t(city)
WHERE t.city NOT IN (SELECT city FROM customers);`,
      fixedSql: `SELECT COUNT(*) AS cities_without_customers
FROM (VALUES ('Paris'), ('Atlantis')) AS t(city)
WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.city = t.city);`,
      runnable: true,
    },
    {
      title: 'Join that silently changes the grain',
      explanation:
        'Turning an EXISTS filter into a join multiplies outer rows. Totals computed afterwards (SUM of the outer table) are inflated. If you only filter, keep EXISTS.',
      wrongSql: `SELECT SUM(c.customer_id) AS checksum
FROM customers c JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands';`,
      fixedSql: `SELECT SUM(c.customer_id) AS checksum
FROM customers c
WHERE c.country = 'Netherlands'
  AND EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);`,
      runnable: true,
    },
    {
      title: 'Subquery returns more than one row',
      explanation: 'Before using `=`, ask whether the subquery is guaranteed to return one row (an aggregate, or a filter on a unique key). Otherwise use IN.',
    },
  ],
  recap: {
    concepts: [
      'Joins add columns and can duplicate rows; WHERE subqueries only filter.',
      'EXISTS/NOT EXISTS answer “has / has no …” without duplicates and NULL problems.',
      'A join to a derived table can replace a correlated subquery and expose the computed value.',
    ],
    syntax: ['WHERE EXISTS (SELECT 1 FROM t WHERE t.fk = o.pk)', 'JOIN (SELECT key, AVG(x) AS avg_x FROM t GROUP BY key) a ON a.key = o.key'],
    takeaways: [
      'Need columns from both tables? Join. Only filtering? EXISTS or IN.',
      'Never use NOT IN on a nullable column.',
      'After any join, re-check the grain before aggregating.',
      'Both forms are valid in tests: choose the one you can verify fastest.',
    ],
  },
  references: ['pgSubquery', 'pgJoinedTables', 'msSubqueries', 'msJoins'],
  related: ['in-not-in', 'exists', 'joins-aggregation'],
}
