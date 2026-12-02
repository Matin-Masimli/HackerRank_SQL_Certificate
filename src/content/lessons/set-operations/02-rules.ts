import type { Lesson } from '../../types'

export const setOperationRules: Lesson = {
  id: 'set-operation-rules',
  moduleId: 'set-operations',
  number: '2.2',
  title: 'Column compatibility, data types and ORDER BY with UNION',
  summary: 'Learn the rules every set operation must follow: same column count, compatible types, one ORDER BY at the end, and parentheses for per-query LIMIT.',
  topics: ['Column compatibility and data types', 'ORDER BY with UNION'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: 'UNION only works when the queries “fit together”. PostgreSQL lines up the result columns **by position**, not by name: the first column of each query goes into the first column of the result, and so on. This lesson covers the rules that make that possible and the most common errors you will see.',
    },
  ],
  concepts: [
    {
      id: 'column-rules',
      title: 'The three column rules',
      blocks: [
        {
          type: 'list',
          ordered: true,
          items: [
            '**Same number of columns** in every query. Otherwise: “each UNION query must have the same number of columns”.',
            '**Compatible types in each position.** Integer and numeric are compatible (the result becomes numeric). Text and integer are not: you get “UNION types text and integer cannot be matched”. Fix it with an explicit CAST, for example `customer_id::text`.',
            '**Names come from the first query.** Aliases in later queries are ignored, so give the first query clear aliases.',
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          text: 'Because columns are matched by position, swapping two columns of the same type (for example first_name and last_name) does not cause an error. It silently mixes data. Always list the columns in the same order.',
        },
      ],
    },
    {
      id: 'order-by-rules',
      title: 'ORDER BY and LIMIT with set operations',
      blocks: [
        {
          type: 'p',
          text: 'A single ORDER BY at the very end sorts the **combined** result. It may use the column names (or aliases) of the first query, or column positions like `ORDER BY 2`.',
        },
        {
          type: 'p',
          text: 'To sort or limit **one** of the queries before combining (for example “top 3 laptops” and “top 3 phones”), wrap that query in parentheses: `(SELECT ... ORDER BY ... LIMIT 3) UNION ALL (SELECT ... ORDER BY ... LIMIT 3)`. Without parentheses, the ORDER BY and LIMIT apply to the whole union.',
        },
      ],
    },
  ],
  syntax: {
    sql: `(SELECT col_a AS name, col_b::numeric AS value
 FROM table_1
 ORDER BY col_b DESC
 LIMIT 3)
UNION ALL
(SELECT col_x, col_y
 FROM table_2
 ORDER BY col_y DESC
 LIMIT 3)
ORDER BY value DESC;`,
    parts: [
      { part: 'col_a AS name', meaning: 'The first query’s aliases become the result column names.' },
      { part: 'col_b::numeric', meaning: 'A cast makes types compatible when they are not.' },
      { part: '( ... LIMIT 3 )', meaning: 'Parentheses let one query have its own ORDER BY / LIMIT.' },
      { part: 'final ORDER BY value', meaning: 'Sorts the combined rows; refers to the first query’s names.' },
    ],
  },
  examples: [
    {
      id: 'sr-top-per-category',
      title: 'Top three per category with parentheses',
      problem: 'For a “premium picks” banner, show the three most expensive laptops and the three most expensive smartphones.',
      tables: ['products', 'categories'],
      sql: `(SELECT c.category_name, p.product_name, p.unit_price
 FROM products AS p
 JOIN categories AS c ON c.category_id = p.category_id
 WHERE c.category_name = 'Laptops'
 ORDER BY p.unit_price DESC
 LIMIT 3)
UNION ALL
(SELECT c.category_name, p.product_name, p.unit_price
 FROM products AS p
 JOIN categories AS c ON c.category_id = p.category_id
 WHERE c.category_name = 'Smartphones'
 ORDER BY p.unit_price DESC
 LIMIT 3)
ORDER BY category_name, unit_price DESC;`,
      explanation:
        'Each parenthesised query picks its own top three. UNION ALL stacks the two lists, and the final ORDER BY sorts the six rows for display.',
      lineNotes: [
        { code: '( ... ORDER BY p.unit_price DESC LIMIT 3 )', note: 'Top three of one category only.' },
        { code: 'UNION ALL', note: 'The two lists cannot overlap (different categories), so there is nothing to de-duplicate.' },
        { code: 'ORDER BY category_name, unit_price DESC', note: 'Uses result column names, not `p.` or `c.` prefixes.' },
      ],
      whyRows:
        '3 laptops + 3 smartphones = 6 rows. Without the parentheses, `LIMIT 3` would apply to the combined result and return only three rows in total.',
      expect: { rowCount: 6, firstRow: ['Laptops', 'Kestrel Studio 16', '2199.99'] },
    },
    {
      id: 'sr-kpis',
      title: 'Mixing integer and numeric values in one column',
      problem: 'Build a small key-figures table: number of customers, total of completed payments and the average completed payment.',
      tables: ['customers', 'payments'],
      sql: `SELECT 'customers' AS metric, COUNT(*) AS value
FROM customers
UNION ALL
SELECT 'completed payments total', SUM(amount)
FROM payments
WHERE payment_status = 'completed'
UNION ALL
SELECT 'average completed payment', ROUND(AVG(amount), 2)
FROM payments
WHERE payment_status = 'completed';`,
      explanation:
        '`COUNT(*)` returns bigint and `SUM(amount)` returns numeric. These types are compatible: PostgreSQL resolves the column to numeric for the whole result. Each query returns one row, so the result is a vertical table of metrics.',
      lineNotes: [
        { code: "'customers' AS metric", note: 'The first query names both result columns.' },
        { code: 'COUNT(*) AS value', note: 'bigint, promoted to numeric because other rows are numeric.' },
        { code: 'ROUND(AVG(amount), 2)', note: 'Rounded to cents for display.' },
      ],
      whyRows: 'Three one-row queries give 3 rows: 350 customers, 725,591.29 received, and an average completed payment of 927.87.',
      expect: { rowCount: 3, firstRow: ['customers', 350] },
    },
    {
      id: 'sr-price-bands',
      title: 'Sorting the combined result by a column',
      problem: 'Pricing wants the very cheap (under 10) and very expensive (over 1,500) products in one list, cheapest first, with a label.',
      tables: ['products'],
      sql: `SELECT product_name, unit_price, 'under 10' AS price_band
FROM products
WHERE unit_price < 10
UNION ALL
SELECT product_name, unit_price, 'over 1500'
FROM products
WHERE unit_price > 1500
ORDER BY unit_price, product_name;`,
      explanation: 'The ORDER BY at the end sorts all nine rows together, mixing rows from both queries by price. Ties at 9.99 are broken by product name.',
      lineNotes: [
        { code: "'under 10' AS price_band", note: 'The label column.' },
        { code: 'ORDER BY unit_price, product_name', note: 'One sort for the whole result.' },
      ],
      whyRows: '5 products cost under 10 and 4 cost over 1,500, so there are 9 rows. Three products cost exactly 9.99; product_name decides their order.',
      expect: { rowCount: 9, firstRow: ['Quill Notebook A5', '5.99', 'under 10'] },
    },
  ],
  mistakes: [
    {
      title: 'Different number of columns',
      explanation: 'Every query in a set operation must return the same number of columns.',
      wrongSql: `SELECT first_name, last_name FROM employees
UNION
SELECT first_name FROM customers;`,
      fixedSql: `SELECT first_name, last_name FROM employees
UNION
SELECT first_name, last_name FROM customers;`,
      runnable: true,
    },
    {
      title: 'Incompatible types in the same position',
      explanation: 'A text column and an integer column cannot share a position. Cast one of them so both are text.',
      wrongSql: `SELECT department_name AS label FROM departments
UNION ALL
SELECT category_id FROM categories;`,
      fixedSql: `SELECT department_name AS label FROM departments
UNION ALL
SELECT category_id::text FROM categories;`,
      runnable: true,
    },
    {
      title: 'ORDER BY inside a query without parentheses',
      explanation: 'An ORDER BY (or LIMIT) is only allowed at the end of the whole statement unless the query is in parentheses.',
      wrongSql: `SELECT product_name FROM products WHERE category_id = 1 ORDER BY unit_price DESC LIMIT 2
UNION ALL
SELECT product_name FROM products WHERE category_id = 2 ORDER BY unit_price DESC LIMIT 2;`,
      fixedSql: `(SELECT product_name FROM products WHERE category_id = 1 ORDER BY unit_price DESC LIMIT 2)
UNION ALL
(SELECT product_name FROM products WHERE category_id = 2 ORDER BY unit_price DESC LIMIT 2);`,
      runnable: true,
    },
    {
      title: 'Sorting by a table-qualified name or a second-query alias',
      explanation:
        'The final ORDER BY sees only the result columns, named by the first query. `ORDER BY p.unit_price` or an alias that only exists in the second query fails. Use the first query’s names or a position number.',
    },
  ],
  dialect: [
    {
      title: 'Limiting each query: LIMIT vs TOP',
      postgres: `(SELECT product_name FROM products ORDER BY unit_price DESC LIMIT 3)
UNION ALL
(SELECT product_name FROM products ORDER BY unit_price LIMIT 3);`,
      sqlServer: `SELECT * FROM (SELECT TOP 3 product_name FROM products ORDER BY unit_price DESC) AS a
UNION ALL
SELECT * FROM (SELECT TOP 3 product_name FROM products ORDER BY unit_price) AS b;`,
      note: 'SQL Server uses `TOP n` instead of `LIMIT n`. A query with TOP and ORDER BY inside a UNION is usually wrapped in a derived table, as shown. SQL Server also offers `OFFSET ... FETCH NEXT n ROWS ONLY` after ORDER BY.',
    },
  ],
  recap: {
    concepts: [
      'Columns are matched by position; names come from the first query.',
      'Each position must have compatible types; CAST when needed.',
      'One ORDER BY at the end sorts the combined result; parentheses allow per-query ORDER BY/LIMIT.',
    ],
    syntax: ['SELECT a::text AS label ... UNION ALL SELECT b ...', '(SELECT ... ORDER BY x LIMIT 3) UNION ALL (SELECT ... LIMIT 3)', '... ORDER BY 2 DESC'],
    takeaways: [
      'Write the column list in the same order in every query.',
      'Put clear aliases on the first query: they name the result.',
      'Use parentheses for “top N per group” built with UNION ALL.',
    ],
  },
  references: ['pgUnion', 'pgCombining', 'pgUnionTypes', 'msUnion', 'msTop'],
  related: ['union-union-all', 'intersect-except'],
}
