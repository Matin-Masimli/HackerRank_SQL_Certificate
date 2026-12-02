import type { Lesson } from '../../types'

export const dateFunctions: Lesson = {
  id: 'date-functions',
  moduleId: 'supporting',
  number: '5.3',
  title: 'Date functions',
  summary: 'Extract parts of dates, truncate to months, compute differences and intervals, and filter date ranges safely.',
  topics: ['Date functions'],
  minutes: 18,
  intro: [
    {
      type: 'p',
      text: 'Most business questions have a time dimension: per month, last 30 days, days between order and payment, years of service. PostgreSQL has a rich set of date and time functions. This lesson covers the ones you need most, and their SQL Server equivalents.',
    },
    {
      type: 'callout',
      tone: 'info',
      text: 'The examples use fixed dates (such as 2024-12-31) instead of `CURRENT_DATE`, so their results never change. In real reports you would usually use `CURRENT_DATE`.',
    },
  ],
  concepts: [
    {
      id: 'key-functions',
      title: 'The most useful functions',
      blocks: [
        {
          type: 'table',
          headers: ['Need', 'PostgreSQL', 'Example result'],
          rows: [
            ['Part of a date', "`EXTRACT(YEAR FROM d)`, `EXTRACT(MONTH FROM d)`, `EXTRACT(ISODOW FROM d)`", '2024, 6, 1 (= Monday)'],
            ['First day of month/year', "`DATE_TRUNC('month', d)::date`", '2024-06-01'],
            ['Days between two dates', '`d2 - d1` (date minus date)', '3 (an integer)'],
            ['Add time', "`d + 7`, `d + INTERVAL '1 month'`", '2024-06-08'],
            ['Years/months between', '`AGE(d2, d1)`', '7 years 3 mons 2 days'],
            ['Format as text', "`TO_CHAR(d, 'YYYY-MM')`, `TO_CHAR(d, 'Dy')`", '2024-06, Mon'],
            ['Today', '`CURRENT_DATE`, `NOW()`', '(changes daily)'],
          ],
        },
      ],
    },
    {
      id: 'ranges',
      title: 'Filtering date ranges',
      blocks: [
        {
          type: 'p',
          text: 'The safest pattern for a period is a **half-open range**: `d >= start AND d < next_start`. It works for DATE and TIMESTAMP columns alike, and you never need to know whether a month has 30 or 31 days. Avoid `EXTRACT(...) = ...` in WHERE on large tables: it prevents the use of an index on the column.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT EXTRACT(YEAR FROM order_date)             AS y,
       DATE_TRUNC('month', order_date)::date     AS month_start,
       payment_date - order_date                 AS days_between,
       order_date + INTERVAL '30 days'           AS due_date
FROM ...
WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01';`,
    parts: [
      { part: 'EXTRACT(field FROM d)', meaning: 'Returns a number: YEAR, MONTH, DAY, QUARTER, ISODOW (1 = Monday) …' },
      { part: "DATE_TRUNC('month', d)", meaning: 'Cuts the date to the start of the month (returns a timestamp; `::date` makes it a date).' },
      { part: 'date - date', meaning: 'Number of days as an integer.' },
      { part: "INTERVAL '30 days'", meaning: 'A duration that can be added to or subtracted from dates.' },
    ],
  },
  examples: [
    {
      id: 'df-monthly-orders',
      title: 'Orders per month in 2024',
      problem: 'Show the number of orders for each month of 2024.',
      tables: ['orders'],
      sql: `SELECT DATE_TRUNC('month', order_date)::date AS month,
       COUNT(*) AS orders
FROM orders
WHERE order_date >= '2024-01-01'
  AND order_date <  '2025-01-01'
GROUP BY 1
ORDER BY 1;`,
      explanation: 'DATE_TRUNC maps every date of a month to the first day of that month, which makes a perfect grouping key that still sorts chronologically.',
      lineNotes: [
        { code: "DATE_TRUNC('month', order_date)::date", note: 'e.g. 2024-06-17 → 2024-06-01.' },
        { code: 'WHERE ... >= ... AND ... <', note: 'Half-open range for the whole year.' },
      ],
      whyRows: '12 months → 12 rows. Order volume grew during the year, peaking in November (81 orders).',
      expect: { rowCount: 12, firstRow: ['2024-01-01', 28] },
    },
    {
      id: 'df-days-to-pay',
      title: 'How long customers take to pay',
      problem: 'For each payment method, what is the average and maximum number of days between the order and a completed payment?',
      tables: ['payments', 'orders'],
      sql: `SELECT p.payment_method,
       ROUND(AVG(p.payment_date - o.order_date), 2) AS avg_days_to_pay,
       MAX(p.payment_date - o.order_date)           AS max_days
FROM payments AS p
JOIN orders AS o ON o.order_id = p.order_id
WHERE p.payment_status = 'completed'
GROUP BY p.payment_method
ORDER BY p.payment_method;`,
      explanation: 'Subtracting two DATE values gives the number of days as an integer, which can be averaged like any number.',
      lineNotes: [{ code: 'p.payment_date - o.order_date', note: 'Days between the two dates.' }],
      whyRows: 'Four payment methods → 4 rows. Customers pay quickly: under one day on average, never more than 3 days.',
      expect: { rowCount: 4, firstRow: ['bank_transfer', '0.72', 3] },
    },
    {
      id: 'df-tenure',
      title: 'Years of service at a reference date',
      problem: 'HR wants the completed years of service of Marketing and Finance staff on 31 December 2024.',
      tables: ['employees'],
      sql: `SELECT first_name || ' ' || last_name AS employee,
       hire_date,
       EXTRACT(YEAR FROM AGE(DATE '2024-12-31', hire_date)) AS full_years
FROM employees
WHERE department_id IN (3, 6)
ORDER BY hire_date;`,
      explanation: '`AGE(later, earlier)` returns an interval such as “7 years 11 months 22 days”; EXTRACT(YEAR ...) takes the full years from it. Using a fixed reference date keeps the result stable.',
      lineNotes: [
        { code: "DATE '2024-12-31'", note: 'A typed date literal.' },
        { code: 'AGE(..., hire_date)', note: 'Calendar-aware difference (years, months, days).' },
      ],
      whyRows: 'Marketing and Finance have 5 employees in total. Priya Nair, hired in January 2017, has 7 full years.',
      expect: { rowCount: 5, firstRow: ['Priya Nair', '2017-01-09', 7] },
    },
  ],
  mistakes: [
    {
      title: 'BETWEEN with timestamps',
      explanation:
        "`BETWEEN '2024-03-01' AND '2024-03-31'` on a TIMESTAMP column misses everything after midnight on 31 March. Use `>= '2024-03-01' AND < '2024-04-01'`.",
      wrongSql: `SELECT COUNT(*) FROM (VALUES (TIMESTAMP '2024-03-31 15:00')) AS t(ts)
WHERE ts BETWEEN '2024-03-01' AND '2024-03-31';`,
      fixedSql: `SELECT COUNT(*) FROM (VALUES (TIMESTAMP '2024-03-31 15:00')) AS t(ts)
WHERE ts >= '2024-03-01' AND ts < '2024-04-01';`,
      runnable: true,
    },
    {
      title: 'Grouping by EXTRACT(MONTH) across years',
      explanation: 'EXTRACT(MONTH ...) returns 1–12, so January 2023 and January 2024 land in the same group. Group by year and month, or by DATE_TRUNC(\'month\', ...).',
    },
    {
      title: 'Comparing dates as text',
      explanation: "Dates must be compared as dates. `TO_CHAR(order_date, 'DD/MM/YYYY') > '01/12/2024'` compares strings character by character and gives wrong results.",
    },
  ],
  dialect: [
    {
      title: 'Date arithmetic and today’s date',
      postgres: `SELECT order_date + INTERVAL '30 days' AS due,
       payment_date - order_date      AS days,
       CURRENT_DATE                   AS today
FROM ...`,
      sqlServer: `SELECT DATEADD(day, 30, order_date)          AS due,
       DATEDIFF(day, order_date, payment_date) AS days,
       CAST(GETDATE() AS date)                 AS today
FROM ...`,
      note: 'SQL Server uses DATEADD and DATEDIFF instead of interval arithmetic, `GETDATE()` (or `SYSDATETIME()`) instead of NOW(), `YEAR(d)`/`MONTH(d)` or `DATEPART` instead of EXTRACT, and `DATETRUNC` (SQL Server 2022) or `DATEFROMPARTS` instead of DATE_TRUNC.',
    },
  ],
  recap: {
    concepts: ['EXTRACT returns parts of a date; DATE_TRUNC rounds down to a period.', 'date − date = days; date + interval = new date.', 'Half-open ranges are the safest period filter.'],
    syntax: ['EXTRACT(YEAR FROM d)', "DATE_TRUNC('month', d)::date", 'd2 - d1', "d + INTERVAL '1 month'", 'AGE(d2, d1)'],
    takeaways: ['Group by DATE_TRUNC for time series.', 'Filter periods with >= start AND < next start.', 'Use fixed reference dates for reproducible reports.'],
  },
  references: ['pgDatetime', 'msDateAdd', 'msDateDiff', 'msGetDate'],
  related: ['group-by-multiple', 'arithmetic-sorting'],
}
