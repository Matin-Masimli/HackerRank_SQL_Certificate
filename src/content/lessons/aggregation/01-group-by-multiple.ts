import type { Lesson } from '../../types'

export const groupByMultiple: Lesson = {
  id: 'group-by-multiple',
  moduleId: 'aggregation',
  number: '4.1',
  title: 'GROUP BY with multiple columns',
  summary: 'Group rows by combinations of values (country and year, method and status) and by computed expressions.',
  topics: ['GROUP BY with multiple columns'],
  minutes: 15,
  intro: [
    {
      type: 'p',
      text: 'GROUP BY puts rows with the same values into one group and lets aggregate functions summarise each group. With **several columns**, a group is one **combination** of values: (Brazil, 2023), (Brazil, 2024), (Japan, 2023)… Each combination that exists in the data becomes one result row.',
    },
    {
      type: 'p',
      text: 'Multi-column grouping answers “per X and per Y” questions: orders per country and year, payments per method and status, customers per country and segment.',
    },
    {
      type: 'callout',
      tone: 'info',
      text: '“Grouping and Aggregating Data” is listed in HackerRank’s SQL Intermediate Skills Directory. It is not one of the three stated test topics, but join and subquery questions very often need it.',
    },
  ],
  concepts: [
    {
      id: 'grouping-rule',
      title: 'The SELECT rule',
      blocks: [
        {
          type: 'p',
          text: 'Every column in SELECT must either appear in GROUP BY or be inside an aggregate function. Otherwise PostgreSQL does not know which of the group’s values to show and raises “column must appear in the GROUP BY clause or be used in an aggregate function”.',
        },
        {
          type: 'p',
          text: 'One exception: if you group by a table’s **primary key**, PostgreSQL lets you select other columns of that table, because they are fixed by the key. Many other databases do not allow this, so listing the columns explicitly is the portable habit.',
        },
      ],
    },
    {
      id: 'expressions-nulls',
      title: 'Grouping by expressions and NULL groups',
      blocks: [
        {
          type: 'list',
          items: [
            'You can group by an expression: `GROUP BY EXTRACT(YEAR FROM order_date)`. Repeat the same expression in SELECT, or use the column position: `GROUP BY 1, 2`.',
            'All NULLs of a grouping column fall into **one** group. Customers with an unknown segment form their own “NULL” group.',
            'Only combinations that exist in the data appear. To show missing combinations with 0, build them with a CROSS JOIN (lesson 1.6).',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT col_a, col_b, COUNT(*) AS rows_in_group, SUM(x) AS total
FROM t
WHERE ...
GROUP BY col_a, col_b
ORDER BY col_a, col_b;`,
    parts: [
      { part: 'GROUP BY col_a, col_b', meaning: 'One group per distinct (col_a, col_b) combination.' },
      { part: 'COUNT(*), SUM(x)', meaning: 'Computed separately for every group.' },
      { part: 'GROUP BY 1, 2', meaning: 'Shortcut: group by the first and second SELECT expressions.' },
    ],
  },
  examples: [
    {
      id: 'gm-country-year',
      title: 'Orders per shipping country and year',
      problem: 'The logistics team compares order volumes for three smaller markets in 2023 and 2024.',
      tables: ['orders'],
      sql: `SELECT shipping_country,
       EXTRACT(YEAR FROM order_date) AS order_year,
       COUNT(*) AS orders
FROM orders
WHERE shipping_country IN ('Brazil', 'Japan', 'India')
GROUP BY shipping_country, EXTRACT(YEAR FROM order_date)
ORDER BY shipping_country, order_year;`,
      explanation:
        'Each order belongs to exactly one (country, year) combination. COUNT(*) counts the orders in each combination. The year is computed with EXTRACT and the same expression is used in GROUP BY.',
      lineNotes: [
        { code: 'EXTRACT(YEAR FROM order_date) AS order_year', note: 'A computed grouping column.' },
        { code: 'GROUP BY shipping_country, EXTRACT(...)', note: 'Two grouping keys: country and year.' },
      ],
      whyRows: '3 countries × 2 years = 6 combinations, and each one has orders, so there are 6 rows. Japan grew from 7 orders in 2023 to 33 in 2024.',
      expect: { rowCount: 6, firstRow: ['Brazil', 2023, 6] },
    },
    {
      id: 'gm-segments',
      title: 'Customers per country and segment (with a NULL group)',
      problem: 'Sales wants the customer mix by segment for the Netherlands and Spain.',
      tables: ['customers'],
      sql: `SELECT country,
       customer_segment,
       COUNT(*) AS customers
FROM customers
WHERE country IN ('Netherlands', 'Spain')
GROUP BY country, customer_segment
ORDER BY country, customer_segment;`,
      explanation: 'Customers with an unknown segment (NULL) are not dropped: they form a separate group per country. In ascending order, PostgreSQL puts NULLs last.',
      lineNotes: [{ code: 'GROUP BY country, customer_segment', note: 'NULL segments become their own group.' }],
      whyRows: 'Each country has 3 named segments plus a NULL group: 2 × 4 = 8 rows. Both countries have 2 customers with an unknown segment.',
      expect: { rowCount: 8, firstRow: ['Netherlands', 'Consumer', 10] },
    },
    {
      id: 'gm-quarters',
      title: 'Orders per year and quarter',
      problem: 'Management wants to see quarterly order growth.',
      tables: ['orders'],
      sql: `SELECT EXTRACT(YEAR FROM order_date)    AS order_year,
       EXTRACT(QUARTER FROM order_date) AS order_quarter,
       COUNT(*) AS orders
FROM orders
GROUP BY 1, 2
ORDER BY 1, 2;`,
      explanation: '`GROUP BY 1, 2` refers to the first two expressions of the SELECT list. It is short, but less readable in long queries.',
      lineNotes: [{ code: 'GROUP BY 1, 2', note: 'Positions in the SELECT list.' }],
      whyRows: 'Two years × four quarters = 8 rows. Orders grew every quarter, from 44 in Q1 2023 to 216 in Q4 2024.',
      expect: { rowCount: 8, firstRow: [2023, 1, 44] },
    },
  ],
  mistakes: [
    {
      title: 'Selecting a column that is not grouped',
      explanation: '`shipping_city` is neither grouped nor aggregated, so PostgreSQL cannot choose one city per country.',
      wrongSql: `SELECT shipping_country, shipping_city, COUNT(*)
FROM orders
GROUP BY shipping_country;`,
      fixedSql: `SELECT shipping_country, shipping_city, COUNT(*)
FROM orders
GROUP BY shipping_country, shipping_city;`,
      runnable: true,
    },
    {
      title: 'Grouping by a unique column by accident',
      explanation:
        'Adding `order_id` to GROUP BY creates one group per order, so every count is 1. Group only by the columns that define the level of detail you want.',
      wrongSql: `SELECT shipping_country, COUNT(*) AS orders
FROM orders
WHERE shipping_country = 'Brazil'
GROUP BY shipping_country, order_id;`,
      fixedSql: `SELECT shipping_country, COUNT(*) AS orders
FROM orders
WHERE shipping_country = 'Brazil'
GROUP BY shipping_country;`,
      runnable: true,
    },
  ],
  dialect: [
    {
      title: 'Grouping by a SELECT alias',
      postgres: `SELECT EXTRACT(YEAR FROM order_date) AS order_year, COUNT(*)
FROM orders
GROUP BY order_year;`,
      sqlServer: `SELECT YEAR(order_date) AS order_year, COUNT(*)
FROM orders
GROUP BY YEAR(order_date);`,
      note: 'PostgreSQL accepts an output alias (or position) in GROUP BY. SQL Server does not: repeat the expression. SQL Server’s `YEAR()` corresponds to `EXTRACT(YEAR FROM ...)`.',
    },
  ],
  recap: {
    concepts: [
      'Multi-column GROUP BY creates one group per existing combination of values.',
      'Every selected column must be grouped or aggregated.',
      'NULL values of a grouping column form one group.',
    ],
    syntax: ['GROUP BY country, customer_segment', 'GROUP BY EXTRACT(YEAR FROM order_date)', 'GROUP BY 1, 2'],
    takeaways: [
      'Decide the level of detail first; group by exactly those columns.',
      'Repeat computed expressions in GROUP BY (portable) or use positions.',
      'Missing combinations need a CROSS JOIN if they must appear with 0.',
    ],
  },
  references: ['pgGroupBy', 'pgAggregates', 'hrSkillsDirectory'],
  related: ['having', 'cross-join'],
}
