import type { Lesson } from '../../types'

export const multiTableJoins: Lesson = {
  id: 'multi-table-joins',
  moduleId: 'joins',
  number: '1.7',
  title: 'Joining three or more tables and multiple join conditions',
  summary: 'Chain joins along the foreign keys to reach the data you need, and combine several conditions in one ON clause.',
  topics: ['Joining three or more tables', 'Multiple join conditions'],
  minutes: 20,
  intro: [
    {
      type: 'p',
      text: 'Real questions often need data from tables that are not directly connected. “Which customer returned this product?” starts at `returns`, goes to `order_items` (which product, which order), then to `orders` (which customer) and finally to `customers` (the name). Each step is one more join.',
    },
    {
      type: 'p',
      text: 'A join can also have **more than one condition**. `ON c.customer_id = o.customer_id AND c.country <> o.shipping_country` matches each order with its customer **and** keeps only orders shipped abroad.',
    },
  ],
  concepts: [
    {
      id: 'join-path',
      title: 'Plan the join path first',
      blocks: [
        {
          type: 'p',
          text: 'Before writing SQL, trace a path through the foreign keys from the table you start with to every table that holds a column you need. Open the ER diagram in the Database Explorer and follow the lines.',
        },
        {
          type: 'code',
          caption: 'Path from a return to the customer and product',
          sql: `returns.order_item_id      → order_items.order_item_id
order_items.product_id     → products.product_id
order_items.order_id       → orders.order_id
orders.customer_id         → customers.customer_id`,
        },
        {
          type: 'p',
          text: 'Each new join must connect to a table that is **already** in the query. The order of inner joins does not change the result, but writing them along the path makes the query easy to follow.',
        },
      ],
    },
    {
      id: 'multiple-conditions',
      title: 'Several conditions in one ON clause',
      blocks: [
        {
          type: 'p',
          text: 'You can combine conditions with AND (and, less often, OR). For an **inner** join, a condition in ON and the same condition in WHERE give the same result. For an **outer** join they do not, which is the topic of the next lesson.',
        },
        {
          type: 'list',
          items: [
            '**Composite keys:** some tables are linked by two columns, e.g. `ON a.order_id = b.order_id AND a.product_id = b.product_id`.',
            '**Range joins:** match a row when a value falls inside a range, e.g. a date between a start and an end date.',
            '**Extra filters on the joined table:** `AND d.department_name = \'Sales\'`.',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT ...
FROM table_a AS a
JOIN table_b AS b ON b.a_id = a.id
JOIN table_c AS c ON c.id = b.c_id
                 AND c.status = 'active'
LEFT JOIN table_d AS d ON d.c_id = c.id;`,
    parts: [
      { part: 'JOIN table_b ... JOIN table_c', meaning: 'Joins are applied one after another; each can use any table already joined.' },
      { part: "AND c.status = 'active'", meaning: 'A second condition in the same ON clause.' },
      { part: 'LEFT JOIN table_d', meaning: 'You can mix join types; each join decides what happens to unmatched rows at that step.' },
    ],
  },
  examples: [
    {
      id: 'mt-order-categories',
      title: 'Order lines with product and category names',
      problem: 'Show the lines of order 4 with the product name and its category name.',
      tables: ['order_items', 'products', 'categories'],
      sql: `SELECT oi.order_id,
       p.product_name,
       c.category_name,
       oi.quantity,
       oi.unit_price
FROM order_items AS oi
JOIN products AS p   ON p.product_id = oi.product_id
JOIN categories AS c ON c.category_id = p.category_id
WHERE oi.order_id = 4
ORDER BY oi.order_item_id;`,
      explanation:
        'The order line knows its product, and the product knows its category. So we join order_items → products → categories. The category join uses `p.category_id`, a column of the table joined just before it.',
      lineNotes: [
        { code: 'JOIN products AS p ON p.product_id = oi.product_id', note: 'Step 1: line → product.' },
        { code: 'JOIN categories AS c ON c.category_id = p.category_id', note: 'Step 2: product → category.' },
        { code: 'oi.unit_price', note: 'The price paid on this order (it can differ from today’s `p.unit_price`).' },
      ],
      whyRows:
        'Order 4 has three lines: a Lumen X1 Pro phone, an Orbit Mesh System and 10 Quill Paper Shredders, so there are 3 rows. Each line has exactly one product and each of these products has one category.',
      expect: { rowCount: 3 },
    },
    {
      id: 'mt-returns-customers',
      title: 'Who returned what, and why',
      problem: 'Customer service wants a list of returns received in January 2024 with the product, the customer and the reason.',
      tables: ['returns', 'order_items', 'products', 'orders', 'customers'],
      sql: `SELECT r.return_id,
       r.return_date,
       p.product_name,
       c.first_name || ' ' || c.last_name AS customer_name,
       r.return_reason
FROM returns AS r
JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
JOIN products AS p     ON p.product_id = oi.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
JOIN customers AS c    ON c.customer_id = o.customer_id
WHERE r.return_date BETWEEN '2024-01-01' AND '2024-01-31'
ORDER BY r.return_id;`,
      explanation:
        'Five tables are joined along the path returns → order_items → products and order_items → orders → customers. Every row of the result is one return with information collected from four other tables.',
      lineNotes: [
        { code: 'JOIN order_items AS oi', note: 'The return points to the order line.' },
        { code: 'JOIN products AS p', note: 'From the line to the product.' },
        { code: 'JOIN orders AS o', note: 'From the line to the order …' },
        { code: 'JOIN customers AS c', note: '… and from the order to the customer.' },
      ],
      whyRows:
        'Five returns were received in January 2024 (return ids 32 to 36). Each return belongs to exactly one order line, so the chain of many-to-one joins never multiplies rows: 5 returns give 5 rows.',
      expect: { rowCount: 5, firstRow: [32, '2024-01-07', 'Lumen A5', 'Brian Carter', 'Better price elsewhere'] },
    },
    {
      id: 'mt-abroad',
      title: 'Two conditions in one join: orders shipped abroad',
      problem: 'Logistics wants the 2024 orders that were shipped to a different country than the customer’s home country.',
      tables: ['orders', 'customers'],
      sql: `SELECT o.order_id,
       o.order_date,
       c.first_name || ' ' || c.last_name AS customer_name,
       c.country AS home_country,
       o.shipping_country
FROM orders AS o
JOIN customers AS c
  ON c.customer_id = o.customer_id
 AND c.country <> o.shipping_country
WHERE o.order_date >= '2024-01-01'
ORDER BY o.order_id;`,
      explanation:
        'The first condition matches each order with its customer. The second condition keeps the pair only when the two countries differ. Because this is an inner join, the second condition could also be written in WHERE with the same result.',
      lineNotes: [
        { code: 'ON c.customer_id = o.customer_id', note: 'The normal key condition.' },
        { code: 'AND c.country <> o.shipping_country', note: 'An extra condition comparing columns from both tables.' },
      ],
      whyRows: '18 orders placed in 2024 went to another country, for example order 261 from a United States customer that was shipped to France.',
      expect: { rowCount: 18, firstRow: [261, '2024-01-28', 'Linda Sharma', 'United States', 'France'] },
    },
  ],
  mistakes: [
    {
      title: 'Joining a table that is not connected yet',
      explanation:
        'Each ON clause can only use tables that appear earlier in FROM. Joining `customers` on `o.customer_id` before `orders` has been joined fails with “missing FROM-clause entry for table o”.',
      wrongSql: `SELECT r.return_id, c.last_name
FROM returns r
JOIN customers c ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_item_id = r.order_item_id
JOIN orders o ON o.order_id = oi.order_id;`,
      fixedSql: `SELECT r.return_id, c.last_name
FROM returns r
JOIN order_items oi ON oi.order_item_id = r.order_item_id
JOIN orders o ON o.order_id = oi.order_id
JOIN customers c ON c.customer_id = o.customer_id;`,
      runnable: true,
    },
    {
      title: 'Taking a shortcut that does not exist',
      explanation:
        'There is no direct link between `returns` and `products`. Writing `ON p.product_id = r.order_item_id` compares unrelated numbers and returns wrong products. Always follow real foreign keys.',
    },
    {
      title: 'An inner join in the middle of the chain drops rows',
      explanation:
        'If one join in the chain is an inner join to an optional relationship (for example products → categories, where two products have no category), rows disappear even if all the other joins are LEFT JOINs. Use LEFT JOIN for every optional step.',
    },
  ],
  recap: {
    concepts: [
      'Multi-table joins follow a path of foreign keys.',
      'Each join can use any table that is already in the query.',
      'ON can contain several conditions joined with AND.',
    ],
    syntax: ['JOIN b ON b.a_id = a.id JOIN c ON c.id = b.c_id', 'ON c.customer_id = o.customer_id AND c.country <> o.shipping_country'],
    takeaways: [
      'Trace the join path on the ER diagram before you write SQL.',
      'A chain of many-to-one joins never multiplies rows.',
      'Every optional link in the chain needs a LEFT JOIN, or rows disappear.',
    ],
  },
  references: ['pgJoinedTables', 'msFrom'],
  related: ['on-vs-where', 'joins-aggregation'],
}
