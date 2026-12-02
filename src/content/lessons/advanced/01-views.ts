import type { Lesson } from '../../types'

export const viewsLesson: Lesson = {
  id: 'views',
  moduleId: 'advanced',
  number: '6.1',
  title: 'Creating and using views',
  summary: 'Save a query under a name, query it like a table, and replace or drop it when it changes.',
  topics: ['Creating and using Views'],
  minutes: 15,
  intro: [
    {
      type: 'p',
      text: 'A **view** is a stored SELECT statement with a name. After `CREATE VIEW customer_order_summary AS SELECT ...`, you can write `SELECT * FROM customer_order_summary` as if it were a table. The view does not store data (unless it is a materialized view); PostgreSQL runs the underlying query every time you use it, so the results are always current.',
    },
    {
      type: 'p',
      text: 'Views hide complex joins and calculations behind a simple name, give every report the same definition of a business concept (“paid order”, “active product”), and can expose only some columns of a table to some users.',
    },
    {
      type: 'callout',
      tone: 'info',
      title: 'Scope',
      text: 'Views are listed in HackerRank’s Intermediate Skills Directory but are not among the three topics stated for the certification test. Treat this module as extra knowledge.',
    },
  ],
  concepts: [
    {
      id: 'view-commands',
      title: 'The commands',
      blocks: [
        {
          type: 'table',
          headers: ['Command', 'What it does'],
          rows: [
            ['`CREATE VIEW name AS SELECT ...`', 'Creates the view. Fails if the name already exists.'],
            ['`CREATE OR REPLACE VIEW name AS ...`', 'Creates or replaces it. The new query must keep the existing columns (same names and types, in the same order); new columns may only be added at the end.'],
            ['`DROP VIEW name`', 'Removes the view (not the data in the tables).'],
            ['`CREATE MATERIALIZED VIEW ...`', 'Stores the result; refresh it with `REFRESH MATERIALIZED VIEW`.'],
          ],
        },
      ],
    },
    {
      id: 'in-querylab',
      title: 'Views in QueryLab',
      blocks: [
        {
          type: 'p',
          text: 'The examples below create a view and query it in the same run. Lessons and exercises run on a clean copy and discard everything afterwards, so you can run them repeatedly. In the **Playground**, views you create are saved in your practice database and appear in the Database Explorer until you restore the original data.',
        },
      ],
    },
  ],
  syntax: {
    sql: `CREATE [OR REPLACE] VIEW view_name AS
SELECT ...
FROM ...
WHERE ...;

SELECT * FROM view_name WHERE ...;

DROP VIEW [IF EXISTS] view_name;`,
    parts: [
      { part: 'CREATE VIEW view_name AS', meaning: 'Names a SELECT statement.' },
      { part: 'OR REPLACE', meaning: 'Overwrite an existing view with a compatible definition.' },
      { part: 'SELECT * FROM view_name', meaning: 'Use it like a table: filter, join, group.' },
      { part: 'DROP VIEW', meaning: 'Delete the view definition.' },
    ],
  },
  examples: [
    {
      id: 'vw-customer-summary',
      title: 'A customer summary view',
      problem: 'Many reports need “orders per customer and last order date”. Define it once as a view and use it for Brazil.',
      tables: ['customers', 'orders'],
      sql: `CREATE VIEW customer_order_summary AS
SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       c.country,
       COUNT(o.order_id) AS orders,
       MAX(o.order_date) AS last_order_date
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.first_name, c.last_name, c.country;

SELECT *
FROM customer_order_summary
WHERE country = 'Brazil'
ORDER BY customer_id;`,
      explanation: 'The first statement stores the query as a view; the second queries it with an ordinary WHERE. Anyone can now reuse the summary without rewriting the LEFT JOIN and GROUP BY.',
      lineNotes: [
        { code: 'CREATE VIEW customer_order_summary AS', note: 'Gives the SELECT a name.' },
        { code: "WHERE country = 'Brazil'", note: 'Filters the view’s rows like a table.' },
      ],
      whyRows: 'Six Brazilian customers, each summarised in one row of the view. Lucas Wilson has 0 orders and no last order date.',
      expect: { rowCount: 6, firstRow: [119, 'Lucas Wilson', 'Brazil', 0, null] },
    },
    {
      id: 'vw-paid-orders',
      title: 'One definition of “paid order”',
      problem: 'Finance defines a paid order as an order with a completed payment. Build that view and report 2024 revenue per quarter from it.',
      tables: ['orders', 'payments'],
      sql: `CREATE VIEW paid_orders AS
SELECT o.order_id,
       o.customer_id,
       o.order_date,
       p.amount
FROM orders AS o
JOIN payments AS p ON p.order_id = o.order_id
WHERE p.payment_status = 'completed';

SELECT DATE_TRUNC('quarter', order_date)::date AS quarter,
       COUNT(*)    AS orders,
       SUM(amount) AS revenue
FROM paid_orders
WHERE order_date >= '2024-01-01'
GROUP BY 1
ORDER BY 1;`,
      explanation: 'The business rule (“completed payment”) lives inside the view, so every report that uses the view applies it the same way.',
      lineNotes: [{ code: "WHERE p.payment_status = 'completed'", note: 'The definition of “paid”, stored once.' }],
      whyRows: 'Four quarters of 2024 → 4 rows. Revenue grew each quarter, reaching 158,642.53 in Q4.',
      expect: { rowCount: 4, firstRow: ['2024-01-01', 95, '85298.18'] },
    },
    {
      id: 'vw-replace',
      title: 'Replacing a view and joining it',
      problem: 'An “active products” view needs an extra column. Replace it, then count active products and stock per category.',
      tables: ['products', 'categories'],
      sql: `CREATE VIEW v_active_products AS
SELECT product_id, product_name, category_id, unit_price
FROM products
WHERE NOT discontinued;

CREATE OR REPLACE VIEW v_active_products AS
SELECT product_id, product_name, category_id, unit_price, stock_quantity
FROM products
WHERE NOT discontinued;

SELECT c.category_name,
       COUNT(*) AS active_products,
       SUM(v.stock_quantity) AS units_in_stock
FROM v_active_products AS v
JOIN categories AS c ON c.category_id = v.category_id
GROUP BY c.category_name
ORDER BY c.category_name;`,
      explanation: 'CREATE OR REPLACE may add new columns at the end. The view can then be joined to other tables like any table.',
      lineNotes: [
        { code: 'CREATE OR REPLACE VIEW', note: 'Adds stock_quantity as a new last column.' },
        { code: 'JOIN categories AS c', note: 'Views and tables can be joined freely.' },
      ],
      whyRows: '11 categories have active products (the uncategorised active product is removed by the inner join).',
      expect: { rowCount: 11, firstRow: ['Accessories', 10, 2369] },
    },
  ],
  mistakes: [
    {
      title: 'Changing existing columns with OR REPLACE',
      explanation: 'CREATE OR REPLACE VIEW cannot remove, rename or reorder existing columns. Drop the view and create it again instead.',
      wrongSql: `CREATE VIEW v_prices AS SELECT product_id, unit_price FROM products;
CREATE OR REPLACE VIEW v_prices AS SELECT unit_price, product_id FROM products;`,
      fixedSql: `CREATE VIEW v_prices AS SELECT product_id, unit_price FROM products;
DROP VIEW v_prices;
CREATE VIEW v_prices AS SELECT unit_price, product_id FROM products;
SELECT * FROM v_prices LIMIT 3;`,
      runnable: true,
    },
    {
      title: 'Expecting a view to store a snapshot',
      explanation: 'A normal view re-runs its query each time. If the underlying data changes, the view’s result changes too. Use a materialized view (or a table) for a snapshot.',
    },
    {
      title: 'Hiding expensive logic',
      explanation: 'A simple-looking `SELECT * FROM big_view` can run a very expensive query. Check what a view does before using it inside other heavy queries.',
    },
  ],
  dialect: [
    {
      title: 'CREATE OR ALTER in SQL Server',
      postgres: `CREATE OR REPLACE VIEW v AS SELECT ...;`,
      sqlServer: `CREATE OR ALTER VIEW v AS SELECT ...;
-- a view definition cannot contain ORDER BY unless TOP is used`,
      note: 'SQL Server uses `CREATE OR ALTER VIEW` (or `ALTER VIEW`). It also rejects ORDER BY inside a view definition unless TOP/OFFSET is present; sort when you query the view instead.',
    },
  ],
  recap: {
    concepts: ['A view is a named, stored SELECT.', 'It is re-executed every time it is queried.', 'Views centralise business definitions and simplify queries.'],
    syntax: ['CREATE VIEW v AS SELECT ...', 'CREATE OR REPLACE VIEW v AS ...', 'DROP VIEW v'],
    takeaways: ['Use views for logic many queries repeat.', 'OR REPLACE may only add columns at the end.', 'A view does not copy data.'],
  },
  references: ['pgCreateView', 'pgViewsTutorial', 'msCreateView', 'hrSkillsDirectory'],
  related: ['indexes', 'subqueries-select-from'],
}
