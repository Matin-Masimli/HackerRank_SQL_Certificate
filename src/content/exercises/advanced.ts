import type { Exercise } from '../types'

export const advancedExercises: Exercise[] = [
  // ---------------------------------------------------------------- 6.1
  {
    id: 'vw-ex-catalogue-view',
    lessonId: 'views',
    title: 'A catalogue view',
    difficulty: 'easy',
    topic: 'CREATE VIEW and query it',
    context: 'The web team wants a simple object to read products together with their category names.',
    statement:
      "Create a view named `category_catalogue` with the columns `category_name`, `product_name` and `unit_price` (products joined to categories). Then query the view for the **Storage** category. Your final statement must return `category_name`, `product_name`, `unit_price`.",
    tables: ['products', 'categories'],
    expectedColumns: ['category_name', 'product_name', 'unit_price'],
    orderMatters: false,
    hints: ['Write `CREATE VIEW category_catalogue AS SELECT ...` with a join.', 'End the statement with `;` and write a second statement.', "`SELECT * FROM category_catalogue WHERE category_name = 'Storage';`"],
    solution: `CREATE VIEW category_catalogue AS
SELECT c.category_name,
       p.product_name,
       p.unit_price
FROM products AS p
JOIN categories AS c ON c.category_id = p.category_id;

SELECT *
FROM category_catalogue
WHERE category_name = 'Storage';`,
    explanation: 'The view hides the join; the final SELECT filters it like a table. Storage has 9 products. (Exercises run on a temporary copy, so the view disappears afterwards.)',
    pitfalls: ['Selecting from the view before creating it fails with “relation does not exist”.'],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `CREATE VIEW category_catalogue AS SELECT c.category_name, p.product_name, p.unit_price FROM products p JOIN categories c ON c.category_id = p.category_id; SELECT * FROM category_catalogue WHERE category_name = 'Storage' AND unit_price < 100;`, why: 'extra filter' },
    ],
  },
  {
    id: 'vw-ex-rep-sales',
    lessonId: 'views',
    title: 'Sales rep performance view',
    difficulty: 'medium',
    topic: 'View with aggregation',
    context: 'Several dashboards need the same rep performance figures. Define them once.',
    statement:
      "Create a view `rep_sales` with `sales_rep` (first and last name), `orders` (orders handled) and `total_paid` (sum of **completed** payments of those orders). Then return all columns of the view for reps with **at least 85** orders.",
    tables: ['employees', 'orders', 'payments'],
    expectedColumns: ['sales_rep', 'orders', 'total_paid'],
    orderMatters: false,
    hints: [
      'Orders must be counted even when they have no completed payment: LEFT JOIN payments with the status in ON.',
      'Group by the employee inside the view.',
      'Filter the view with `WHERE orders >= 85`.',
    ],
    solution: `CREATE VIEW rep_sales AS
SELECT e.first_name || ' ' || e.last_name AS sales_rep,
       COUNT(o.order_id) AS orders,
       SUM(p.amount) AS total_paid
FROM employees AS e
JOIN orders AS o ON o.sales_rep_id = e.employee_id
LEFT JOIN payments AS p
  ON p.order_id = o.order_id
 AND p.payment_status = 'completed'
GROUP BY e.employee_id, e.first_name, e.last_name;

SELECT *
FROM rep_sales
WHERE orders >= 85;`,
    explanation: 'The view counts all orders and sums only completed payments. Two reps handled at least 85 orders.',
    pitfalls: ['An inner join to payments with the status in WHERE also removes orders without a completed payment, lowering the order counts.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `CREATE VIEW rep_sales AS SELECT e.first_name || ' ' || e.last_name AS sales_rep, COUNT(o.order_id) AS orders, SUM(p.amount) AS total_paid FROM employees e JOIN orders o ON o.sales_rep_id = e.employee_id JOIN payments p ON p.order_id = o.order_id WHERE p.payment_status = 'completed' GROUP BY e.employee_id, e.first_name, e.last_name; SELECT * FROM rep_sales WHERE orders >= 85;`, why: 'orders without a completed payment are not counted' },
    ],
  },
  {
    id: 'vw-ex-layered',
    lessonId: 'views',
    title: 'A view built on a view',
    difficulty: 'hard',
    topic: 'Layered views',
    context: 'Analysts want reusable building blocks: order totals first, then yearly totals per customer.',
    statement:
      'Create a view `order_totals` (order_id, customer_id, order_date, order_total = sum of quantity × unit_price × (1 − discount/100) of its lines). Create a second view `customer_year_totals` (customer_id, order_year, yearly_total) on top of it. Finally return `customer_id` and `yearly_total` (rounded to 2 decimals) for customers whose **2024** total is **above 10000**.',
    tables: ['orders', 'order_items'],
    expectedColumns: ['customer_id', 'yearly_total'],
    orderMatters: false,
    hints: [
      'View 1 groups order_items by order and joins orders for customer and date.',
      "View 2: `SELECT customer_id, EXTRACT(YEAR FROM order_date)::int AS order_year, SUM(order_total) AS yearly_total FROM order_totals GROUP BY 1, 2`.",
      'Filter the second view on `order_year = 2024 AND yearly_total > 10000`.',
    ],
    solution: `CREATE VIEW order_totals AS
SELECT o.order_id,
       o.customer_id,
       o.order_date,
       SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage / 100)) AS order_total
FROM orders AS o
JOIN order_items AS oi ON oi.order_id = o.order_id
GROUP BY o.order_id, o.customer_id, o.order_date;

CREATE VIEW customer_year_totals AS
SELECT customer_id,
       EXTRACT(YEAR FROM order_date)::int AS order_year,
       SUM(order_total) AS yearly_total
FROM order_totals
GROUP BY customer_id, EXTRACT(YEAR FROM order_date);

SELECT customer_id,
       ROUND(yearly_total, 2) AS yearly_total
FROM customer_year_totals
WHERE order_year = 2024
  AND yearly_total > 10000;`,
    explanation: 'Each view adds one level of aggregation, so each step stays simple and testable. The totals include every order status, as the task defines them by order lines.',
    pitfalls: ['Joining payments instead of order_items gives paid amounts, a different measure.', 'Filtering on the rounded value can include customers just below 10,000.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `CREATE VIEW order_totals AS SELECT o.order_id, o.customer_id, o.order_date, SUM(oi.quantity * oi.unit_price) AS order_total FROM orders o JOIN order_items oi ON oi.order_id = o.order_id GROUP BY o.order_id, o.customer_id, o.order_date; CREATE VIEW customer_year_totals AS SELECT customer_id, EXTRACT(YEAR FROM order_date)::int AS order_year, SUM(order_total) AS yearly_total FROM order_totals GROUP BY 1, 2; SELECT customer_id, ROUND(yearly_total, 2) AS yearly_total FROM customer_year_totals WHERE order_year = 2024 AND yearly_total > 10000;`, why: 'ignores discounts' },
    ],
  },
  // ---------------------------------------------------------------- 6.2
  {
    id: 'ix-ex-product-index',
    lessonId: 'indexes',
    title: 'Index a foreign key',
    difficulty: 'easy',
    topic: 'CREATE INDEX',
    context: 'Product reports join order_items on product_id all the time, but that column has no index.',
    statement: 'Create an index named `idx_order_items_product_id` on `order_items (product_id)`. Then return `indexname` of every index on `order_items`.',
    tables: ['order_items'],
    expectedColumns: ['indexname'],
    orderMatters: false,
    hints: ['`CREATE INDEX idx_order_items_product_id ON order_items (product_id);`', "`SELECT indexname FROM pg_indexes WHERE tablename = 'order_items';`"],
    solution: `CREATE INDEX idx_order_items_product_id ON order_items (product_id);

SELECT indexname
FROM pg_indexes
WHERE tablename = 'order_items';`,
    explanation: 'order_items already had two indexes (primary key and the UNIQUE (order_id, product_id) constraint); now there are three.',
    pitfalls: ['A different index name produces a different row, so the checker rejects it.'],
    expectedRowCount: 3,
    wrongAnswers: [
      { sql: `SELECT indexname FROM pg_indexes WHERE tablename = 'order_items';`, why: 'index not created' },
      { sql: `CREATE INDEX idx_product ON order_items (product_id); SELECT indexname FROM pg_indexes WHERE tablename = 'order_items';`, why: 'wrong index name' },
    ],
  },
  {
    id: 'ix-ex-composite',
    lessonId: 'indexes',
    title: 'A composite index for customer history',
    difficulty: 'medium',
    topic: 'Composite index',
    context: 'The customer page shows a customer’s orders sorted by date. One index can serve both the filter and the sort.',
    statement: 'Create an index named `idx_orders_customer_date` on `orders (customer_id, order_date)`. Then return `indexname` and `indexdef` of every index on `orders`.',
    tables: ['orders'],
    expectedColumns: ['indexname', 'indexdef'],
    orderMatters: false,
    hints: ['Column order matters: customer_id first, then order_date.', '`pg_indexes` has both indexname and indexdef.'],
    solution: `CREATE INDEX idx_orders_customer_date ON orders (customer_id, order_date);

SELECT indexname,
       indexdef
FROM pg_indexes
WHERE tablename = 'orders';`,
    explanation: 'The index definition shows both columns in order. With customer_id first, “orders of customer X by date” can use it.',
    pitfalls: ['(order_date, customer_id) is a different index and a different indexdef.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `CREATE INDEX idx_orders_customer_date ON orders (order_date, customer_id); SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'orders';`, why: 'columns in the wrong order' },
    ],
  },
  {
    id: 'ix-ex-partial',
    lessonId: 'indexes',
    title: 'A partial index for open payments',
    difficulty: 'hard',
    topic: 'Partial index and EXPLAIN',
    context: 'Collections only ever searches payments that are not completed. A small partial index is enough.',
    statement:
      "Create an index named `idx_payments_open` on `payments (order_id)` that only covers payments whose `payment_status <> 'completed'`. Then return `indexname` and `indexdef` of every index on `payments`.",
    tables: ['payments'],
    expectedColumns: ['indexname', 'indexdef'],
    orderMatters: false,
    hints: ['A partial index ends with a WHERE clause.', "`CREATE INDEX idx_payments_open ON payments (order_id) WHERE payment_status <> 'completed';`", 'List the indexes from pg_indexes.'],
    solution: `CREATE INDEX idx_payments_open
ON payments (order_id)
WHERE payment_status <> 'completed';

SELECT indexname,
       indexdef
FROM pg_indexes
WHERE tablename = 'payments';`,
    explanation: 'The indexdef of the new index includes the WHERE condition. It indexes only the 68 non-completed payments, so it is much smaller than a full index.',
    pitfalls: ['Without the WHERE clause the index covers all 850 payments, and its definition differs.'],
    expectedRowCount: 3,
    wrongAnswers: [
      { sql: `CREATE INDEX idx_payments_open ON payments (order_id); SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'payments';`, why: 'not a partial index' },
    ],
  },
  // ---------------------------------------------------------------- 6.3
  {
    id: 'tx-ex-rollback',
    lessonId: 'transactions',
    title: 'Undo an accidental delete',
    difficulty: 'easy',
    topic: 'BEGIN and ROLLBACK',
    context: 'A colleague is about to clean up the returns table. Show them how to test it safely first.',
    statement:
      'Start a transaction, delete **all** rows from `returns`, run `SELECT COUNT(*) AS returns FROM returns` (it shows 0), then ROLLBACK. Finish with `SELECT COUNT(*) AS returns FROM returns`, which must show the restored count.',
    tables: ['returns'],
    expectedColumns: ['returns'],
    orderMatters: false,
    hints: ['BEGIN; DELETE FROM returns; SELECT ...; ROLLBACK;', 'The checker looks at the result of your **last** statement.'],
    solution: `BEGIN;
DELETE FROM returns;
SELECT COUNT(*) AS returns FROM returns;
ROLLBACK;

SELECT COUNT(*) AS returns FROM returns;`,
    explanation: 'ROLLBACK cancels the delete, so the final count is the original 120.',
    pitfalls: ['COMMIT instead of ROLLBACK would make the delete permanent (the final count would be 0).'],
    expectedRowCount: 1,
    wrongAnswers: [
      { sql: `BEGIN; DELETE FROM returns; COMMIT; SELECT COUNT(*) AS returns FROM returns;`, why: 'COMMIT makes the delete permanent' },
    ],
  },
  {
    id: 'tx-ex-transfer',
    lessonId: 'transactions',
    title: 'Stock transfer between two products',
    difficulty: 'medium',
    topic: 'BEGIN and COMMIT',
    context: 'The warehouse re-labels 10 USB-C chargers (product 45) as power bank bundle stock (product 54). Both changes must happen together.',
    statement:
      'In one transaction, subtract **10** from the stock of product **45** and add **10** to the stock of product **54**, then COMMIT. Finally return `product_id` and `stock_quantity` for products 45 and 54.',
    tables: ['products'],
    expectedColumns: ['product_id', 'stock_quantity'],
    orderMatters: true,
    orderNote: 'by `product_id`.',
    hints: ['Two UPDATE statements between BEGIN and COMMIT.', '`SET stock_quantity = stock_quantity - 10`', 'End with a SELECT ordered by product_id.'],
    solution: `BEGIN;
UPDATE products SET stock_quantity = stock_quantity - 10 WHERE product_id = 45;
UPDATE products SET stock_quantity = stock_quantity + 10 WHERE product_id = 54;
COMMIT;

SELECT product_id, stock_quantity
FROM products
WHERE product_id IN (45, 54)
ORDER BY product_id;`,
    explanation: 'Both updates commit together; the total stock of the two products is unchanged.',
    pitfalls: ['Updating only one product breaks the stock balance.', 'Rolling back leaves the original quantities.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `BEGIN; UPDATE products SET stock_quantity = stock_quantity - 10 WHERE product_id = 45; UPDATE products SET stock_quantity = stock_quantity + 10 WHERE product_id = 54; ROLLBACK; SELECT product_id, stock_quantity FROM products WHERE product_id IN (45, 54) ORDER BY product_id;`, why: 'rolled back' },
      { sql: `BEGIN; UPDATE products SET stock_quantity = stock_quantity - 10 WHERE product_id = 45; COMMIT; SELECT product_id, stock_quantity FROM products WHERE product_id IN (45, 54) ORDER BY product_id;`, why: 'only one side updated' },
    ],
  },
  {
    id: 'tx-ex-savepoint',
    lessonId: 'transactions',
    title: 'Keep one insert, undo the other',
    difficulty: 'hard',
    topic: 'SAVEPOINT and ROLLBACK TO SAVEPOINT',
    context: 'Category management adds “Wearables” and “Drones”, then decides Drones is not ready yet.',
    statement:
      "In one transaction: insert category **13 'Wearables'**, create a savepoint, insert category **14 'Drones'**, roll back to the savepoint, and COMMIT. Finally return `category_id` and `category_name` of categories with id **12 or higher**.",
    tables: ['categories'],
    expectedColumns: ['category_id', 'category_name'],
    orderMatters: true,
    orderNote: 'by `category_id`.',
    hints: ['`SAVEPOINT name;` after the first INSERT.', '`ROLLBACK TO SAVEPOINT name;` after the second.', 'COMMIT, then SELECT ... WHERE category_id >= 12 ORDER BY category_id.'],
    solution: `BEGIN;
INSERT INTO categories (category_id, category_name) VALUES (13, 'Wearables');
SAVEPOINT before_drones;
INSERT INTO categories (category_id, category_name) VALUES (14, 'Drones');
ROLLBACK TO SAVEPOINT before_drones;
COMMIT;

SELECT category_id, category_name
FROM categories
WHERE category_id >= 12
ORDER BY category_id;`,
    explanation: 'The savepoint limits the rollback to the Drones insert. Result: Gift Cards (12) and Wearables (13).',
    pitfalls: ['A plain ROLLBACK undoes both inserts.', 'Forgetting the savepoint makes `ROLLBACK TO SAVEPOINT` fail.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `BEGIN; INSERT INTO categories (category_id, category_name) VALUES (13, 'Wearables'); INSERT INTO categories (category_id, category_name) VALUES (14, 'Drones'); COMMIT; SELECT category_id, category_name FROM categories WHERE category_id >= 12 ORDER BY category_id;`, why: 'Drones not rolled back' },
      { sql: `BEGIN; INSERT INTO categories (category_id, category_name) VALUES (13, 'Wearables'); INSERT INTO categories (category_id, category_name) VALUES (14, 'Drones'); ROLLBACK; SELECT category_id, category_name FROM categories WHERE category_id >= 12 ORDER BY category_id;`, why: 'both inserts rolled back' },
    ],
  },
]
