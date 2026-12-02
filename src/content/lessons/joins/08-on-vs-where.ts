import type { Lesson } from '../../types'

export const onVsWhere: Lesson = {
  id: 'on-vs-where',
  moduleId: 'joins',
  number: '1.8',
  title: 'ON vs WHERE in outer joins',
  summary: 'Learn why a filter in ON keeps unmatched rows while the same filter in WHERE removes them, and how to choose.',
  topics: ['ON vs WHERE in JOIN operations'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: 'For an **inner join**, it makes no difference whether a filter is written in ON or in WHERE. For an **outer join** it matters a lot, and mixing them up is one of the most common sources of wrong answers in SQL tests.',
    },
    {
      type: 'p',
      text: 'The rule: conditions in **ON** decide which right-side rows **match**; unmatched left rows are still kept. Conditions in **WHERE** are applied **after** the join to the finished rows, and they remove any row for which they are not true, including NULL-padded rows.',
    },
  ],
  concepts: [
    {
      id: 'order-of-steps',
      title: 'The order of the steps',
      blocks: [
        {
          type: 'list',
          ordered: true,
          items: [
            'FROM / JOIN … ON: build the joined rows. For a LEFT JOIN, every left row survives this step, matched or padded with NULL.',
            'WHERE: filter the joined rows. A condition on a right-side column is “unknown” for NULL-padded rows, so those rows are removed.',
            'GROUP BY, HAVING, SELECT, ORDER BY run after that.',
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Symptom',
          text: 'A LEFT JOIN whose WHERE clause tests a column of the right table (other than `IS NULL`) has silently become an INNER JOIN.',
        },
      ],
    },
    {
      id: 'choosing',
      title: 'Which one do you need?',
      blocks: [
        {
          type: 'table',
          headers: ['You want …', 'Put the condition in'],
          rows: [
            ['All left rows, but only **some** right rows attached (e.g. only 2024 orders)', 'ON'],
            ['Only left rows that meet a condition (e.g. only customers in Japan)', 'WHERE (condition on the left table)'],
            ['Only left rows that have **no** match', 'WHERE right_key IS NULL'],
            ['Only rows where the right side meets a condition', 'WHERE, or simply use an INNER JOIN'],
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `-- keep all left rows; attach only matching right rows that pass the filter
SELECT ...
FROM left_table l
LEFT JOIN right_table r
  ON r.fk = l.pk
 AND r.some_column = 'value'
WHERE l.other_column = 'x';   -- filters the left rows`,
    parts: [
      { part: "ON ... AND r.some_column = 'value'", meaning: 'Filters the right table before matching. Unmatched left rows remain, with NULLs.' },
      { part: "WHERE l.other_column = 'x'", meaning: 'Filters the final rows. Safe for left-table columns.' },
      { part: "WHERE r.some_column = 'value'", meaning: 'Removes the NULL-padded rows: the LEFT JOIN acts like an INNER JOIN.' },
    ],
  },
  examples: [
    {
      id: 'ow-filter-in-on',
      title: 'Filter in ON: every category, only discontinued products',
      problem: 'For a clearance page, list every category and the discontinued product in it, if there is one.',
      tables: ['categories', 'products'],
      sql: `SELECT c.category_name,
       p.product_name
FROM categories AS c
LEFT JOIN products AS p
  ON p.category_id = c.category_id
 AND p.discontinued = TRUE
ORDER BY c.category_id;`,
      explanation:
        'The condition `p.discontinued = TRUE` is part of the match rule. Products that are not discontinued simply do not match, but every category is still kept, with NULL when it has no discontinued product.',
      lineNotes: [
        { code: 'AND p.discontinued = TRUE', note: 'Only discontinued products can match.' },
        { code: 'LEFT JOIN', note: 'Categories with no matching product are kept with NULL.' },
      ],
      whyRows:
        'All 12 categories appear. Seven of them have exactly one discontinued product; Tablets, Accessories, Smart Home, Office Supplies and Gift Cards have none, so their product_name is NULL.',
      expect: { rowCount: 12, firstRow: ['Laptops', 'Helix Gaming Laptop 17'] },
    },
    {
      id: 'ow-filter-in-where',
      title: 'Same filter in WHERE: the LEFT JOIN becomes an INNER JOIN',
      problem: 'Exactly the same query, but the discontinued filter is moved to WHERE.',
      tables: ['categories', 'products'],
      sql: `SELECT c.category_name,
       p.product_name
FROM categories AS c
LEFT JOIN products AS p
  ON p.category_id = c.category_id
WHERE p.discontinued = TRUE
ORDER BY c.category_id;`,
      explanation:
        'Now the LEFT JOIN first attaches **all** products to their categories. WHERE then keeps only rows where `p.discontinued` is true. For categories without any product (Gift Cards), `p.discontinued` is NULL, and categories whose products are all active have only `false` rows, so all those categories are removed.',
      lineNotes: [
        { code: 'WHERE p.discontinued = TRUE', note: 'NULL = TRUE is unknown, so NULL-padded rows are dropped.' },
      ],
      whyRows:
        'Only the 7 categories that contain a discontinued product remain. The result is identical to an INNER JOIN with the same condition. Compare with the previous example, which returned all 12 categories.',
      expect: { rowCount: 7, firstRow: ['Laptops', 'Helix Gaming Laptop 17'] },
    },
    {
      id: 'ow-december-orders',
      title: 'All customers of a country with their orders from one month',
      problem: 'The Tokyo team wants every customer in Japan, together with any order they placed in December 2024.',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name,
       o.order_id,
       o.order_date
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.customer_id
 AND o.order_date >= '2024-12-01'
WHERE c.country = 'Japan'
ORDER BY c.customer_id, o.order_id;`,
      explanation:
        'The date filter belongs to the **orders** we want to attach, so it goes in ON. The country filter decides which **customers** appear, so it goes in WHERE. Both kinds of filter are in the right place.',
      lineNotes: [
        { code: "AND o.order_date >= '2024-12-01'", note: 'Only December orders can match. Customers without one keep NULLs.' },
        { code: "WHERE c.country = 'Japan'", note: 'A left-table filter: it does not destroy the LEFT JOIN.' },
      ],
      whyRows:
        'Japan has 16 customers. Four of them ordered in December 2024, and customer 59 (Omar Lopez) ordered twice, so there are 5 order rows plus 12 customers with NULL order columns: 17 rows. Moving the date filter to WHERE would return only the 5 order rows.',
      expect: { rowCount: 17, firstRow: [16, 'Karen', 'Green', null, null] },
    },
  ],
  mistakes: [
    {
      title: 'Counting with the filter in WHERE loses the zeros',
      explanation:
        'A common test task: “number of 2024 orders for each customer, including customers with zero”. With the date filter in WHERE, customers without 2024 orders disappear instead of showing 0.',
      wrongSql: `SELECT c.customer_id, COUNT(o.order_id) AS orders_2024
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Brazil'
  AND o.order_date >= '2024-01-01'
GROUP BY c.customer_id
ORDER BY c.customer_id;`,
      fixedSql: `SELECT c.customer_id, COUNT(o.order_id) AS orders_2024
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
                  AND o.order_date >= '2024-01-01'
WHERE c.country = 'Brazil'
GROUP BY c.customer_id
ORDER BY c.customer_id;`,
      runnable: true,
    },
    {
      title: 'Putting a left-table filter in ON',
      explanation:
        'In a LEFT JOIN, a condition on the **left** table inside ON does not remove left rows. `ON ... AND c.country = \'Japan\'` still returns all 350 customers; the non-Japanese ones just get no orders. Filters on the left table belong in WHERE.',
      wrongSql: `SELECT COUNT(DISTINCT c.customer_id) AS customers_returned
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
                  AND c.country = 'Japan';`,
      fixedSql: `SELECT COUNT(DISTINCT c.customer_id) AS customers_returned
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Japan';`,
      runnable: true,
    },
  ],
  recap: {
    concepts: [
      'ON decides which right rows match; WHERE filters the finished rows.',
      'For inner joins, ON and WHERE filters are interchangeable.',
      'For outer joins, a WHERE test on the optional side removes the NULL-padded rows.',
    ],
    syntax: ["LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.order_date >= '2024-01-01'", "WHERE c.country = 'Japan'"],
    takeaways: [
      'Filters on the optional (right) table of a LEFT JOIN go in ON.',
      'Filters on the kept (left) table go in WHERE.',
      'If a LEFT JOIN returns the same rows as an INNER JOIN, check the WHERE clause.',
    ],
  },
  references: ['pgJoinedTables', 'pgTableExpressions', 'msFrom'],
  related: ['left-join', 'joins-aggregation'],
}
