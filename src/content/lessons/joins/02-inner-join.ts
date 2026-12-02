import type { Lesson } from '../../types'

export const innerJoin: Lesson = {
  id: 'inner-join',
  moduleId: 'joins',
  number: '1.2',
  title: 'INNER JOIN',
  summary: 'Return only the rows that have a match in both tables, and understand which rows silently disappear.',
  topics: ['INNER JOIN'],
  minutes: 15,
  intro: [
    {
      type: 'p',
      text: '`INNER JOIN` returns a row only when the join condition finds a match on **both** sides. Rows of either table without a partner are dropped. It is the most common join and the default: writing just `JOIN` means `INNER JOIN`.',
    },
    {
      type: 'p',
      text: 'Use it when a result row only makes sense if both parts exist: an order line together with its product, a return together with the item that was returned, an order together with the sales rep who handled it.',
    },
    {
      type: 'callout',
      tone: 'warning',
      title: 'The silent filter',
      text: 'An inner join removes unmatched rows **without any warning**. In querylab_db, 367 orders have no sales rep (`sales_rep_id` is NULL). If you inner join orders to employees, those orders vanish from your report. Always ask: “Is it OK to lose rows that have no match?”',
    },
  ],
  concepts: [
    {
      id: 'inner-join-matching',
      title: 'What “matching on both sides” means',
      blocks: [
        {
          type: 'p',
          text: 'For each pair of rows, PostgreSQL evaluates the ON condition. The pair is kept only if the result is **true**. A comparison with NULL is never true (it is “unknown”), so a row whose foreign key is NULL can never match anything in an inner join.',
        },
        {
          type: 'table',
          headers: ['Situation', 'Inner join result'],
          rows: [
            ['Order with a sales rep', 'Kept, once'],
            ['Order with `sales_rep_id` = NULL (web order)', 'Dropped'],
            ['Sales rep with no orders (Hannah Weiss)', 'Dropped'],
            ['Customer with 10 orders', 'Appears 10 times, once per order'],
          ],
        },
      ],
    },
    {
      id: 'join-vs-comma',
      title: 'JOIN ... ON versus the old comma style',
      blocks: [
        {
          type: 'p',
          text: 'Older SQL lists tables with commas and puts the join condition in WHERE: `FROM orders o, customers c WHERE c.customer_id = o.customer_id`. For inner joins the result is the same, but the explicit `JOIN ... ON` form keeps the join logic next to the table it belongs to and makes a forgotten condition easy to see. Use `JOIN ... ON`.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT a.col, b.col
FROM table_a AS a
INNER JOIN table_b AS b
  ON b.foreign_key = a.primary_key;`,
    parts: [
      { part: 'INNER JOIN', meaning: 'Keep only pairs where the condition is true. `JOIN` alone means the same.' },
      { part: 'ON ...', meaning: 'The match rule. It can use `=`, other comparisons and AND/OR.' },
      { part: 'USING (col)', meaning: 'Short form when both tables use the same column name: `JOIN customers USING (customer_id)`. The shared column then appears only once.' },
    ],
  },
  examples: [
    {
      id: 'ij-order-lines',
      title: 'Order lines with product names',
      problem: 'A customer calls about order 12. Show the products in that order and how many units of each were bought.',
      tables: ['order_items', 'products'],
      sql: `SELECT oi.order_id,
       p.product_name,
       oi.quantity
FROM order_items AS oi
INNER JOIN products AS p
  ON p.product_id = oi.product_id
WHERE oi.order_id = 12;`,
      explanation:
        'Every order line stores a `product_id`. The inner join looks up the product row with that id and adds its name. Because every order line has an existing product (a NOT NULL foreign key), no line is lost here.',
      lineNotes: [
        { code: 'FROM order_items AS oi', note: 'Start from the order lines: one row per product in an order.' },
        { code: 'ON p.product_id = oi.product_id', note: 'Each line matches exactly one product.' },
        { code: 'WHERE oi.order_id = 12', note: 'Only the lines of order 12.' },
      ],
      whyRows: 'Order 12 has two lines: one Vertex Workbook 14 laptop and one Orbit 64GB USB Drive. So the result has 2 rows.',
      expect: { rowCount: 2 },
    },
    {
      id: 'ij-lost-rows',
      title: 'Seeing the rows an inner join removes',
      problem: 'How many orders are left if we inner join `orders` to the sales rep who handled them?',
      tables: ['orders', 'employees'],
      sql: `SELECT COUNT(*) AS orders_with_a_rep
FROM orders AS o
INNER JOIN employees AS e
  ON e.employee_id = o.sales_rep_id;`,
      explanation:
        'There are 900 orders, but the count after the join is lower. Orders with `sales_rep_id` = NULL cannot satisfy `e.employee_id = o.sales_rep_id`, because comparing anything with NULL is not true.',
      lineNotes: [
        { code: 'COUNT(*)', note: 'Counts the rows that survived the join.' },
        { code: 'ON e.employee_id = o.sales_rep_id', note: 'NULL = 8 is unknown, not true, so web orders have no partner.' },
      ],
      whyRows:
        'Only 533 of the 900 orders were handled by a sales rep. The other 367 are self-service web orders, and the inner join silently drops them. If a report must include every order, you need a LEFT JOIN (lesson 1.3).',
      expect: { rowCount: 1, firstRow: [533] },
    },
    {
      id: 'ij-recent-rep-orders',
      title: 'Recent orders with the sales rep’s name',
      problem: 'The sales manager wants the orders from the last days of 2024 that a sales rep handled, with the rep’s full name.',
      tables: ['orders', 'employees'],
      sql: `SELECT o.order_id,
       o.order_date,
       e.first_name || ' ' || e.last_name AS sales_rep
FROM orders AS o
JOIN employees AS e
  ON e.employee_id = o.sales_rep_id
WHERE o.order_date >= '2024-12-27'
ORDER BY o.order_id;`,
      explanation:
        'The join adds the employee row of the rep; `||` joins first and last name into one text value. Orders from these days without a rep (web orders) are not in the result, which is exactly what the manager asked for: orders that a rep handled.',
      lineNotes: [
        { code: "e.first_name || ' ' || e.last_name", note: '`||` concatenates text. The result column gets the alias `sales_rep`.' },
        { code: "WHERE o.order_date >= '2024-12-27'", note: 'The date literal is compared with a DATE column.' },
      ],
      whyRows:
        '11 orders from 27 to 31 December 2024 have a sales rep. Orders 891 and 894 fall in the same date range but are missing: they were web orders with no rep, so the inner join removed them.',
      expect: { rowCount: 11, firstRow: [888, '2024-12-27', 'Kenji Mori'] },
    },
  ],
  mistakes: [
    {
      title: 'Forgetting the join condition',
      explanation:
        'With the old comma style, forgetting the WHERE condition pairs **every** order with **every** customer: 900 × 350 = 315,000 rows. With `JOIN`, PostgreSQL requires ON, which protects you from this mistake.',
      wrongSql: `SELECT COUNT(*) AS row_count
FROM orders o, customers c;`,
      fixedSql: `SELECT COUNT(*) AS row_count
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id;`,
      runnable: true,
    },
    {
      title: 'Expecting unmatched rows to appear',
      explanation:
        'A report of “all orders with the rep name” built with an inner join quietly loses the 367 web orders. If you need every order, use LEFT JOIN and show NULL (or a label) for the missing rep.',
      wrongSql: `SELECT COUNT(*) AS orders_in_report
FROM orders o
JOIN employees e ON e.employee_id = o.sales_rep_id;`,
      fixedSql: `SELECT COUNT(*) AS orders_in_report
FROM orders o
LEFT JOIN employees e ON e.employee_id = o.sales_rep_id;`,
      runnable: true,
    },
  ],
  dialect: [
    {
      title: 'String concatenation',
      postgres: `SELECT e.first_name || ' ' || e.last_name AS full_name
FROM employees e;`,
      sqlServer: `SELECT e.first_name + ' ' + e.last_name AS full_name
FROM employees e;
-- or CONCAT(e.first_name, ' ', e.last_name)`,
      note: 'PostgreSQL uses the standard `||` operator. SQL Server uses `+` for strings. `CONCAT()` works in both and treats NULL as an empty string.',
    },
  ],
  recap: {
    concepts: [
      'INNER JOIN keeps only pairs where the ON condition is true.',
      'Rows with a NULL foreign key can never match.',
      'A row on the “one” side is repeated for every matching row on the “many” side.',
    ],
    syntax: ['FROM a INNER JOIN b ON b.fk = a.pk', 'FROM a JOIN b USING (shared_column)'],
    takeaways: [
      '`JOIN` and `INNER JOIN` are the same thing.',
      'An inner join silently drops unmatched rows. Decide whether that is acceptable.',
      'Use `JOIN ... ON` instead of commas in FROM so a missing condition is obvious.',
    ],
  },
  references: ['pgJoinedTables', 'msFrom', 'msJoins'],
  related: ['join-fundamentals', 'left-join'],
}
