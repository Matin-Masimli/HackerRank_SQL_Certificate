import type { Lesson } from '../../types'

export const unionLesson: Lesson = {
  id: 'union-union-all',
  moduleId: 'set-operations',
  number: '2.1',
  title: 'UNION and UNION ALL',
  summary: 'Stack the results of several queries into one result, and know exactly when duplicates are removed.',
  topics: ['UNION', 'UNION ALL', 'UNION vs UNION ALL', 'Duplicate elimination'],
  minutes: 20,
  intro: [
    {
      type: 'p',
      text: 'A join puts tables **side by side** (more columns). A set operation puts query results **on top of each other** (more rows). `UNION` takes the rows of the first query and adds the rows of the second query below them.',
    },
    {
      type: 'p',
      text: 'You need this when the same kind of information comes from different places: cities from customers **and** from shipping addresses, people who are employees **and** people who are customers, money coming in (payments) **and** money going out (refunds). One query per source, then UNION them into one list.',
    },
    {
      type: 'callout',
      tone: 'info',
      text: '“Unions” is one of the three topics HackerRank states for the SQL (Intermediate) certification.',
    },
  ],
  concepts: [
    {
      id: 'union-vs-union-all',
      title: 'UNION removes duplicates, UNION ALL keeps them',
      blocks: [
        {
          type: 'p',
          text: '`UNION` removes duplicate rows from the **combined** result, like `SELECT DISTINCT` on the whole thing. Duplicates inside the first query are removed too, not only rows that appear in both queries. `UNION ALL` simply appends all rows and keeps every duplicate.',
        },
        {
          type: 'table',
          headers: ['', 'UNION', 'UNION ALL'],
          rows: [
            ['Duplicate rows', 'removed', 'kept'],
            ['Speed', 'slower (must sort or hash to find duplicates)', 'faster'],
            ['Use when', 'you want a list of **distinct** values', 'every row counts (events, amounts, quantities)'],
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          text: 'If you will SUM or COUNT the stacked rows, use UNION ALL. With UNION, two different events that happen to have the same values (e.g. two sales of 1 unit of the same product) collapse into one row and your totals become wrong.',
        },
      ],
    },
    {
      id: 'duplicates',
      title: 'What counts as a duplicate?',
      blocks: [
        {
          type: 'p',
          text: 'Two rows are duplicates when **every** column has the same value. For this purpose two NULLs count as equal (unlike in a WHERE comparison). Adding a column such as an id or a type label makes rows different, so UNION no longer removes them.',
        },
      ],
    },
    {
      id: 'labels',
      title: 'Label where each row came from',
      blocks: [
        {
          type: 'p',
          text: 'Add a constant column to each query, for example `\'employee\' AS person_type` and `\'customer\'`. The combined result then tells you the source of every row, and you can sort or filter on it later.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT column1, column2 FROM table_a WHERE ...
UNION            -- or UNION ALL
SELECT column1, column2 FROM table_b WHERE ...
ORDER BY column1;`,
    parts: [
      { part: 'SELECT ... UNION SELECT ...', meaning: 'Both queries must return the same number of columns, with compatible types, in the same order.' },
      { part: 'UNION', meaning: 'Combine and remove duplicate rows.' },
      { part: 'UNION ALL', meaning: 'Combine and keep every row.' },
      { part: 'ORDER BY (at the end)', meaning: 'Sorts the **combined** result. It is written once, after the last query.' },
    ],
  },
  examples: [
    {
      id: 'un-cities',
      title: 'A distinct list of cities from two sources',
      problem: 'The Dutch logistics partner asks for every city in the Netherlands where we have customers or deliver orders, without repeats.',
      tables: ['customers', 'orders'],
      sql: `SELECT city
FROM customers
WHERE country = 'Netherlands'
  AND city IS NOT NULL
UNION
SELECT shipping_city
FROM orders
WHERE shipping_country = 'Netherlands'
  AND shipping_city IS NOT NULL
ORDER BY city;`,
      explanation:
        'Together, the two queries return 66 rows (one per Dutch customer and one per order shipped to the Netherlands), with many repeats. UNION combines them and removes every duplicate, leaving each city once.',
      lineNotes: [
        { code: 'SELECT city ...', note: 'First query: the result column is named `city` after this query.' },
        { code: 'UNION', note: 'Combine, then remove duplicates from the whole result.' },
        { code: 'SELECT shipping_city ...', note: 'Second query: a different column name is fine; position and type matter.' },
        { code: 'ORDER BY city', note: 'Sorts the final combined list, using the first query’s column name.' },
      ],
      whyRows:
        'Only three different Dutch cities exist in the data: Amsterdam, Rotterdam and Utrecht. With UNION ALL instead, the same query returns 66 rows.',
      expect: { rowCount: 3, firstRow: ['Amsterdam'] },
    },
    {
      id: 'un-activity-feed',
      title: 'UNION ALL: one activity timeline from three tables',
      problem: 'Support wants to see everything that happened for customer 69 (Hannah Walker) in one timeline: orders, payments and returns.',
      tables: ['orders', 'payments', 'returns', 'order_items'],
      sql: `SELECT 'order placed' AS event,
       o.order_date      AS event_date,
       o.order_id
FROM orders AS o
WHERE o.customer_id = 69
UNION ALL
SELECT 'payment ' || p.payment_status,
       p.payment_date,
       p.order_id
FROM payments AS p
JOIN orders AS o ON o.order_id = p.order_id
WHERE o.customer_id = 69
UNION ALL
SELECT 'item returned',
       r.return_date,
       oi.order_id
FROM returns AS r
JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
JOIN orders AS o       ON o.order_id = oi.order_id
WHERE o.customer_id = 69
ORDER BY event_date, order_id;`,
      explanation:
        'Three different tables describe three kinds of event. Each query produces the same three columns: a label, a date and the order id. UNION ALL stacks them, and the final ORDER BY turns the stack into a timeline.',
      lineNotes: [
        { code: "'order placed' AS event", note: 'A constant label column. Its alias names the result column.' },
        { code: "'payment ' || p.payment_status", note: 'Labels can be built from data too.' },
        { code: 'UNION ALL', note: 'Every event is real; nothing should be merged, so we keep all rows.' },
        { code: 'ORDER BY event_date, order_id', note: 'Applies to the whole combined result.' },
      ],
      whyRows:
        'Hannah placed 3 orders (1, 7 and 393), each has a payment (3 rows), and one item from order 393 was returned (1 row): 3 + 3 + 1 = 7 rows. Order 1 was cancelled, which is why its payment is “refunded”.',
      expect: { rowCount: 7, firstRow: ['order placed', '2023-01-08', 1] },
    },
    {
      id: 'un-count-difference',
      title: 'Measuring the difference between UNION and UNION ALL',
      problem: 'How many customers ordered in 2023 or 2024, and how many rows would UNION ALL give for the same two queries?',
      tables: ['orders'],
      sql: `SELECT
  (SELECT COUNT(*) FROM (
      SELECT customer_id FROM orders WHERE order_date <  '2024-01-01'
      UNION
      SELECT customer_id FROM orders WHERE order_date >= '2024-01-01'
   ) AS u) AS with_union,
  (SELECT COUNT(*) FROM (
      SELECT customer_id FROM orders WHERE order_date <  '2024-01-01'
      UNION ALL
      SELECT customer_id FROM orders WHERE order_date >= '2024-01-01'
   ) AS a) AS with_union_all;`,
      explanation:
        'Both inner queries return one row per order with the customer id. UNION reduces them to distinct customers; UNION ALL keeps one row per order. (Each union is wrapped in a subquery so we can count its rows; subqueries are covered in Module 3.)',
      lineNotes: [
        { code: 'UNION', note: 'Distinct customers who ordered in either year.' },
        { code: 'UNION ALL', note: 'One row per order: every order is counted.' },
      ],
      whyRows:
        'UNION returns 310: every customer who ordered at least once. UNION ALL returns 900, because there are 900 orders in total and nothing is removed.',
      expect: { rowCount: 1, firstRow: [310, 900] },
    },
  ],
  mistakes: [
    {
      title: 'Using UNION before an aggregation',
      explanation:
        'Net units per product = units sold − units returned. Stacking sales and returns with UNION removes repeated (product, quantity) rows: many sales of “1 unit” collapse into a single row. The totals are badly wrong. UNION ALL keeps every row.',
      wrongSql: `SELECT product_id, SUM(units) AS net_units
FROM (
  SELECT product_id, quantity AS units FROM order_items
  UNION
  SELECT oi.product_id, -r.quantity
  FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id
) AS m
WHERE product_id = 35
GROUP BY product_id;`,
      fixedSql: `SELECT product_id, SUM(units) AS net_units
FROM (
  SELECT product_id, quantity AS units FROM order_items
  UNION ALL
  SELECT oi.product_id, -r.quantity
  FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id
) AS m
WHERE product_id = 35
GROUP BY product_id;`,
      runnable: true,
    },
    {
      title: 'Expecting UNION to keep duplicates inside one query',
      explanation:
        'UNION de-duplicates the whole result, including rows that came from the same query. If the first query returns “Amsterdam” 10 times, UNION keeps it once even if the second query returns nothing.',
    },
    {
      title: 'Using UNION when the rows cannot be duplicates',
      explanation:
        'If each query has a label column or a unique id, duplicates are impossible, but UNION still spends time searching for them. Use UNION ALL when you know the rows are already distinct.',
    },
  ],
  dialect: [
    {
      title: 'Same operators in SQL Server',
      postgres: `SELECT city FROM customers
UNION ALL
SELECT shipping_city FROM orders;`,
      sqlServer: `SELECT city FROM customers
UNION ALL
SELECT shipping_city FROM orders;`,
      note: 'UNION and UNION ALL behave the same in SQL Server. In both systems the column names of the result come from the first query.',
    },
  ],
  recap: {
    concepts: [
      'Set operations stack query results vertically.',
      'UNION removes duplicate rows from the entire result; UNION ALL keeps all rows.',
      'Constant label columns record where each row came from.',
    ],
    syntax: ['SELECT a FROM t1 UNION SELECT b FROM t2', 'SELECT a FROM t1 UNION ALL SELECT b FROM t2 ORDER BY a'],
    takeaways: [
      'Use UNION for a distinct list of values.',
      'Use UNION ALL for events, amounts and anything you will SUM or COUNT.',
      'Write ORDER BY once, after the last query.',
      'UNION ALL is faster because it does not look for duplicates.',
    ],
  },
  references: ['pgCombining', 'pgUnion', 'msUnion', 'hrCertOverview'],
  related: ['set-operation-rules', 'intersect-except'],
}
