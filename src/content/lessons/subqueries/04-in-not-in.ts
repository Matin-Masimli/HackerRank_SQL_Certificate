import type { Lesson } from '../../types'

export const inNotIn: Lesson = {
  id: 'in-not-in',
  moduleId: 'subqueries',
  number: '3.4',
  title: 'IN and NOT IN (and the NULL trap)',
  summary: 'Test membership in a list returned by a subquery, and avoid the classic NOT IN + NULL mistake.',
  topics: ['IN and NOT IN'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: '`x IN (subquery)` is true when x equals at least one value returned by the subquery. `x NOT IN (subquery)` is meant to be true when x equals none of them. IN is one of the most readable ways to say “rows that have a related row somewhere else”.',
    },
    {
      type: 'callout',
      tone: 'warning',
      title: 'The most famous subquery bug',
      text: 'If the subquery of a NOT IN returns even **one NULL**, NOT IN can never be true, and the query returns **no rows at all**. This lesson shows it on real data and explains the fix.',
    },
  ],
  concepts: [
    {
      id: 'in-logic',
      title: 'How IN works',
      blocks: [
        {
          type: 'p',
          text: '`x IN (a, b, c)` means `x = a OR x = b OR x = c`. It does not matter how many times a value appears in the list, so IN never duplicates outer rows (a join can).',
        },
      ],
    },
    {
      id: 'not-in-null',
      title: 'Why NOT IN fails with NULL',
      blocks: [
        {
          type: 'p',
          text: '`x NOT IN (a, b, NULL)` means `x <> a AND x <> b AND x <> NULL`. The last part, `x <> NULL`, is **unknown**. An AND that contains unknown can only be false or unknown, never true. So no row passes the filter.',
        },
        {
          type: 'table',
          headers: ['Expression', 'Result'],
          rows: [
            ['5 NOT IN (1, 2)', 'true'],
            ['5 NOT IN (1, 2, NULL)', 'unknown → row removed'],
            ['1 NOT IN (1, 2, NULL)', 'false'],
          ],
        },
        {
          type: 'list',
          items: [
            'Fix 1: filter NULLs inside the subquery: `WHERE sales_rep_id IS NOT NULL`.',
            'Fix 2 (recommended): use `NOT EXISTS`, which is not affected by NULLs (lesson 3.5).',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `WHERE column IN     (SELECT col FROM t WHERE ...)
WHERE column NOT IN (SELECT col FROM t WHERE col IS NOT NULL)
WHERE column IN     ('a', 'b', 'c')   -- a literal list`,
    parts: [
      { part: 'IN (subquery)', meaning: 'True if the value matches any returned value.' },
      { part: 'NOT IN (subquery)', meaning: 'True only if the value matches none of them **and** none of them is NULL.' },
      { part: 'col IS NOT NULL', meaning: 'Makes NOT IN safe by removing NULLs from the list.' },
    ],
  },
  examples: [
    {
      id: 'in-shipped-japan',
      title: 'IN: foreign customers who shipped to Japan',
      problem: 'Which customers who do not live in Japan have sent an order to Japan?',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name
FROM customers AS c
WHERE c.customer_id IN (SELECT o.customer_id
                        FROM orders AS o
                        WHERE o.shipping_country = 'Japan')
  AND c.country <> 'Japan'
ORDER BY c.customer_id;`,
      explanation:
        'The subquery lists the customer of every order shipped to Japan. The outer query keeps non-Japanese customers whose id is in that list. Even if a customer sent several orders to Japan, they appear once.',
      lineNotes: [
        { code: "WHERE o.shipping_country = 'Japan'", note: 'Inner filter: the list of customers.' },
        { code: "c.country <> 'Japan'", note: 'Outer filter: only customers living elsewhere.' },
      ],
      whyRows: 'Three customers abroad (148, 169 and 225) sent orders to Japan.',
      expect: { rowCount: 3, firstRow: [148, 'Liam', 'Walker'] },
    },
    {
      id: 'in-not-in-trap',
      title: 'NOT IN with a NULL in the list returns nothing',
      problem: 'HR asks: which employees have never been the sales rep on any order? A first attempt:',
      tables: ['employees', 'orders'],
      sql: `SELECT e.employee_id,
       e.first_name,
       e.last_name
FROM employees AS e
WHERE e.employee_id NOT IN (SELECT o.sales_rep_id
                            FROM orders AS o);`,
      explanation:
        '`orders.sales_rep_id` is NULL for every web order. The subquery therefore contains NULL, so `employee_id NOT IN (...)` is never true. The query runs without error and returns **zero** rows, which is clearly wrong: most employees never handle orders.',
      lineNotes: [
        { code: 'SELECT o.sales_rep_id FROM orders', note: 'Contains 367 NULLs (web orders).' },
        { code: 'NOT IN ( ... )', note: '`x <> NULL` is unknown, so the whole condition is never true.' },
      ],
      whyRows: 'No rows are returned at all. The next example shows the correct version.',
      expect: { rowCount: 0 },
    },
    {
      id: 'in-not-in-fixed',
      title: 'The fixed NOT IN',
      problem: 'The same question, with NULLs removed from the subquery.',
      tables: ['employees', 'orders'],
      sql: `SELECT e.employee_id,
       e.first_name,
       e.last_name
FROM employees AS e
WHERE e.employee_id NOT IN (SELECT o.sales_rep_id
                            FROM orders AS o
                            WHERE o.sales_rep_id IS NOT NULL)
ORDER BY e.employee_id;`,
      explanation: 'With `IS NOT NULL` inside the subquery, the list contains only real employee ids and NOT IN works as intended.',
      lineNotes: [{ code: 'WHERE o.sales_rep_id IS NOT NULL', note: 'Removes the NULLs that broke the previous query.' }],
      whyRows: 'Seven employees (8–14) have handled orders, so the other 17 of the 24 employees are returned, including the new rep Hannah Weiss (15).',
      expect: { rowCount: 17, firstRow: [1, 'Eleanor', 'Vance'] },
    },
  ],
  mistakes: [
    {
      title: 'NOT IN over a nullable column',
      explanation: 'Before writing NOT IN, check whether the subquery column can be NULL (see the Database Explorer). If it can, filter NULLs out or use NOT EXISTS.',
      wrongSql: `SELECT COUNT(*) AS never_rep
FROM employees e
WHERE e.employee_id NOT IN (SELECT sales_rep_id FROM orders);`,
      fixedSql: `SELECT COUNT(*) AS never_rep
FROM employees e
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.sales_rep_id = e.employee_id);`,
      runnable: true,
    },
    {
      title: 'Replacing IN with a JOIN and getting duplicates',
      explanation:
        'Rewriting `IN (SELECT customer_id FROM orders ...)` as a join returns each customer once **per matching order**. Add DISTINCT, or keep IN/EXISTS when you only need columns from one table.',
    },
    {
      title: 'Comparing columns of different meaning',
      explanation:
        '`WHERE customer_id IN (SELECT order_id FROM ...)` runs, because both are integers, but compares unrelated ids. Make sure the subquery returns the same kind of key.',
    },
  ],
  recap: {
    concepts: [
      'IN = “equals any value in the list”; it never duplicates outer rows.',
      'NOT IN returns nothing if the list contains a NULL.',
      'NOT EXISTS is the NULL-safe alternative to NOT IN.',
    ],
    syntax: ['WHERE id IN (SELECT fk FROM t)', 'WHERE id NOT IN (SELECT fk FROM t WHERE fk IS NOT NULL)'],
    takeaways: [
      'Always ask: can the NOT IN subquery return NULL?',
      'When in doubt, use NOT EXISTS instead of NOT IN.',
      'IN is a good choice when you only need columns from the outer table.',
    ],
  },
  references: ['pgSubquery', 'pgComparison', 'msSubqueries'],
  related: ['exists', 'join-vs-subquery'],
}
