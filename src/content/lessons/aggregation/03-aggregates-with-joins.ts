import type { Lesson } from '../../types'

export const aggregatesWithJoins: Lesson = {
  id: 'aggregates-with-joins',
  moduleId: 'aggregation',
  number: '4.3',
  title: 'Aggregates with joins and DISTINCT aggregates',
  summary: 'Summarise across joined tables and count distinct entities correctly with COUNT(DISTINCT ...).',
  topics: ['Aggregate functions with JOINs', 'DISTINCT with aggregates'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: 'After a join, one entity (a customer, a product, an order) often appears on several rows. Counting rows then answers “how many order lines?”, not “how many customers?”. `COUNT(DISTINCT column)` counts each different value once, which is how you count entities after a join.',
    },
  ],
  concepts: [
    {
      id: 'count-variants',
      title: 'Three ways to count',
      blocks: [
        {
          type: 'table',
          headers: ['Expression', 'Counts', 'NULLs'],
          rows: [
            ['`COUNT(*)`', 'rows in the group', 'counted'],
            ['`COUNT(col)`', 'rows where col is not NULL', 'ignored'],
            ['`COUNT(DISTINCT col)`', 'different non-NULL values of col', 'ignored'],
          ],
        },
        {
          type: 'p',
          text: 'DISTINCT also works with other aggregates (`SUM(DISTINCT x)`, `AVG(DISTINCT x)`), but these remove repeated **values**, not repeated entities. They are rarely what you want for money or quantities (see lesson 1.9).',
        },
      ],
    },
    {
      id: 'grain-check',
      title: 'Always check the grain',
      blocks: [
        {
          type: 'p',
          text: 'Before aggregating a joined result, say aloud what one row is. “One row = one order line” means SUM(quantity) is correct, COUNT(*) counts lines, and orders, customers and products must be counted with DISTINCT.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT g.name,
       COUNT(*)                   AS detail_rows,
       COUNT(DISTINCT d.parent_id) AS parents,
       SUM(d.amount)              AS total
FROM groups g
JOIN details d ON d.group_id = g.id
GROUP BY g.name;`,
    parts: [
      { part: 'COUNT(*)', meaning: 'Number of joined rows (the grain).' },
      { part: 'COUNT(DISTINCT d.parent_id)', meaning: 'Number of different parents represented in the group.' },
      { part: 'SUM(d.amount)', meaning: 'Safe only when amount lives at the grain of the joined rows.' },
    ],
  },
  examples: [
    {
      id: 'aj-category-reach',
      title: 'Lines, products and customers per category in 2024',
      problem: 'For each category, how many order lines, different products and different customers were there in 2024?',
      tables: ['order_items', 'orders', 'products', 'categories'],
      sql: `SELECT c.category_name,
       COUNT(*)                     AS order_lines,
       COUNT(DISTINCT oi.product_id) AS products_sold,
       COUNT(DISTINCT o.customer_id) AS customers
FROM order_items AS oi
JOIN orders AS o     ON o.order_id = oi.order_id
JOIN products AS p   ON p.product_id = oi.product_id
JOIN categories AS c ON c.category_id = p.category_id
WHERE o.order_date >= '2024-01-01'
GROUP BY c.category_name
ORDER BY c.category_name;`,
      explanation:
        'The grain is one order line. COUNT(*) counts lines; the same product and the same customer appear on many lines, so they are counted with DISTINCT.',
      lineNotes: [
        { code: 'COUNT(*) AS order_lines', note: 'Rows = order lines.' },
        { code: 'COUNT(DISTINCT oi.product_id)', note: 'Each product once per category.' },
        { code: 'COUNT(DISTINCT o.customer_id)', note: 'Each customer once per category.' },
      ],
      whyRows: '11 categories had 2024 sales. Accessories had the most lines (276) and reached 157 different customers.',
      expect: { rowCount: 11, firstRow: ['Accessories', 276, 9, 157] },
    },
    {
      id: 'aj-orders-vs-customers',
      title: 'COUNT(*) vs COUNT(DISTINCT ...)',
      problem: 'For four markets, compare the number of orders shipped since July 2024 with the number of different customers behind them.',
      tables: ['orders'],
      sql: `SELECT shipping_country,
       COUNT(*)                    AS orders,
       COUNT(DISTINCT customer_id) AS customers
FROM orders
WHERE order_date >= '2024-07-01'
  AND shipping_country IN ('France', 'Germany', 'Spain', 'Japan')
GROUP BY shipping_country
ORDER BY shipping_country;`,
      explanation: 'The grain is one order. Customers who ordered several times are counted once by COUNT(DISTINCT customer_id).',
      lineNotes: [{ code: 'COUNT(DISTINCT customer_id)', note: 'Different customers, not orders.' }],
      whyRows: 'Four countries, so 4 rows. Germany received 52 orders from only 22 different customers: many repeat buyers.',
      expect: { rowCount: 4, firstRow: ['France', 34, 19] },
    },
    {
      id: 'aj-distinct-methods',
      title: 'How many different payment methods per segment?',
      problem: 'Do all customer segments use every payment method?',
      tables: ['customers', 'orders', 'payments'],
      sql: `SELECT COALESCE(c.customer_segment, 'Unknown') AS segment,
       COUNT(DISTINCT p.payment_method) AS methods_used,
       COUNT(*) AS payments
FROM customers AS c
JOIN orders AS o   ON o.customer_id = c.customer_id
JOIN payments AS p ON p.order_id = o.order_id
GROUP BY COALESCE(c.customer_segment, 'Unknown')
ORDER BY segment;`,
      explanation: 'COUNT(DISTINCT payment_method) counts different text values. COALESCE gives the NULL segment a readable name, and we group by the same expression.',
      lineNotes: [{ code: "COALESCE(c.customer_segment, 'Unknown')", note: 'Used in both SELECT and GROUP BY.' }],
      whyRows: 'Four segment groups (including Unknown). Every segment has used all 4 payment methods.',
      expect: { rowCount: 4, firstRow: ['Consumer', 4, 510] },
    },
  ],
  mistakes: [
    {
      title: 'Counting customers with COUNT(*) after a join',
      explanation: 'COUNT(*) counts orders here, not customers.',
      wrongSql: `SELECT shipping_country, COUNT(*) AS customers
FROM orders
WHERE shipping_country = 'Germany' AND order_date >= '2024-07-01'
GROUP BY shipping_country;`,
      fixedSql: `SELECT shipping_country, COUNT(DISTINCT customer_id) AS customers
FROM orders
WHERE shipping_country = 'Germany' AND order_date >= '2024-07-01'
GROUP BY shipping_country;`,
      runnable: true,
    },
    {
      title: 'COUNT(DISTINCT a, b) is not valid',
      explanation: 'PostgreSQL’s COUNT(DISTINCT ...) takes one expression. To count distinct pairs, count a row value: `COUNT(DISTINCT (a, b))`, or concatenate with a separator.',
    },
    {
      title: 'SUM(DISTINCT amount) to fix duplicates',
      explanation: 'It removes equal amounts from different orders. Pre-aggregate at the right grain instead (lesson 1.9).',
    },
  ],
  recap: {
    concepts: ['After a join, entities repeat across rows.', 'COUNT(DISTINCT col) counts each value once; NULLs are ignored.', 'DISTINCT inside SUM/AVG removes values, not entities.'],
    syntax: ['COUNT(DISTINCT o.customer_id)', 'COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)'],
    takeaways: [
      'Name the grain of your joined rows before aggregating.',
      'Count entities with COUNT(DISTINCT key).',
      'Avoid SUM(DISTINCT ...) for amounts.',
    ],
  },
  references: ['pgAggregateExpr', 'pgAggregates', 'pgGroupBy'],
  related: ['joins-aggregation', 'having'],
}
