import type { Lesson } from '../../types'

export const crossJoin: Lesson = {
  id: 'cross-join',
  moduleId: 'joins',
  number: '1.6',
  title: 'CROSS JOIN',
  summary: 'Combine every row of one table with every row of another: useful for grids and single-value lookups, dangerous by accident.',
  topics: ['CROSS JOIN'],
  minutes: 14,
  intro: [
    {
      type: 'p',
      text: '`CROSS JOIN` pairs **every** row of the first table with **every** row of the second. It has no ON condition. If the first table has 8 rows and the second has 3, the result has 8 × 3 = 24 rows. This is called the **Cartesian product**.',
    },
    {
      type: 'p',
      text: 'It is useful in two situations. First, to build a complete **grid** of combinations (every sales rep × every month), so that a later LEFT JOIN can show zero for combinations with no data. Second, to attach a **one-row result** (such as an overall average) to every row of another table.',
    },
    {
      type: 'callout',
      tone: 'warning',
      text: 'Most cross joins in real code are accidents: a forgotten join condition. 900 orders × 2,200 order lines is almost 2 million rows. If a result is suddenly huge, look for a missing ON condition.',
    },
  ],
  concepts: [
    {
      id: 'values-lists',
      title: 'Cross joining with a VALUES list',
      blocks: [
        {
          type: 'p',
          text: 'You do not need a real table on both sides. `(VALUES (2023), (2024)) AS y(order_year)` creates a small inline table with one column. Cross joining it with categories gives every category once for each year.',
        },
      ],
    },
    {
      id: 'one-row-lookup',
      title: 'Attaching a single value to every row',
      blocks: [
        {
          type: 'p',
          text: 'A subquery like `(SELECT AVG(unit_price) AS avg_price FROM products)` returns exactly one row. Cross joining it adds the average as a new column to every row, which lets you compare each row with the overall value. (Module 3 shows the alternative: a scalar subquery in SELECT.)',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT a.col, b.col
FROM table_a AS a
CROSS JOIN table_b AS b;

-- equivalent old style
SELECT a.col, b.col
FROM table_a AS a, table_b AS b;`,
    parts: [
      { part: 'CROSS JOIN', meaning: 'Every row of a combined with every row of b. No ON clause is allowed.' },
      { part: 'FROM a, b', meaning: 'Comma in FROM without a join condition also gives a cross join.' },
      { part: '(VALUES (...), (...)) AS t(col)', meaning: 'An inline table, handy as one side of a cross join.' },
    ],
  },
  examples: [
    {
      id: 'cj-average',
      title: 'Each laptop compared with the catalogue average',
      problem: 'Product managers want to see how far each laptop’s price is from the average price of all products.',
      tables: ['products'],
      sql: `SELECT p.product_name,
       p.unit_price,
       ROUND(a.avg_price, 2) AS catalogue_avg,
       ROUND(p.unit_price - a.avg_price, 2) AS difference
FROM products AS p
CROSS JOIN (SELECT AVG(unit_price) AS avg_price
            FROM products) AS a
WHERE p.category_id = 1
ORDER BY p.unit_price DESC;`,
      explanation:
        'The subquery returns one row with the average of all 100 prices. Cross joining one row with the laptops simply adds that average to every laptop row, so we can subtract it.',
      lineNotes: [
        { code: '(SELECT AVG(unit_price) ...) AS a', note: 'A derived table with exactly one row and one column.' },
        { code: 'CROSS JOIN', note: '9 laptops × 1 row = 9 rows. Nothing is multiplied by more than one.' },
        { code: 'ROUND(..., 2)', note: 'Rounds to cents for display.' },
      ],
      whyRows:
        'There are 9 laptops (category 1), and the average row is attached to each one, so the result has 9 rows. The average of all products is 337.13, so the cheap Orbit Chromebook 11 is the only laptop below it (difference −37.14).',
      expect: { rowCount: 9, firstRow: ['Kestrel Studio 16', '2199.99', '337.13', '1862.86'] },
    },
    {
      id: 'cj-grid',
      title: 'A complete category × year grid',
      problem: 'A yearly report must show units sold for **every** category in 2023 and 2024, with 0 where nothing was sold.',
      tables: ['categories', 'products', 'order_items', 'orders'],
      sql: `SELECT c.category_name,
       y.order_year,
       COALESCE(SUM(s.quantity), 0) AS units_sold
FROM categories AS c
CROSS JOIN (VALUES (2023), (2024)) AS y(order_year)
LEFT JOIN (
    SELECT p.category_id,
           EXTRACT(YEAR FROM o.order_date) AS order_year,
           oi.quantity
    FROM order_items AS oi
    JOIN orders AS o ON o.order_id = oi.order_id
    JOIN products AS p ON p.product_id = oi.product_id
) AS s
  ON s.category_id = c.category_id
 AND s.order_year = y.order_year
GROUP BY c.category_name, y.order_year
ORDER BY c.category_name, y.order_year;`,
      explanation:
        'The cross join builds the full grid first: 12 categories × 2 years = 24 cells. The LEFT JOIN then attaches sales to each cell. Cells without sales keep NULL, which `COALESCE(..., 0)` turns into 0.',
      lineNotes: [
        { code: 'CROSS JOIN (VALUES (2023), (2024)) AS y(order_year)', note: 'Every category appears once per year.' },
        { code: 'LEFT JOIN ( ... ) AS s', note: 'Sales per line with category and year; cells with no sales are kept.' },
        { code: 'COALESCE(SUM(s.quantity), 0)', note: 'SUM of no rows is NULL; COALESCE shows 0 instead.' },
      ],
      whyRows:
        '12 categories × 2 years = 24 rows. Gift Cards has no products, so both of its rows show 0. Without the cross join, Gift Cards would not appear at all.',
      expect: { rowCount: 24, firstRow: ['Accessories', 2023, 269] },
    },
  ],
  mistakes: [
    {
      title: 'Accidental cross join from a missing condition',
      explanation:
        'Listing two tables with a comma and forgetting the WHERE condition multiplies the rows. The query still runs, so the only warning sign is a result that is far too large (or totals that are far too high).',
      wrongSql: `SELECT COUNT(*) AS row_count
FROM orders o, order_items oi;`,
      fixedSql: `SELECT COUNT(*) AS row_count
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id;`,
      runnable: true,
    },
    {
      title: 'Writing ON with CROSS JOIN',
      explanation: 'A cross join has no condition. `CROSS JOIN b ON ...` is a syntax error. If you need a condition, you want an INNER or LEFT JOIN.',
      wrongSql: `SELECT * FROM departments d CROSS JOIN employees e ON e.department_id = d.department_id;`,
      fixedSql: `SELECT d.department_name, e.last_name
FROM departments d
JOIN employees e ON e.department_id = d.department_id;`,
      runnable: true,
    },
  ],
  recap: {
    concepts: [
      'CROSS JOIN returns every combination: rows(a) × rows(b).',
      'Cross join + LEFT JOIN builds complete grids that include empty combinations.',
      'Cross joining a one-row subquery attaches a single value to every row.',
    ],
    syntax: ['FROM a CROSS JOIN b', '(VALUES (2023), (2024)) AS y(order_year)'],
    takeaways: [
      'Use CROSS JOIN on purpose, for grids and one-row lookups.',
      'A sudden explosion in row count usually means a missing join condition.',
      'A cross join never takes an ON clause.',
    ],
  },
  references: ['pgJoinedTables', 'msFrom'],
  related: ['joins-aggregation', 'subqueries-select-from'],
}
