import type { Lesson } from '../../types'

export const joinsAggregation: Lesson = {
  id: 'joins-aggregation',
  moduleId: 'joins',
  number: '1.9',
  title: 'Joins with GROUP BY and the duplicate-row trap',
  summary: 'Summarise joined data correctly: count with LEFT JOIN, and avoid inflated totals caused by one-to-many joins.',
  topics: ['JOIN with GROUP BY and aggregate functions', 'Duplicate rows and one-to-many relationship problems'],
  minutes: 22,
  intro: [
    {
      type: 'p',
      text: 'Most reports join tables **and** summarise them: orders per customer, revenue per category, returns per product. GROUP BY works on the joined rows exactly as it works on a single table. The difficulty is knowing **how many joined rows** each original row produced.',
    },
    {
      type: 'p',
      text: 'When you join the “one” side of a relationship to the “many” side, each “one” row is **repeated** once per match. That is correct and expected, but if you then SUM a column from the “one” side, every repeated copy is added again. This is called **fan-out**, and it produces totals that look reasonable but are too high.',
    },
    {
      type: 'callout',
      tone: 'warning',
      text: 'Fan-out errors do not cause SQL errors. The only defence is to know the grain (what one row means) of every table and of your joined result.',
    },
  ],
  concepts: [
    {
      id: 'count-with-left-join',
      title: 'COUNT(*) vs COUNT(column) after a LEFT JOIN',
      blocks: [
        {
          type: 'p',
          text: '`COUNT(*)` counts rows. A customer with no orders still has **one** row after a LEFT JOIN (with NULLs), so `COUNT(*)` reports 1 for them. `COUNT(o.order_id)` counts only non-NULL values, so it correctly reports 0.',
        },
        {
          type: 'callout',
          tone: 'tip',
          text: 'With LEFT JOIN, count a column from the right table, preferably its primary key: `COUNT(o.order_id)`.',
        },
      ],
    },
    {
      id: 'fan-out',
      title: 'Fan-out: why totals get inflated',
      blocks: [
        {
          type: 'p',
          text: 'Order 4 has one payment (2,279.88) and three order lines. Joining orders → payments → order_items gives three rows for order 4, each carrying the same payment amount. `SUM(p.amount)` then returns 3 × 2,279.88. The data is not wrong; the aggregation mixes two different grains (payment per order and line per order).',
        },
        {
          type: 'list',
          items: [
            '**Fix 1: aggregate before joining.** Summarise the “many” table in a subquery (one row per order), then join that result.',
            '**Fix 2: do not join what you do not need.** If you only need payment totals, do not join order_items at all.',
            '**Fix 3: COUNT(DISTINCT key)** for counting the “one” side after a fan-out. Do **not** use `SUM(DISTINCT amount)`: two different orders can have the same amount, and DISTINCT would merge them.',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT c.customer_id,
       COUNT(o.order_id)          AS order_count,   -- 0 for no orders
       COUNT(DISTINCT o.order_id) AS distinct_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id;

-- aggregate the "many" side first, then join
SELECT o.order_id, p.amount, i.line_count
FROM orders o
JOIN payments p ON p.order_id = o.order_id
JOIN (SELECT order_id, COUNT(*) AS line_count
      FROM order_items GROUP BY order_id) i ON i.order_id = o.order_id;`,
    parts: [
      { part: 'COUNT(o.order_id)', meaning: 'Counts matches only; NULL-padded rows count as 0.' },
      { part: 'COUNT(DISTINCT o.order_id)', meaning: 'Counts each order once, even if a join repeated it.' },
      { part: 'JOIN (SELECT ... GROUP BY order_id) i', meaning: 'Pre-aggregates the many side to one row per order before joining.' },
    ],
  },
  examples: [
    {
      id: 'ja-orders-per-customer',
      title: 'Number of orders per customer, including zero',
      problem: 'Count the orders of every customer in Brazil. Customers who never ordered must show 0.',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       COUNT(o.order_id) AS order_count
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.customer_id
WHERE c.country = 'Brazil'
GROUP BY c.customer_id, c.first_name, c.last_name
ORDER BY c.customer_id;`,
      explanation:
        'LEFT JOIN keeps every Brazilian customer. GROUP BY makes one group per customer. `COUNT(o.order_id)` counts only real orders, so the customer without orders gets 0.',
      lineNotes: [
        { code: 'LEFT JOIN orders AS o', note: 'Customers without orders get one NULL row.' },
        { code: 'COUNT(o.order_id)', note: 'NULLs are not counted; `COUNT(*)` would wrongly give 1.' },
        { code: 'GROUP BY c.customer_id, c.first_name, c.last_name', note: 'Every non-aggregated column in SELECT is listed in GROUP BY.' },
      ],
      whyRows:
        'Brazil has 6 customers, so there are 6 groups. Lucas Wilson (119) never ordered and shows 0; David Mitchell (128) placed 10 orders, the most in this group.',
      expect: { rowCount: 6, firstRow: [119, 'Lucas Wilson', 0] },
    },
    {
      id: 'ja-fan-out',
      title: 'Seeing fan-out happen',
      problem: 'Why does the “total paid” look too high when order lines are joined in? Look at the first five orders.',
      tables: ['orders', 'payments', 'order_items'],
      sql: `SELECT o.order_id,
       p.amount                 AS amount_paid,
       COUNT(oi.order_item_id)  AS rows_after_join,
       SUM(p.amount)            AS inflated_total
FROM orders AS o
JOIN payments AS p     ON p.order_id = o.order_id
JOIN order_items AS oi ON oi.order_id = o.order_id
WHERE o.order_id <= 5
GROUP BY o.order_id, p.amount
ORDER BY o.order_id;`,
      explanation:
        'Each order has one payment but several lines. After joining the lines, the payment amount is repeated on every line row. `SUM(p.amount)` adds all the copies.',
      lineNotes: [
        { code: 'JOIN order_items AS oi', note: 'This join multiplies each order by its number of lines.' },
        { code: 'COUNT(oi.order_item_id)', note: 'Shows how many copies of the payment exist after the join.' },
        { code: 'SUM(p.amount)', note: 'amount_paid × rows_after_join: the inflated value.' },
      ],
      whyRows:
        'Orders 1–5 give 5 rows. Order 4 paid 2,279.88 and has 3 lines, so the inflated total is 6,839.64 (three times too high). Only order 5, with a single line, shows a correct sum.',
      expect: { rowCount: 5, firstRow: [1, '241.95', 2, '483.90'] },
    },
    {
      id: 'ja-category-revenue',
      title: 'Revenue per category',
      problem: 'Management wants revenue, units and number of orders per category, excluding cancelled orders, highest revenue first.',
      tables: ['order_items', 'orders', 'products', 'categories'],
      sql: `SELECT cat.category_name,
       COUNT(DISTINCT oi.order_id) AS orders,
       SUM(oi.quantity) AS units,
       ROUND(SUM(oi.quantity * oi.unit_price
                 * (1 - oi.discount_percentage / 100)), 2) AS revenue
FROM order_items AS oi
JOIN orders AS o       ON o.order_id = oi.order_id
JOIN products AS p     ON p.product_id = oi.product_id
JOIN categories AS cat ON cat.category_id = p.category_id
WHERE o.order_status <> 'cancelled'
GROUP BY cat.category_name
ORDER BY revenue DESC;`,
      explanation:
        'The grain of the joined rows is **one order line**, and revenue is a line-level value, so SUM is safe. An order can contain several products of the same category, so the number of orders uses `COUNT(DISTINCT oi.order_id)`.',
      lineNotes: [
        { code: 'FROM order_items AS oi', note: 'Start from the most detailed table; every other join is many-to-one, so nothing fans out.' },
        { code: 'COUNT(DISTINCT oi.order_id)', note: 'An order with two Audio products would otherwise be counted twice.' },
        { code: 'quantity * unit_price * (1 - discount_percentage / 100)', note: 'The line total after discount.' },
      ],
      whyRows:
        '11 categories have sales; Gift Cards has no products and the two uncategorised products are removed by the inner join to categories. Smartphones bring the most revenue (227,218.90).',
      expect: { rowCount: 11, firstRow: ['Smartphones', 190, 291, '227218.90'] },
    },
  ],
  mistakes: [
    {
      title: 'COUNT(*) after a LEFT JOIN',
      explanation: 'Customers with no orders get one NULL-padded row, and `COUNT(*)` counts that row. Lucas Wilson would show 1 order instead of 0.',
      wrongSql: `SELECT c.customer_id, COUNT(*) AS order_count
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Brazil'
GROUP BY c.customer_id
ORDER BY c.customer_id;`,
      fixedSql: `SELECT c.customer_id, COUNT(o.order_id) AS order_count
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Brazil'
GROUP BY c.customer_id
ORDER BY c.customer_id;`,
      runnable: true,
    },
    {
      title: 'Summing a “one-side” value after a one-to-many join',
      explanation:
        'Total paid per segment looks plausible but is far too high when order lines are joined in, because each payment is repeated once per line. Aggregate the lines in a subquery first.',
      wrongSql: `SELECT c.customer_segment, SUM(p.amount) AS total_paid
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
JOIN payments p ON p.order_id = o.order_id AND p.payment_status = 'completed'
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY c.customer_segment
ORDER BY c.customer_segment;`,
      fixedSql: `SELECT c.customer_segment, SUM(p.amount) AS total_paid
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
JOIN payments p ON p.order_id = o.order_id AND p.payment_status = 'completed'
GROUP BY c.customer_segment
ORDER BY c.customer_segment;`,
      runnable: true,
    },
    {
      title: 'Fixing fan-out with SUM(DISTINCT ...)',
      explanation:
        '`SUM(DISTINCT p.amount)` removes duplicate **values**, not duplicate rows. Two different orders that both cost 79.98 would be counted once. The right fix is to aggregate at the correct grain, not DISTINCT.',
    },
  ],
  recap: {
    concepts: [
      'GROUP BY works on joined rows; know the grain of those rows.',
      'Joining one-to-many repeats the “one” row: summing its values inflates totals.',
      'COUNT(column) ignores NULLs; COUNT(*) does not.',
    ],
    syntax: ['COUNT(o.order_id)', 'COUNT(DISTINCT oi.order_id)', 'JOIN (SELECT order_id, SUM(quantity) AS units FROM order_items GROUP BY order_id) i ON ...'],
    takeaways: [
      'With LEFT JOIN, count a right-table key, not `*`.',
      'Only SUM values that live at the grain of your joined rows.',
      'Pre-aggregate the “many” table in a subquery before joining it.',
      'COUNT(DISTINCT key) is fine; SUM(DISTINCT value) is almost always a bug.',
    ],
  },
  references: ['pgGroupBy', 'pgAggregates', 'pgJoinedTables', 'msFrom'],
  related: ['aggregates-with-joins', 'on-vs-where'],
}
