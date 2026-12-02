import type { Lesson } from '../../types'

export const arithmeticSorting: Lesson = {
  id: 'arithmetic-sorting',
  moduleId: 'supporting',
  number: '5.5',
  title: 'Arithmetic, sorting and filtering results',
  summary: 'Calculate line totals and percentages correctly, sort by several keys with NULL control, and page through results with LIMIT/OFFSET.',
  topics: ['Arithmetic expressions', 'Sorting and filtering query results'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: 'Small details decide whether an answer is accepted: a total rounded to 2 decimals, an integer division that silently drops the fraction, a tie broken by a second sort key, NULLs at the top instead of the bottom. This lesson collects these details.',
    },
  ],
  concepts: [
    {
      id: 'arithmetic',
      title: 'Arithmetic and types',
      blocks: [
        {
          type: 'list',
          items: [
            'Operators: `+ - * /` and `%` (remainder). Integer ÷ integer is **integer division**: `7 / 2 = 3`.',
            'Make one side numeric to keep decimals: `7 / 2.0`, `7::numeric / 2`, `100.0 * a / b`.',
            '`ROUND(x, 2)` rounds to 2 decimals; `CEIL`, `FLOOR`, `ABS` are also available.',
            'NUMERIC arithmetic is exact, which is why money columns use NUMERIC(10, 2).',
          ],
        },
      ],
    },
    {
      id: 'sorting',
      title: 'Sorting and limiting',
      blocks: [
        {
          type: 'list',
          items: [
            '`ORDER BY a DESC, b ASC`: b only matters when two rows have the same a. Add a unique column last to make the order fully deterministic.',
            'In PostgreSQL, NULLs sort as if they were larger than any value: last in ASC, first in DESC. Override with `NULLS FIRST` / `NULLS LAST`.',
            'You may sort by a column alias, a position (`ORDER BY 2`) or an expression.',
            '`LIMIT n OFFSET m` skips m rows and returns the next n. Without ORDER BY, the chosen rows are unpredictable.',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT name,
       qty * price                     AS gross,
       ROUND(qty * price * 0.9, 2)     AS net
FROM t
WHERE price BETWEEN 10 AND 100
  AND name NOT LIKE 'Test%'
ORDER BY gross DESC, name ASC NULLS LAST
LIMIT 10 OFFSET 20;`,
    parts: [
      { part: 'qty * price AS gross', meaning: 'Computed column with an alias.' },
      { part: 'ROUND(x, 2)', meaning: 'Round to cents.' },
      { part: 'ORDER BY gross DESC, name', meaning: 'Primary and secondary sort keys.' },
      { part: 'NULLS LAST', meaning: 'Controls where NULLs appear.' },
      { part: 'LIMIT 10 OFFSET 20', meaning: 'Rows 21–30 of the sorted result (page 3 with 10 per page).' },
    ],
  },
  examples: [
    {
      id: 'as-line-totals',
      title: 'Gross, discount and net per order line',
      problem: 'Show the arithmetic behind the lines of orders 2 and 4.',
      tables: ['order_items'],
      sql: `SELECT order_item_id,
       quantity,
       unit_price,
       discount_percentage,
       quantity * unit_price AS gross,
       ROUND(quantity * unit_price * discount_percentage / 100, 2) AS discount_amount,
       ROUND(quantity * unit_price * (1 - discount_percentage / 100), 2) AS net
FROM order_items
WHERE order_id IN (2, 4)
ORDER BY order_item_id;`,
      explanation: 'All columns are NUMERIC or integers multiplied by NUMERIC, so the arithmetic is exact; ROUND only affects the display to cents.',
      lineNotes: [
        { code: 'quantity * unit_price', note: 'Gross line value.' },
        { code: '(1 - discount_percentage / 100)', note: '10% discount → multiply by 0.90.' },
      ],
      whyRows: 'Order 2 has 2 lines and order 4 has 3 lines: 5 rows. The 10 shredders on line 9 make the largest line (1,139.90).',
      expect: { rowCount: 5, firstRow: [3, 1, '14.24', '5.00', '14.24', '0.71', '13.53'] },
    },
    {
      id: 'as-integer-division',
      title: 'Integer division and casting',
      problem: 'Why does 7 / 2 return 3?',
      tables: [],
      sql: `SELECT 7 / 2               AS integer_division,
       7 / 2.0             AS numeric_division,
       7 % 2               AS remainder,
       ROUND(7 / 2.0, 1)   AS rounded,
       CAST(7 AS numeric) / 2 AS cast_first;`,
      explanation: 'Both 7 and 2 are integers, so `/` performs integer division and drops the fraction. As soon as one operand is numeric, the result keeps decimals.',
      lineNotes: [
        { code: '7 / 2', note: 'Integer ÷ integer → 3.' },
        { code: '7 / 2.0', note: '2.0 is numeric → 3.5.' },
        { code: 'CAST(7 AS numeric)', note: 'Casting one operand has the same effect.' },
      ],
      whyRows: 'A SELECT without FROM returns exactly one row with the computed values.',
      expect: { rowCount: 1, firstRow: [3, 3.5, 1, 3.5, 3.5] },
    },
    {
      id: 'as-nulls-first',
      title: 'Sorting with NULLS FIRST and a tie-breaker',
      problem: 'The Dutch team wants customers with an unknown segment at the top, then by segment and last name. Show the first 8.',
      tables: ['customers'],
      sql: `SELECT customer_id,
       first_name,
       last_name,
       customer_segment
FROM customers
WHERE country = 'Netherlands'
ORDER BY customer_segment NULLS FIRST,
         last_name,
         customer_id
LIMIT 8;`,
      explanation: '`NULLS FIRST` moves unknown segments to the top in ascending order. last_name sorts within each segment, and customer_id breaks remaining ties so the result is fully deterministic.',
      lineNotes: [
        { code: 'NULLS FIRST', note: 'Default for ASC would be NULLS LAST.' },
        { code: 'customer_id', note: 'A unique tie-breaker.' },
        { code: 'LIMIT 8', note: 'Only the first 8 rows of the sorted list.' },
      ],
      whyRows: 'The two Dutch customers without a segment come first, followed by the first six Consumer customers in last-name order.',
      expect: { rowCount: 8, firstRow: [140, 'Sofia', 'Anderson', null] },
    },
  ],
  mistakes: [
    {
      title: 'Integer division in percentages',
      explanation: 'COUNT returns integers, so `delivered / total * 100` is 0 for any share below 100%.',
      wrongSql: `SELECT SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) / COUNT(*) * 100 AS pct_delivered
FROM orders;`,
      fixedSql: `SELECT ROUND(100.0 * SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) / COUNT(*), 1) AS pct_delivered
FROM orders;`,
      runnable: true,
    },
    {
      title: 'LIMIT without a deterministic ORDER BY',
      explanation: 'If two products share a price, `ORDER BY unit_price DESC LIMIT 5` may return either of them. Always add a unique tie-breaker when the exact rows matter.',
    },
    {
      title: 'Rounding too early',
      explanation: 'Rounding each line and then summing can differ by a cent from summing first and rounding once. Round at the end unless the business rule says otherwise.',
    },
  ],
  dialect: [
    {
      title: 'LIMIT/OFFSET vs TOP and OFFSET … FETCH',
      postgres: `SELECT product_name FROM products
ORDER BY unit_price DESC
LIMIT 10 OFFSET 10;`,
      sqlServer: `SELECT product_name FROM products
ORDER BY unit_price DESC
OFFSET 10 ROWS FETCH NEXT 10 ROWS ONLY;
-- first rows only: SELECT TOP 10 ...`,
      note: 'SQL Server uses `TOP n` or the standard `OFFSET ... FETCH`. SQL Server sorts NULLs first in ascending order and does not support `NULLS FIRST/LAST`; emulate it with `ORDER BY CASE WHEN col IS NULL THEN 0 ELSE 1 END, col`.',
    },
  ],
  recap: {
    concepts: ['Integer ÷ integer truncates; make one operand numeric.', 'ORDER BY can use several keys and NULLS FIRST/LAST.', 'LIMIT/OFFSET paginate a sorted result.'],
    syntax: ['100.0 * a / b', 'ROUND(x, 2)', 'ORDER BY a DESC, b NULLS LAST', 'LIMIT 10 OFFSET 20'],
    takeaways: ['Watch out for integer division in rates and percentages.', 'Add a unique tie-breaker to ORDER BY when order matters.', 'Round once, at the end.'],
  },
  references: ['pgMath', 'pgOrderBy', 'pgLimit', 'msTop'],
  related: ['date-functions', 'case-when'],
}
