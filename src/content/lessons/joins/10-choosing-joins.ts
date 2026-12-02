import type { Lesson } from '../../types'

export const choosingJoins: Lesson = {
  id: 'choosing-joins',
  moduleId: 'joins',
  number: '1.10',
  title: 'Choosing the right join for a business question',
  summary: 'Translate business wording into the correct join type, join conditions and filters, step by step.',
  topics: ['Choosing the correct JOIN type for a business problem'],
  minutes: 18,
  intro: [
    {
      type: 'p',
      text: 'In a test, nobody tells you which join to use. You get a business question, and you must decide which rows must appear, which may disappear, and where each filter belongs. This lesson gives you a repeatable method and shows it on three typical questions.',
    },
  ],
  concepts: [
    {
      id: 'method',
      title: 'A five-step method',
      blocks: [
        {
          type: 'list',
          ordered: true,
          items: [
            '**Find the grain of the answer.** What is one row of the result? One customer? One order? One category per year?',
            '**Pick the driving table.** The table with one row per result row (or the table whose rows must all appear) goes first in FROM.',
            '**List the other tables you need** and the foreign-key path to each of them.',
            '**For each join, ask: must rows without a match still appear?** If yes, LEFT JOIN; if they should disappear, INNER JOIN. Need every combination? CROSS JOIN. Mismatches on both sides? FULL OUTER JOIN.',
            '**Place each filter.** Filters on optional tables go in ON; filters on the driving table go in WHERE; filters on groups go in HAVING.',
          ],
        },
      ],
    },
    {
      id: 'keywords',
      title: 'Words that point to a join type',
      blocks: [
        {
          type: 'table',
          headers: ['The question says …', 'Usually means'],
          rows: [
            ['“… with their …”, “only … that have …”', 'INNER JOIN'],
            ['“all / every …”, “including those without …”, “show 0 when …”', 'LEFT JOIN (with the “all” table first)'],
            ['“… that have never / no …”', 'LEFT JOIN + `IS NULL`, or NOT EXISTS'],
            ['“every combination of …”, “for each … and each …”', 'CROSS JOIN (often followed by a LEFT JOIN)'],
            ['“missing on either side”, “reconcile”, “compare two lists”', 'FULL OUTER JOIN'],
            ['“… and their manager / … in the same city as …”', 'SELF JOIN'],
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT <grain columns>, <aggregates>
FROM <driving table>
[INNER | LEFT] JOIN <table> ON <key condition> [AND <filter on that table>]
WHERE <filters on the driving table>
GROUP BY <grain columns>
HAVING <filters on groups>
ORDER BY ...;`,
    parts: [
      { part: '<driving table>', meaning: 'The table whose rows define the result (or must all be kept).' },
      { part: 'JOIN type', meaning: 'Decided per table by “must unmatched rows still appear?”.' },
      { part: 'ON vs WHERE vs HAVING', meaning: 'Optional-table filters → ON; row filters → WHERE; group filters → HAVING.' },
    ],
  },
  examples: [
    {
      id: 'cj-latest-order',
      title: '“Every customer … and their latest order date”',
      problem: 'For every customer in Brazil, show the date of their most recent order. Customers who never ordered must be listed too.',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       MAX(o.order_date) AS last_order_date
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.customer_id
WHERE c.country = 'Brazil'
GROUP BY c.customer_id, c.first_name, c.last_name
ORDER BY c.customer_id;`,
      explanation:
        'Grain: one row per customer. Driving table: customers. “Every customer … too” → LEFT JOIN. The country filter is on the driving table → WHERE. MAX over no rows gives NULL, which correctly means “never ordered”.',
      lineNotes: [
        { code: 'FROM customers AS c', note: 'The driving table: one result row per customer.' },
        { code: 'LEFT JOIN orders AS o', note: '“must be listed too” → keep unmatched customers.' },
        { code: 'MAX(o.order_date)', note: 'Latest date per group; NULL when the customer has no orders.' },
      ],
      whyRows: 'There are 6 customers in Brazil. Lucas Wilson (119) has never ordered, so his last_order_date is NULL.',
      expect: { rowCount: 6, firstRow: [119, 'Lucas Wilson', null] },
    },
    {
      id: 'cj-idle-reps',
      title: '“Which … had no … in a period”',
      problem: 'Which employees of the Sales department handled no orders in December 2024?',
      tables: ['employees', 'orders'],
      sql: `SELECT e.employee_id,
       e.first_name || ' ' || e.last_name AS employee
FROM employees AS e
LEFT JOIN orders AS o
  ON o.sales_rep_id = e.employee_id
 AND o.order_date >= '2024-12-01'
WHERE e.department_id = 2
  AND o.order_id IS NULL
ORDER BY e.employee_id;`,
      explanation:
        '“had no orders” → anti-join. The period belongs to the orders we are looking for, so the date filter goes in ON. If it were in WHERE, the `o.order_id IS NULL` rows would have no date and nobody would be returned.',
      lineNotes: [
        { code: "AND o.order_date >= '2024-12-01'", note: 'Only December orders count as a match.' },
        { code: 'AND o.order_id IS NULL', note: 'Keep employees with no matching December order.' },
      ],
      whyRows:
        'Four Sales employees handled no December orders: the VP Marcus Reid and the two sales managers (they do not take orders themselves) and Hannah Weiss, who only started on 2 December 2024.',
      expect: { rowCount: 4, firstRow: [2, 'Marcus Reid'] },
    },
    {
      id: 'cj-discontinued-open',
      title: '“Only … that …”: an inner-join question',
      problem: 'Operations must check open orders (pending or processing) that contain a discontinued product.',
      tables: ['order_items', 'orders', 'products'],
      sql: `SELECT oi.order_id,
       o.order_status,
       p.product_name
FROM order_items AS oi
JOIN orders AS o   ON o.order_id = oi.order_id
JOIN products AS p ON p.product_id = oi.product_id
WHERE p.discontinued
  AND o.order_status IN ('pending', 'processing')
ORDER BY oi.order_id;`,
      explanation:
        'Grain: one row per affected order line. We only want lines where both conditions hold, so inner joins are right: rows without a match would not be interesting anyway.',
      lineNotes: [
        { code: 'WHERE p.discontinued', note: 'A boolean column can be used as a condition directly.' },
        { code: "o.order_status IN ('pending', 'processing')", note: 'Open orders only.' },
      ],
      whyRows: 'Three open orders (870, 879 and 891) contain the discontinued Refurbished Phone Bundle, so the result has 3 rows.',
      expect: { rowCount: 3, firstRow: [870, 'processing', 'Refurbished Phone Bundle'] },
    },
  ],
  mistakes: [
    {
      title: 'Choosing INNER JOIN for an “all …” question',
      explanation: '“Show every sales employee with their number of delivered orders” must include employees with zero. An inner join hides them.',
      wrongSql: `SELECT e.employee_id, COUNT(o.order_id) AS delivered_orders
FROM employees e
JOIN orders o ON o.sales_rep_id = e.employee_id AND o.order_status = 'delivered'
WHERE e.department_id = 2
GROUP BY e.employee_id
ORDER BY e.employee_id;`,
      fixedSql: `SELECT e.employee_id, COUNT(o.order_id) AS delivered_orders
FROM employees e
LEFT JOIN orders o ON o.sales_rep_id = e.employee_id AND o.order_status = 'delivered'
WHERE e.department_id = 2
GROUP BY e.employee_id
ORDER BY e.employee_id;`,
      runnable: true,
    },
    {
      title: 'Filtering the line table through an outer-joined order',
      explanation:
        'In a chain categories → products → order_items → orders, putting the year filter in the ON of `orders` does **not** remove the order lines of other years; it only blanks out the order columns. Revenue computed from `order_items` then still includes every year. Filter the lines in a subquery (or with a condition that uses the order date) before aggregating.',
    },
  ],
  recap: {
    concepts: [
      'Start from the grain of the answer and the driving table.',
      'For each join ask: must rows without a match still appear?',
      'Put each filter where it belongs: ON, WHERE or HAVING.',
    ],
    syntax: ['FROM driving LEFT JOIN optional ON key AND optional_filter WHERE driving_filter'],
    takeaways: [
      '“All / every / including / show 0” → LEFT JOIN from the “all” table.',
      '“Never / no / without” → anti-join (LEFT JOIN … IS NULL) or NOT EXISTS.',
      '“Every combination” → CROSS JOIN; “missing on either side” → FULL OUTER JOIN.',
      'Re-read the question after writing the query and check one row by hand.',
    ],
  },
  references: ['pgJoinedTables', 'pgTableExpressions', 'msFrom', 'hrSkillsDirectory'],
  related: ['left-join', 'on-vs-where', 'exists'],
}
