import type { Lesson } from '../../types'

export const leftJoin: Lesson = {
  id: 'left-join',
  moduleId: 'joins',
  number: '1.3',
  title: 'LEFT JOIN, unmatched rows and NULL',
  summary: 'Keep every row of the left table, fill missing matches with NULL, and use that to find rows that have no partner.',
  topics: ['LEFT JOIN', 'NULL values and unmatched records'],
  minutes: 20,
  intro: [
    {
      type: 'p',
      text: '`LEFT JOIN` (also written `LEFT OUTER JOIN`) returns **every row of the left table**. When a left row has matches, you get one row per match, just like an inner join. When it has **no** match, you still get the left row once, and every column from the right table is NULL.',
    },
    {
      type: 'p',
      text: 'This solves a very common business problem: “show all X, together with Y if it exists”. All customers with their orders, including customers who never ordered. All categories with their products, including empty categories. All orders with their payment, including unpaid orders.',
    },
    {
      type: 'callout',
      tone: 'info',
      text: 'The table written **before** `LEFT JOIN` is the left table: the one whose rows are all kept. Changing the order of the tables changes the result.',
    },
  ],
  concepts: [
    {
      id: 'null-padding',
      title: 'NULL padding for unmatched rows',
      blocks: [
        {
          type: 'p',
          text: 'When a left row has no partner, PostgreSQL produces one row with the left values and NULL in every right-side column. This NULL means “there was no matching row”. It is different from a NULL that is stored in the table, for example a customer whose city is unknown.',
        },
        {
          type: 'table',
          headers: ['customer', 'order_id', 'Meaning'],
          rows: [
            ['Customer with 3 orders', '3 rows with order ids', 'one row per match'],
            ['Customer with 0 orders', '1 row, `order_id` is NULL', 'no match, padded with NULL'],
          ],
        },
      ],
    },
    {
      id: 'anti-join',
      title: 'Finding rows without a match (anti-join)',
      blocks: [
        {
          type: 'p',
          text: 'To find left rows that have **no** match, do a LEFT JOIN and keep the rows where a right-side column that can never be NULL in a real match (normally the primary key) is NULL: `WHERE o.order_id IS NULL`. This pattern is called an **anti-join**. You will meet another way to write it, `NOT EXISTS`, in Module 3.',
        },
        {
          type: 'callout',
          tone: 'warning',
          text: 'Test the right table’s **primary key** (or another NOT NULL column) for NULL. If you test a column that can be NULL in real data, such as `o.shipping_city`, you will also catch matched rows that simply have an empty value.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT l.col, r.col
FROM left_table AS l
LEFT JOIN right_table AS r
  ON r.foreign_key = l.primary_key;

-- rows of left_table with no match:
SELECT l.*
FROM left_table AS l
LEFT JOIN right_table AS r ON r.foreign_key = l.primary_key
WHERE r.primary_key IS NULL;`,
    parts: [
      { part: 'LEFT JOIN', meaning: 'Keep all rows of the left table. `LEFT OUTER JOIN` is the same.' },
      { part: 'ON ...', meaning: 'Decides which right rows match. Rows with no match get NULLs.' },
      { part: 'WHERE r.primary_key IS NULL', meaning: 'Anti-join: keep only left rows that had no match.' },
    ],
  },
  examples: [
    {
      id: 'lj-empty-category',
      title: 'Categories with their products, including an empty category',
      problem: 'The catalogue team is reviewing Office Supplies and the new Gift Cards category. List each category with its products, and show the category even if it has no products yet.',
      tables: ['categories', 'products'],
      sql: `SELECT c.category_name,
       p.product_name,
       p.unit_price
FROM categories AS c
LEFT JOIN products AS p
  ON p.category_id = c.category_id
WHERE c.category_name IN ('Office Supplies', 'Gift Cards')
ORDER BY c.category_name, p.product_name;`,
      explanation:
        'Categories is the left table, so both categories are kept. Office Supplies matches nine products. Gift Cards matches nothing, so it appears once with NULL product columns.',
      lineNotes: [
        { code: 'FROM categories AS c', note: 'Left table: every category we filter for will appear.' },
        { code: 'LEFT JOIN products AS p', note: 'Products are added when they exist.' },
        { code: 'WHERE c.category_name IN (...)', note: 'A filter on the **left** table is safe; it does not remove the NULL rows.' },
      ],
      whyRows:
        'Office Supplies has 9 products and Gift Cards has none, so the result has 9 + 1 = 10 rows. The Gift Cards row has NULL in product_name and unit_price, which is how a LEFT JOIN says “no match”.',
      expect: { rowCount: 10, firstRow: ['Gift Cards', null, null] },
    },
    {
      id: 'lj-customers-no-orders',
      title: 'Customers who never placed an order',
      problem: 'Marketing wants to send a welcome discount to Canadian customers who signed up but never ordered.',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL
  AND c.country = 'Canada'
ORDER BY c.customer_id;`,
      explanation:
        'After the LEFT JOIN, a customer without orders has one row with `o.order_id` = NULL. `order_id` is the primary key of orders, so it is never NULL in a real match. Keeping only rows where it is NULL leaves exactly the customers with no orders.',
      lineNotes: [
        { code: 'LEFT JOIN orders AS o', note: 'Customers with orders get one row per order; customers without orders get one NULL row.' },
        { code: 'WHERE o.order_id IS NULL', note: 'The anti-join test. Use IS NULL, never `= NULL`.' },
        { code: "AND c.country = 'Canada'", note: 'An ordinary filter on the left table.' },
      ],
      whyRows:
        '40 customers in the whole database have never ordered. Six of them live in Canada: customers 94, 116, 120, 268, 307 and 337.',
      expect: { rowCount: 6, firstRow: [94, 'Nina', 'Jones'] },
    },
    {
      id: 'lj-unpaid-orders',
      title: 'Orders with their payment, paid or not',
      problem: 'At the end of December 2024, finance wants every recent order with its payment status, including orders that have no payment yet.',
      tables: ['orders', 'payments'],
      sql: `SELECT o.order_id,
       o.order_date,
       o.order_status,
       p.payment_id,
       p.payment_status
FROM orders AS o
LEFT JOIN payments AS p
  ON p.order_id = o.order_id
WHERE o.order_date >= '2024-12-28'
ORDER BY o.order_id;`,
      explanation:
        'Every order from 28 December onwards is kept. Orders with a payment show it; orders without one show NULL in `payment_id` and `payment_status`.',
      lineNotes: [
        { code: 'LEFT JOIN payments AS p', note: 'Orders are the left table, so no order is lost.' },
        { code: 'p.payment_id', note: 'NULL here means “no payment row exists for this order”.' },
      ],
      whyRows:
        'There are 7 orders from 28 to 31 December 2024. Orders 896, 897 and 898 are still pending and have no payment, so their payment columns are NULL. An inner join would have returned only 4 rows.',
      expect: { rowCount: 7, firstRow: [894, '2024-12-28', 'processing', 847, 'completed'] },
    },
  ],
  mistakes: [
    {
      title: 'Testing a nullable column in an anti-join',
      explanation:
        '`shipping_city` can be NULL even for real orders (23 orders have no shipping city). Testing it for NULL mixes “no order” with “order without a city”, so customers who **did** order are reported as having no orders.',
      wrongSql: `SELECT COUNT(*) AS customers_without_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.shipping_city IS NULL;`,
      fixedSql: `SELECT COUNT(*) AS customers_without_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;`,
      runnable: true,
    },
    {
      title: 'Using = NULL instead of IS NULL',
      explanation:
        '`o.order_id = NULL` is never true, because any comparison with NULL gives “unknown”. The query runs but returns no rows. Always write `IS NULL` or `IS NOT NULL`.',
      wrongSql: `SELECT c.customer_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id = NULL;`,
      fixedSql: `SELECT c.customer_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;`,
      runnable: true,
    },
    {
      title: 'Putting the tables in the wrong order',
      explanation:
        'A LEFT JOIN keeps the rows of the table written first. `FROM orders LEFT JOIN customers` keeps all orders (every order has a customer anyway) and can never show customers without orders. Put the table whose rows you must keep on the left.',
    },
  ],
  dialect: [
    {
      title: 'Same syntax in SQL Server',
      postgres: `SELECT c.customer_id, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id;`,
      sqlServer: `SELECT c.customer_id, o.order_id
FROM customers c
LEFT OUTER JOIN orders o ON o.customer_id = c.customer_id;`,
      note: 'LEFT JOIN and LEFT OUTER JOIN work the same in both systems. The very old SQL Server `*=` outer-join syntax is no longer supported; do not use it.',
    },
  ],
  recap: {
    concepts: [
      'LEFT JOIN keeps every row of the left table.',
      'Unmatched left rows appear once, with NULL in all right-side columns.',
      'An anti-join (LEFT JOIN + `WHERE right_key IS NULL`) finds rows without a match.',
    ],
    syntax: ['FROM a LEFT JOIN b ON b.fk = a.pk', 'WHERE b.pk IS NULL'],
    takeaways: [
      'Put the table whose rows must all appear on the left.',
      'In an anti-join, test the right table’s primary key for NULL.',
      'Always use IS NULL, never = NULL.',
      'A NULL from a LEFT JOIN means “no match”, not “empty value in the table”.',
    ],
  },
  references: ['pgJoinedTables', 'msFrom', 'pgComparison'],
  related: ['inner-join', 'on-vs-where', 'right-full-joins'],
}
