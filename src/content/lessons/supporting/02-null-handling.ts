import type { Lesson } from '../../types'

export const nullHandling: Lesson = {
  id: 'null-handling',
  moduleId: 'supporting',
  number: '5.2',
  title: 'NULL handling: COALESCE, NULLIF and NULL comparisons',
  summary: 'Understand three-valued logic, replace NULLs for display, avoid division by zero, and compare values that may be NULL.',
  topics: ['COALESCE and NULL handling', 'NULL comparisons'],
  minutes: 18,
  intro: [
    {
      type: 'p',
      text: 'NULL means “unknown” or “missing”. It is not zero, not an empty string and not false. Any comparison with NULL (`=`, `<>`, `<`) gives **unknown**, and WHERE only keeps rows where the condition is **true**. This is why NULLs silently disappear from many results.',
    },
    {
      type: 'p',
      text: 'NULLs appear in querylab_db both as stored values (customers without a city, web orders without a sales rep) and as results of outer joins. Handling them correctly is essential for joins and subqueries.',
    },
  ],
  concepts: [
    {
      id: 'three-valued',
      title: 'Three-valued logic',
      blocks: [
        {
          type: 'table',
          headers: ['Expression', 'Result'],
          rows: [
            ['NULL = NULL', 'unknown (not true!)'],
            ['NULL <> 5', 'unknown'],
            ['NULL IS NULL', 'true'],
            ['TRUE AND unknown', 'unknown'],
            ['TRUE OR unknown', 'true'],
            ['NULL + 10', 'NULL'],
          ],
        },
        {
          type: 'p',
          text: 'Use `IS NULL` / `IS NOT NULL` to test for NULL. Use `IS DISTINCT FROM` / `IS NOT DISTINCT FROM` to compare two values when either may be NULL: they treat two NULLs as equal and a NULL vs a value as different.',
        },
      ],
    },
    {
      id: 'functions',
      title: 'COALESCE and NULLIF',
      blocks: [
        {
          type: 'list',
          items: [
            '`COALESCE(a, b, c)` returns the first argument that is not NULL. Typical: `COALESCE(city, \'unknown\')`, `COALESCE(SUM(x), 0)`.',
            '`NULLIF(a, b)` returns NULL if a equals b, otherwise a. Typical: `x / NULLIF(y, 0)` returns NULL instead of a division-by-zero error.',
            'Aggregates ignore NULLs: `AVG` averages only non-NULL values; `COUNT(col)` counts non-NULL values.',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `WHERE col IS NULL
WHERE a IS DISTINCT FROM b
SELECT COALESCE(col, 'default') ...
SELECT x / NULLIF(y, 0) ...`,
    parts: [
      { part: 'IS NULL / IS NOT NULL', meaning: 'The only correct way to test for NULL.' },
      { part: 'IS DISTINCT FROM', meaning: 'Like `<>`, but NULL-safe: NULL vs NULL is not distinct, NULL vs value is distinct.' },
      { part: 'COALESCE(a, b, ...)', meaning: 'First non-NULL argument.' },
      { part: 'NULLIF(a, b)', meaning: 'NULL when a = b; protects divisions.' },
    ],
  },
  examples: [
    {
      id: 'nh-unknown-city',
      title: 'Showing a label instead of NULL',
      problem: 'Customer service wants the list of customers whose city is unknown, with a readable placeholder.',
      tables: ['customers'],
      sql: `SELECT customer_id,
       first_name,
       last_name,
       COALESCE(city, '(unknown)') AS city,
       country
FROM customers
WHERE city IS NULL
ORDER BY customer_id;`,
      explanation: '`WHERE city IS NULL` finds the rows; COALESCE replaces the NULL with a label only in the output. The stored data is unchanged.',
      lineNotes: [
        { code: 'WHERE city IS NULL', note: '`city = NULL` would return nothing.' },
        { code: "COALESCE(city, '(unknown)')", note: 'Display value for missing cities.' },
      ],
      whyRows: '17 customers have no city on file.',
      expect: { rowCount: 17, firstRow: [42, 'Ethan', 'King', '(unknown)', 'France'] },
    },
    {
      id: 'nh-return-rate',
      title: 'NULLIF to avoid division by zero',
      problem: 'Compute the return rate (returned units ÷ sold units) for every Audio product, including one that never sold.',
      tables: ['products', 'order_items', 'returns'],
      sql: `SELECT p.product_name,
       COALESCE(s.sold, 0)     AS units_sold,
       COALESCE(r.returned, 0) AS units_returned,
       ROUND(100.0 * COALESCE(r.returned, 0)
             / NULLIF(COALESCE(s.sold, 0), 0), 1) AS return_rate_pct
FROM products AS p
LEFT JOIN (SELECT product_id, SUM(quantity) AS sold
           FROM order_items GROUP BY product_id) AS s
  ON s.product_id = p.product_id
LEFT JOIN (SELECT oi.product_id, SUM(r.quantity) AS returned
           FROM returns AS r
           JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
           GROUP BY oi.product_id) AS r
  ON r.product_id = p.product_id
WHERE p.category_id = 4
ORDER BY p.product_name;`,
      explanation:
        'Products without sales get NULL from the LEFT JOIN; COALESCE shows 0. For the rate, NULLIF turns a 0 divisor into NULL, so the division returns NULL (“no rate”) instead of an error.',
      lineNotes: [
        { code: 'COALESCE(s.sold, 0)', note: 'No matching sales row → 0.' },
        { code: 'NULLIF(COALESCE(s.sold, 0), 0)', note: '0 becomes NULL, so dividing is safe.' },
        { code: '100.0 * ...', note: 'Forces numeric division.' },
      ],
      whyRows: 'The 10 Audio products give 10 rows. Helix Gaming Headset never sold, so its rate is NULL; Nimbus Buds Pro has the highest rate (7.4%).',
      expect: { rowCount: 10, firstRow: ['Helix Gaming Headset', 0, 0, null] },
    },
    {
      id: 'nh-distinct-from',
      title: '<> vs IS DISTINCT FROM',
      problem: 'How many orders were shipped to a different city than the customer’s home city?',
      tables: ['orders', 'customers'],
      sql: `SELECT COUNT(*) FILTER (WHERE o.shipping_city <> c.city)               AS with_not_equal,
       COUNT(*) FILTER (WHERE o.shipping_city IS DISTINCT FROM c.city) AS with_is_distinct_from
FROM orders AS o
JOIN customers AS c ON c.customer_id = o.customer_id;`,
      explanation:
        'When the customer’s city is unknown but the order has a shipping city (or the other way round), `<>` gives unknown and the row is not counted. IS DISTINCT FROM treats “NULL vs a value” as different.',
      lineNotes: [
        { code: 'COUNT(*) FILTER (WHERE ...)', note: 'PostgreSQL shorthand for conditional counting.' },
        { code: 'IS DISTINCT FROM', note: 'NULL-safe inequality.' },
      ],
      whyRows: 'One row with two counts: 76 orders with `<>`, but 88 with IS DISTINCT FROM. The 12 extra orders involve a NULL city on one side.',
      expect: { rowCount: 1, firstRow: [76, 88] },
    },
  ],
  mistakes: [
    {
      title: 'Using = NULL',
      explanation: '`= NULL` is never true. The query runs and returns nothing.',
      wrongSql: `SELECT COUNT(*) FROM customers WHERE city = NULL;`,
      fixedSql: `SELECT COUNT(*) FROM customers WHERE city IS NULL;`,
      runnable: true,
    },
    {
      title: 'Negative filters silently drop NULLs',
      explanation: '`WHERE customer_segment <> \'Consumer\'` does not return customers whose segment is NULL. Add `OR customer_segment IS NULL` if they belong in the result.',
      wrongSql: `SELECT COUNT(*) AS not_consumer FROM customers
WHERE customer_segment <> 'Consumer';`,
      fixedSql: `SELECT COUNT(*) AS not_consumer FROM customers
WHERE customer_segment IS DISTINCT FROM 'Consumer';`,
      runnable: true,
    },
    {
      title: 'Arithmetic with NULL',
      explanation: 'Any arithmetic with NULL returns NULL: `price * NULL` is NULL. Wrap optional values in COALESCE when a default makes sense.',
    },
  ],
  dialect: [
    {
      title: 'COALESCE vs ISNULL',
      postgres: `SELECT COALESCE(city, 'unknown') FROM customers;`,
      sqlServer: `SELECT ISNULL(city, 'unknown') FROM customers;
-- COALESCE also works`,
      note: '`ISNULL(a, b)` is SQL Server specific and takes exactly two arguments; its result type is the type of the first argument. COALESCE is standard and accepts many arguments. (In PostgreSQL, `ISNULL` is not a function.) SQL Server 2022 also supports `IS DISTINCT FROM`.',
    },
  ],
  recap: {
    concepts: ['Comparisons with NULL are unknown; WHERE keeps only true.', 'COALESCE replaces NULL; NULLIF creates NULL.', 'IS DISTINCT FROM is a NULL-safe comparison.'],
    syntax: ['col IS NULL', "COALESCE(col, 'x')", 'a / NULLIF(b, 0)', 'a IS DISTINCT FROM b'],
    takeaways: ['Never write = NULL.', 'Check negative filters (<>, NOT IN) for missing NULL rows.', 'Protect every division whose divisor can be 0 with NULLIF.'],
  },
  references: ['pgComparison', 'pgConditional', 'msIsNull'],
  related: ['case-when', 'in-not-in', 'left-join'],
}
