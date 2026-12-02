import type { Lesson } from '../../types'

export const groupingBusinessProblems: Lesson = {
  id: 'grouping-business-problems',
  moduleId: 'aggregation',
  number: '4.4',
  title: 'Subqueries with GROUP BY and HAVING: business problems',
  summary: 'Compare groups with overall figures, compute shares of a total, and find top groups including ties.',
  topics: ['Subqueries with GROUP BY and HAVING', 'Solving business problems with aggregated queries'],
  minutes: 22,
  intro: [
    {
      type: 'p',
      text: 'Real reports rarely stop at “total per group”. They compare each group with something else: the overall average, the total of the year, the best group. That comparison value is itself an aggregate, so it comes from a **subquery** inside HAVING or SELECT.',
    },
  ],
  concepts: [
    {
      id: 'patterns',
      title: 'Typical patterns',
      blocks: [
        {
          type: 'table',
          headers: ['Business question', 'Pattern'],
          rows: [
            ['Groups above the overall average', '`HAVING AVG(x) > (SELECT AVG(x) FROM t)`'],
            ['Each group’s share of the total', '`100 * SUM(x) / (SELECT SUM(x) FROM t ...)`'],
            ['Groups above the average **group total**', '`HAVING SUM(x) > (SELECT AVG(total) FROM (SELECT SUM(x) AS total ... GROUP BY g) s)`'],
            ['The best group (with ties)', '`HAVING SUM(x) = (SELECT MAX(total) FROM (...) s)`'],
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          text: '“Average per group” and “average of all rows” are different numbers. Average customer total ≠ average payment. Read the question carefully and build the subquery at the same level as the groups you compare.',
        },
      ],
    },
    {
      id: 'same-filters',
      title: 'Keep the filters consistent',
      blocks: [
        {
          type: 'p',
          text: 'The subquery must use the same filters as the outer query (same year, same status). If the outer query counts completed 2024 payments and the subquery all payments, the comparison is meaningless.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT g, SUM(x) AS total
FROM t
WHERE <filters>
GROUP BY g
HAVING SUM(x) > (SELECT AVG(s.total)
                 FROM (SELECT SUM(x) AS total
                       FROM t
                       WHERE <same filters>
                       GROUP BY g) AS s);`,
    parts: [
      { part: 'HAVING SUM(x) > ( ... )', meaning: 'Compare each group with a value computed by a subquery.' },
      { part: 'FROM (SELECT SUM(x) ... GROUP BY g) AS s', meaning: 'Totals per group, so we can average or max them.' },
      { part: '<same filters>', meaning: 'Both levels must describe the same data.' },
    ],
  },
  examples: [
    {
      id: 'bp-categories-above-avg',
      title: 'Categories priced above the catalogue average',
      problem: 'Which categories have an average product price above the average price of all products?',
      tables: ['categories', 'products'],
      sql: `SELECT c.category_name,
       ROUND(AVG(p.unit_price), 2) AS avg_price
FROM categories AS c
JOIN products AS p ON p.category_id = c.category_id
GROUP BY c.category_name
HAVING AVG(p.unit_price) > (SELECT AVG(unit_price)
                            FROM products)
ORDER BY avg_price DESC;`,
      explanation: 'The subquery returns one number, the overall average price (337.13). HAVING compares each category’s average with it.',
      lineNotes: [{ code: 'HAVING AVG(p.unit_price) > (SELECT AVG(unit_price) FROM products)', note: 'Group value vs overall value.' }],
      whyRows: 'Four categories are above 337.13: Laptops, Smartphones, Tablets and Monitors.',
      expect: { rowCount: 4, firstRow: ['Laptops', '1244.43'] },
    },
    {
      id: 'bp-monthly-share',
      title: 'Monthly revenue and share of the year',
      problem: 'Finance wants 2024 revenue (completed payments) per month and each month’s percentage of the yearly total.',
      tables: ['orders', 'payments'],
      sql: `SELECT DATE_TRUNC('month', o.order_date)::date AS month,
       SUM(p.amount) AS revenue,
       ROUND(100 * SUM(p.amount) / (SELECT SUM(p2.amount)
                                    FROM payments AS p2
                                    JOIN orders AS o2 ON o2.order_id = p2.order_id
                                    WHERE p2.payment_status = 'completed'
                                      AND o2.order_date >= '2024-01-01'), 1) AS pct_of_year
FROM orders AS o
JOIN payments AS p ON p.order_id = o.order_id
WHERE p.payment_status = 'completed'
  AND o.order_date >= '2024-01-01'
GROUP BY 1
ORDER BY 1;`,
      explanation: 'The scalar subquery computes the 2024 total once; each month’s revenue is divided by it. Note that the subquery repeats exactly the same filters as the outer query.',
      lineNotes: [
        { code: "DATE_TRUNC('month', o.order_date)::date", note: 'The first day of the month, as a date.' },
        { code: '100 * SUM(p.amount) / ( ... )', note: 'Group value divided by the overall total.' },
      ],
      whyRows: '12 months of 2024 → 12 rows. November was the strongest month (12.6% of the year), January the weakest (4.0%).',
      expect: { rowCount: 12, firstRow: ['2024-01-01', '20651.05', '4.0'] },
    },
    {
      id: 'bp-above-average-customer',
      title: 'Dutch customers above the average customer total',
      problem: 'Which customers in the Netherlands have paid more (completed payments) than the average customer has paid?',
      tables: ['customers', 'orders', 'payments'],
      sql: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       SUM(p.amount) AS total_paid
FROM customers AS c
JOIN orders AS o   ON o.customer_id = c.customer_id
JOIN payments AS p ON p.order_id = o.order_id
WHERE p.payment_status = 'completed'
  AND c.country = 'Netherlands'
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING SUM(p.amount) > (SELECT AVG(t.total)
                        FROM (SELECT SUM(p2.amount) AS total
                              FROM orders AS o2
                              JOIN payments AS p2 ON p2.order_id = o2.order_id
                              WHERE p2.payment_status = 'completed'
                              GROUP BY o2.customer_id) AS t)
ORDER BY total_paid DESC;`,
      explanation:
        'The comparison value is the average of **customer totals** (all countries), so the subquery first totals per customer in a derived table and then averages those totals.',
      lineNotes: [
        { code: 'GROUP BY o2.customer_id', note: 'Inner level: one total per customer.' },
        { code: 'AVG(t.total)', note: 'The average customer total.' },
      ],
      whyRows: 'Seven Dutch customers paid more than the average customer. Jennifer Clark leads with 7,876.26.',
      expect: { rowCount: 7, firstRow: [158, 'Jennifer Clark', '7876.26'] },
    },
  ],
  mistakes: [
    {
      title: 'Comparing a group total with the average of single rows',
      explanation:
        '`HAVING SUM(amount) > (SELECT AVG(amount) FROM payments)` compares a customer’s total with the average **payment**, which is much smaller. Almost every customer passes.',
    },
    {
      title: 'Integer division in percentages',
      explanation: 'If both values are integers (e.g. counts), `100 * a / b` truncates. Use `100.0 * a / b` or cast to numeric.',
      wrongSql: `SELECT 100 * 7 / 9 AS pct;`,
      fixedSql: `SELECT ROUND(100.0 * 7 / 9, 1) AS pct;`,
      runnable: true,
    },
    {
      title: 'Different filters inside and outside',
      explanation: 'If the outer query uses completed 2024 payments and the subquery all payments, the shares no longer add up to 100%. Copy the filters exactly.',
    },
  ],
  recap: {
    concepts: ['Subqueries provide the comparison values for groups.', 'Average of group totals needs a derived table of totals.', 'Inner and outer filters must match.'],
    syntax: ['HAVING AVG(x) > (SELECT AVG(x) FROM t)', '100.0 * SUM(x) / (SELECT SUM(x) FROM t)', 'HAVING SUM(x) = (SELECT MAX(total) FROM (...) s)'],
    takeaways: [
      'Name the level of the comparison value (row, group, overall).',
      'Use 100.0 (or a cast) for percentages.',
      'Prefer the MAX-subquery pattern over LIMIT 1 when ties matter.',
    ],
  },
  references: ['pgGroupBy', 'pgSubquery', 'pgAggregates', 'msSubqueries'],
  related: ['having', 'nested-aggregate-subqueries'],
}
