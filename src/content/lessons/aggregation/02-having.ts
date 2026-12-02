import type { Lesson } from '../../types'

export const havingLesson: Lesson = {
  id: 'having',
  moduleId: 'aggregation',
  number: '4.2',
  title: 'HAVING, and WHERE vs HAVING',
  summary: 'Filter groups after aggregation with HAVING, filter rows before it with WHERE, and combine both correctly.',
  topics: ['HAVING', 'WHERE vs HAVING'],
  minutes: 15,
  intro: [
    {
      type: 'p',
      text: '`HAVING` filters **groups**. It runs after GROUP BY, so it can use aggregate results: “customers with more than 8 orders”, “categories whose average price is above 400”. `WHERE` filters **rows** before they are grouped, so it cannot use aggregates.',
    },
  ],
  concepts: [
    {
      id: 'logical-order',
      title: 'The logical order of a query',
      blocks: [
        {
          type: 'list',
          ordered: true,
          items: [
            '`FROM` / `JOIN`: build the rows.',
            '`WHERE`: remove rows.',
            '`GROUP BY`: form groups from the remaining rows.',
            '`HAVING`: remove groups.',
            '`SELECT`: compute output columns.',
            '`ORDER BY` / `LIMIT`: sort and cut.',
          ],
        },
        {
          type: 'p',
          text: 'This order explains the rules: WHERE cannot see aggregates (they do not exist yet), and HAVING can. It also explains why a SELECT alias usually cannot be used in WHERE or HAVING: aliases are created later. Repeat the aggregate in HAVING instead.',
        },
      ],
    },
    {
      id: 'which-one',
      title: 'Which filter goes where?',
      blocks: [
        {
          type: 'table',
          headers: ['Condition', 'Clause'],
          rows: [
            ['On a column of single rows (`order_status`, `country`, dates)', 'WHERE'],
            ['On an aggregate (`COUNT(*)`, `SUM(amount)`, `AVG(price)`)', 'HAVING'],
            ['On a grouping column', 'WHERE (faster: fewer rows are grouped), although HAVING also works'],
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT group_col, COUNT(*) AS n, AVG(x) AS avg_x
FROM t
WHERE row_condition
GROUP BY group_col
HAVING COUNT(*) > 10
   AND AVG(x) > 100
ORDER BY n DESC;`,
    parts: [
      { part: 'WHERE row_condition', meaning: 'Applied to each row before grouping.' },
      { part: 'HAVING COUNT(*) > 10', meaning: 'Applied to each group after aggregation.' },
      { part: 'AND AVG(x) > 100', meaning: 'HAVING can combine several aggregate conditions.' },
    ],
  },
  examples: [
    {
      id: 'hv-frequent-customers',
      title: 'Customers with more than 8 orders',
      problem: 'The loyalty team wants every customer who has placed more than 8 orders.',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       COUNT(*) AS orders
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING COUNT(*) > 8
ORDER BY orders DESC, c.customer_id;`,
      explanation: 'GROUP BY makes one group per customer and COUNT(*) counts their orders. HAVING then keeps only groups with a count above 8.',
      lineNotes: [{ code: 'HAVING COUNT(*) > 8', note: 'A condition on the aggregate: impossible in WHERE.' }],
      whyRows: '11 customers have more than 8 orders. Liam Walker leads with 13; five customers have exactly 9.',
      expect: { rowCount: 11, firstRow: [148, 'Liam Walker', 13] },
    },
    {
      id: 'hv-where-and-having',
      title: 'WHERE and HAVING together',
      problem: 'Which categories have an average price above 400, counting only products that are still sold (not discontinued)?',
      tables: ['categories', 'products'],
      sql: `SELECT c.category_name,
       ROUND(AVG(p.unit_price), 2) AS avg_price,
       COUNT(*) AS active_products
FROM categories AS c
JOIN products AS p ON p.category_id = c.category_id
WHERE NOT p.discontinued
GROUP BY c.category_name
HAVING AVG(p.unit_price) > 400
ORDER BY avg_price DESC;`,
      explanation: 'WHERE first removes discontinued products (a row condition). The remaining products are grouped by category, and HAVING keeps categories whose average is above 400 (a group condition).',
      lineNotes: [
        { code: 'WHERE NOT p.discontinued', note: 'Row filter, before grouping.' },
        { code: 'HAVING AVG(p.unit_price) > 400', note: 'Group filter, after grouping. The alias avg_price cannot be used here.' },
      ],
      whyRows:
        'Three categories qualify: Laptops (1,162.49), Smartphones (828.74) and Tablets (451.24). Monitors would have qualified with all products, but removing the discontinued Aurora Studio Display lowers its average below 400.',
      expect: { rowCount: 3, firstRow: ['Laptops', '1162.49', 8] },
    },
    {
      id: 'hv-two-aggregates',
      title: 'Two aggregate conditions',
      problem: 'Which products appeared in at least 40 different orders with an average discount above 3%?',
      tables: ['products', 'order_items'],
      sql: `SELECT p.product_name,
       COUNT(DISTINCT oi.order_id) AS orders,
       ROUND(AVG(oi.discount_percentage), 2) AS avg_discount
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
GROUP BY p.product_id, p.product_name
HAVING COUNT(DISTINCT oi.order_id) >= 40
   AND AVG(oi.discount_percentage) > 3
ORDER BY orders DESC;`,
      explanation: 'Both conditions are on aggregates, so both go in HAVING and are combined with AND.',
      lineNotes: [{ code: 'HAVING ... AND ...', note: 'Several group conditions, just like several WHERE conditions.' }],
      whyRows: 'Only Nimbus Buds Pro meets both conditions: 45 orders with an average discount of 3.56%.',
      expect: { rowCount: 1, firstRow: ['Nimbus Buds Pro', 45, '3.56'] },
    },
  ],
  mistakes: [
    {
      title: 'Aggregate in WHERE',
      explanation: 'WHERE runs before groups exist, so PostgreSQL rejects aggregates there: “aggregate functions are not allowed in WHERE”.',
      wrongSql: `SELECT customer_id, COUNT(*) AS orders
FROM orders
WHERE COUNT(*) > 8
GROUP BY customer_id;`,
      fixedSql: `SELECT customer_id, COUNT(*) AS orders
FROM orders
GROUP BY customer_id
HAVING COUNT(*) > 8;`,
      runnable: true,
    },
    {
      title: 'Using the SELECT alias in HAVING',
      explanation: 'In PostgreSQL, HAVING cannot refer to an output alias such as `orders`. Repeat the aggregate expression.',
      wrongSql: `SELECT customer_id, COUNT(*) AS orders
FROM orders
GROUP BY customer_id
HAVING orders > 8;`,
      fixedSql: `SELECT customer_id, COUNT(*) AS orders
FROM orders
GROUP BY customer_id
HAVING COUNT(*) > 8;`,
      runnable: true,
    },
    {
      title: 'Row conditions in HAVING',
      explanation:
        'A condition like `HAVING order_status = \'delivered\'` only works if order_status is a grouping column, and it filters groups instead of rows. To count delivered orders only, filter in WHERE before grouping.',
    },
  ],
  recap: {
    concepts: ['WHERE filters rows before grouping; HAVING filters groups after.', 'Aggregates are allowed in HAVING, not in WHERE.', 'Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.'],
    syntax: ['GROUP BY g HAVING COUNT(*) > 8', 'WHERE NOT discontinued GROUP BY c HAVING AVG(price) > 400'],
    takeaways: [
      'Ask: is this condition about one row or about a group?',
      'Repeat aggregate expressions in HAVING instead of using aliases.',
      'Filter as early as possible: row conditions belong in WHERE.',
    ],
  },
  references: ['pgGroupBy', 'pgSelect', 'pgAggregates'],
  related: ['group-by-multiple', 'grouping-business-problems'],
}
