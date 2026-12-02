import type { Lesson } from '../../types'

export const caseWhen: Lesson = {
  id: 'case-when',
  moduleId: 'supporting',
  number: '5.1',
  title: 'CASE WHEN',
  summary: 'Return different values depending on conditions: labels, bands, conditional counts and custom sort orders.',
  topics: ['CASE WHEN'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: '`CASE` is SQL’s “if … then … else”. It checks conditions from top to bottom and returns the value of the **first** condition that is true. If none is true, it returns the ELSE value, or NULL when there is no ELSE.',
    },
    {
      type: 'p',
      text: 'You will use it inside bigger queries all the time: to label rows (price bands, customer tiers), to count only some rows inside an aggregate (“delivered orders per country”), and to sort in a custom order.',
    },
  ],
  concepts: [
    {
      id: 'two-forms',
      title: 'Searched CASE and simple CASE',
      blocks: [
        {
          type: 'code',
          caption: 'Searched CASE: any conditions',
          sql: `CASE WHEN unit_price < 50   THEN 'cheap'
     WHEN unit_price < 1000 THEN 'mid'
     ELSE 'premium'
END`,
        },
        {
          type: 'code',
          caption: 'Simple CASE: compare one expression with values',
          sql: `CASE order_status WHEN 'pending'    THEN 1
                  WHEN 'processing' THEN 2
                  ELSE 3
END`,
        },
        {
          type: 'p',
          text: 'Because the first true branch wins, put the most specific (or smallest range) conditions first. All branches must return compatible types.',
        },
      ],
    },
    {
      id: 'conditional-aggregation',
      title: 'Conditional aggregation',
      blocks: [
        {
          type: 'p',
          text: '`SUM(CASE WHEN condition THEN 1 ELSE 0 END)` counts rows that meet a condition, inside a normal GROUP BY. Several such columns turn rows into a small pivot table: one column per status, method or year.',
        },
        {
          type: 'callout',
          tone: 'tip',
          text: 'PostgreSQL also offers `COUNT(*) FILTER (WHERE condition)`, which is shorter. The CASE form works in every database.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT col,
       CASE WHEN cond1 THEN result1
            WHEN cond2 THEN result2
            ELSE default_result
       END AS label,
       SUM(CASE WHEN cond THEN 1 ELSE 0 END) AS matching_rows
FROM t
GROUP BY col;`,
    parts: [
      { part: 'CASE WHEN ... THEN ...', meaning: 'Conditions are tested in order; the first true one decides.' },
      { part: 'ELSE', meaning: 'Value when no condition is true. Without ELSE the result is NULL.' },
      { part: 'END AS label', meaning: 'Every CASE ends with END; give the column an alias.' },
      { part: 'SUM(CASE ... THEN 1 ELSE 0 END)', meaning: 'Counts the rows that meet a condition.' },
    ],
  },
  examples: [
    {
      id: 'cw-price-bands',
      title: 'Products per price band',
      problem: 'How is the catalogue spread across four price bands?',
      tables: ['products'],
      sql: `SELECT CASE WHEN unit_price < 50   THEN 'under 50'
            WHEN unit_price < 200  THEN '50 to 199'
            WHEN unit_price < 1000 THEN '200 to 999'
            ELSE '1000 and more'
       END AS price_band,
       COUNT(*) AS products
FROM products
GROUP BY 1
ORDER BY MIN(unit_price);`,
      explanation:
        'CASE assigns each product to one band; GROUP BY 1 groups by that label. Because a 30-euro product also matches `< 200`, the order of the WHEN branches matters: the first match wins.',
      lineNotes: [
        { code: "WHEN unit_price < 50 THEN 'under 50'", note: 'Checked first.' },
        { code: "WHEN unit_price < 200 THEN '50 to 199'", note: 'Only reached when the price is at least 50.' },
        { code: 'ORDER BY MIN(unit_price)', note: 'Sorts the bands by their cheapest product, not alphabetically.' },
      ],
      whyRows: 'Four bands, so 4 rows: 28 products under 50, 29 from 50 to 199, 35 from 200 to 999 and 8 at 1,000 or more.',
      expect: { rowCount: 4, firstRow: ['under 50', 28] },
    },
    {
      id: 'cw-conditional-counts',
      title: 'Delivered and cancelled orders per country',
      problem: 'For each shipping country, show all orders, delivered orders and cancelled orders in one row.',
      tables: ['orders'],
      sql: `SELECT shipping_country,
       COUNT(*) AS orders,
       SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN order_status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
FROM orders
GROUP BY shipping_country
ORDER BY orders DESC;`,
      explanation: 'Each CASE turns a row into 1 or 0; summing them counts the matching rows per group. One query replaces three separate COUNT queries.',
      lineNotes: [{ code: "SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END)", note: 'Counts only delivered orders in each country.' }],
      whyRows: '11 shipping countries → 11 rows. The United States received the most orders (219: 189 delivered, 19 cancelled).',
      expect: { rowCount: 11, firstRow: ['United States', 219, 189, 19] },
    },
    {
      id: 'cw-custom-sort',
      title: 'CASE in ORDER BY: a business sort order',
      problem: 'The warehouse wants the latest orders sorted by urgency: pending first, then processing, then shipped.',
      tables: ['orders'],
      sql: `SELECT order_id,
       order_status
FROM orders
WHERE order_date >= '2024-12-27'
ORDER BY CASE order_status
           WHEN 'pending'    THEN 1
           WHEN 'processing' THEN 2
           WHEN 'shipped'    THEN 3
           ELSE 4
         END,
         order_id;`,
      explanation: 'Alphabetical order would put “pending” after “processing”. The CASE maps each status to a number that represents its urgency, and ORDER BY sorts by that number.',
      lineNotes: [{ code: 'ORDER BY CASE order_status ... END', note: 'A simple CASE used only for sorting.' }],
      whyRows: '13 orders from 27 December onwards: 6 pending, 4 processing and 3 shipped, in that order.',
      expect: { rowCount: 13, firstRow: [888, 'pending'] },
    },
  ],
  mistakes: [
    {
      title: 'Overlapping conditions in the wrong order',
      explanation: 'With the widest condition first, every product below 1,000 becomes “200 to 999”: the narrower branches are never reached.',
      wrongSql: `SELECT CASE WHEN unit_price < 1000 THEN '200 to 999'
            WHEN unit_price < 200  THEN '50 to 199'
            ELSE '1000 and more' END AS band,
       COUNT(*)
FROM products GROUP BY 1;`,
      fixedSql: `SELECT CASE WHEN unit_price < 200  THEN 'under 200'
            WHEN unit_price < 1000 THEN '200 to 999'
            ELSE '1000 and more' END AS band,
       COUNT(*)
FROM products GROUP BY 1;`,
      runnable: true,
    },
    {
      title: 'Forgetting ELSE',
      explanation: 'Without ELSE, unmatched rows get NULL. In conditional sums that is harmless (SUM ignores NULL), but in labels it creates an unexpected NULL group.',
    },
    {
      title: 'Mixing types in branches',
      explanation: '`CASE WHEN x THEN 1 ELSE \'none\' END` fails: all branches must have compatible types. Use text for all (`\'1\'`) or numbers for all.',
    },
  ],
  dialect: [
    {
      title: 'CASE vs IIF',
      postgres: `SELECT CASE WHEN stock_quantity = 0 THEN 'out' ELSE 'in' END AS stock
FROM products;`,
      sqlServer: `SELECT IIF(stock_quantity = 0, 'out', 'in') AS stock
FROM products;
-- CASE works in SQL Server too`,
      note: 'CASE is standard SQL and works in both. SQL Server also has `IIF(condition, a, b)` as a shortcut for a two-branch CASE.',
    },
  ],
  recap: {
    concepts: ['CASE returns the value of the first true condition.', 'Without ELSE the result is NULL.', 'SUM(CASE ... THEN 1 ELSE 0 END) counts rows meeting a condition.'],
    syntax: ["CASE WHEN x < 50 THEN 'low' ELSE 'high' END", "CASE status WHEN 'pending' THEN 1 ELSE 2 END", 'SUM(CASE WHEN cond THEN 1 ELSE 0 END)'],
    takeaways: ['Order WHEN branches from most specific to most general.', 'Use conditional aggregation to build pivot-style reports.', 'CASE in ORDER BY implements business sort orders.'],
  },
  references: ['pgConditional', 'msCase'],
  related: ['null-handling', 'group-by-multiple'],
}
