import type { Exercise } from '../types'

export const setOperationsExercises: Exercise[] = [
  // ---------------------------------------------------------------- 2.1
  {
    id: 'un-ex-countries',
    lessonId: 'union-union-all',
    title: 'Every country we deal with',
    difficulty: 'easy',
    topic: 'UNION (distinct values)',
    context: 'Legal needs a list of all countries where we either have customers or deliver orders, to check local tax rules.',
    statement: 'Return one column `country` with every country that appears as a customer country **or** as a shipping country, each country once.',
    tables: ['customers', 'orders'],
    expectedColumns: ['country'],
    orderMatters: false,
    hints: ['Two sources: `customers.country` and `orders.shipping_country`.', 'You want each value once.', 'UNION removes duplicates; UNION ALL does not.'],
    solution: `SELECT country FROM customers
UNION
SELECT shipping_country FROM orders;`,
    explanation: 'UNION combines both columns and removes duplicates, leaving 11 distinct countries. The result column is called `country` because the first query names it.',
    pitfalls: ['UNION ALL returns 1,250 rows (350 customers + 900 orders).', 'Starting with `SELECT shipping_country` names the column shipping_country.'],
    expectedRowCount: 11,
    wrongAnswers: [
      { sql: `SELECT country FROM customers UNION ALL SELECT shipping_country FROM orders;`, why: 'keeps duplicates' },
      { sql: `SELECT shipping_country FROM orders UNION SELECT country FROM customers;`, why: 'wrong column name' },
    ],
  },
  {
    id: 'un-ex-contact-list',
    lessonId: 'union-union-all',
    title: 'One contact list with a type column',
    difficulty: 'medium',
    topic: 'UNION ALL with a label column',
    context: 'A local event in Brazil invites the Customer Support team and all Brazilian customers. Reception needs one list showing who is staff and who is a guest.',
    statement:
      "Return `person_type` and `full_name` (first name, space, last name). Include every employee of the **Customer Support** department with type **'employee'** and every customer from **Brazil** with type **'customer'**.",
    tables: ['employees', 'departments', 'customers'],
    expectedColumns: ['person_type', 'full_name'],
    orderMatters: false,
    hints: [
      'Write one query for employees and one for customers.',
      "Add a constant column: `'employee' AS person_type`.",
      'Combine with UNION ALL: the label makes duplicates impossible anyway.',
    ],
    solution: `SELECT 'employee' AS person_type,
       e.first_name || ' ' || e.last_name AS full_name
FROM employees AS e
JOIN departments AS d ON d.department_id = e.department_id
WHERE d.department_name = 'Customer Support'
UNION ALL
SELECT 'customer',
       c.first_name || ' ' || c.last_name
FROM customers AS c
WHERE c.country = 'Brazil';`,
    explanation: 'Each query produces the same two columns. 3 support employees + 6 Brazilian customers = 9 rows.',
    pitfalls: ['Leaving out the label changes the output structure (one column instead of two).', 'Putting full_name first swaps the columns.'],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS full_name FROM employees e JOIN departments d ON d.department_id = e.department_id WHERE d.department_name = 'Customer Support' UNION ALL SELECT c.first_name || ' ' || c.last_name FROM customers c WHERE c.country = 'Brazil';`, why: 'no type column' },
      { sql: `SELECT 'customer' AS person_type, e.first_name || ' ' || e.last_name AS full_name FROM employees e JOIN departments d ON d.department_id = e.department_id WHERE d.department_name = 'Customer Support' UNION ALL SELECT 'employee', c.first_name || ' ' || c.last_name FROM customers c WHERE c.country = 'Brazil';`, why: 'labels swapped' },
    ],
  },
  {
    id: 'un-ex-net-units',
    lessonId: 'union-union-all',
    title: 'Net units per Audio product',
    difficulty: 'hard',
    topic: 'UNION ALL before aggregation',
    context: 'Inventory planning needs the real number of units that stayed with customers: units sold in non-cancelled orders minus units returned.',
    statement:
      "For every **Audio** product that was sold in a non-cancelled order, return `product_name` and `net_units` = units sold in **non-cancelled** orders − units returned.",
    tables: ['order_items', 'orders', 'returns', 'products', 'categories'],
    expectedColumns: ['product_name', 'net_units'],
    orderMatters: false,
    hints: [
      'Build one list of movements: sold quantities as positive numbers, returned quantities as negative numbers.',
      'Both queries must return (product_id, units). Returns know their product through `order_items`.',
      'Stack them with **UNION ALL**, then join products/categories and `SUM(units)` per product.',
    ],
    solution: `SELECT p.product_name,
       SUM(m.units) AS net_units
FROM (
    SELECT oi.product_id, oi.quantity AS units
    FROM order_items AS oi
    JOIN orders AS o ON o.order_id = oi.order_id
    WHERE o.order_status <> 'cancelled'
    UNION ALL
    SELECT oi.product_id, -r.quantity
    FROM returns AS r
    JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
) AS m
JOIN products AS p   ON p.product_id = m.product_id
JOIN categories AS c ON c.category_id = p.category_id
WHERE c.category_name = 'Audio'
GROUP BY p.product_id, p.product_name;`,
    explanation:
      'Every sale and every return is one movement row. UNION ALL keeps all of them, even when two sales have the same product and quantity, so SUM gives the true net figure. Kestrel Soundbar, for example, sold 62 units and 2 came back: 60.',
    pitfalls: [
      'With UNION, all sales of “1 unit of product 35” collapse into a single row, so the soundbar shows 9 instead of 60.',
      'Forgetting the cancelled filter counts sales that never happened.',
    ],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `SELECT p.product_name, SUM(m.units) AS net_units FROM (SELECT oi.product_id, oi.quantity AS units FROM order_items oi JOIN orders o ON o.order_id = oi.order_id WHERE o.order_status <> 'cancelled' UNION SELECT oi.product_id, -r.quantity FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id) m JOIN products p ON p.product_id = m.product_id JOIN categories c ON c.category_id = p.category_id WHERE c.category_name = 'Audio' GROUP BY p.product_id, p.product_name;`, why: 'UNION removes repeated movements' },
      { sql: `SELECT p.product_name, SUM(m.units) AS net_units FROM (SELECT oi.product_id, oi.quantity AS units FROM order_items oi UNION ALL SELECT oi.product_id, -r.quantity FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id) m JOIN products p ON p.product_id = m.product_id JOIN categories c ON c.category_id = p.category_id WHERE c.category_name = 'Audio' GROUP BY p.product_id, p.product_name;`, why: 'includes cancelled orders' },
    ],
  },
  // ---------------------------------------------------------------- 2.2
  {
    id: 'sr-ex-price-extremes',
    lessonId: 'set-operation-rules',
    title: 'Cheapest and most expensive products',
    difficulty: 'easy',
    topic: 'ORDER BY on a UNION',
    context: 'For a pricing workshop, the team wants the very cheap and the very expensive products in a single list.',
    statement:
      "Return `product_name`, `unit_price` and `price_band` for products cheaper than **10** (band **'budget'**) and products more expensive than **1500** (band **'premium'**).",
    tables: ['products'],
    expectedColumns: ['product_name', 'unit_price', 'price_band'],
    orderMatters: true,
    orderNote: 'by `unit_price` ascending, then `product_name` ascending.',
    hints: ['One query per band, each with a constant label.', 'Combine with UNION ALL.', 'One `ORDER BY unit_price, product_name` at the very end.'],
    solution: `SELECT product_name, unit_price, 'budget' AS price_band
FROM products
WHERE unit_price < 10
UNION ALL
SELECT product_name, unit_price, 'premium'
FROM products
WHERE unit_price > 1500
ORDER BY unit_price, product_name;`,
    explanation: 'The final ORDER BY sorts all 9 rows together. Three products cost 9.99, so the name decides their order.',
    pitfalls: ['Sorting only by unit_price leaves the three 9.99 products in an unpredictable order.', 'Using `<= 10` or `>= 1500` changes nothing here, but read limits carefully: “cheaper than” is `<`.'],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `SELECT product_name, unit_price, 'budget' AS price_band FROM products WHERE unit_price < 10 UNION ALL SELECT product_name, unit_price, 'premium' FROM products WHERE unit_price > 1500 ORDER BY unit_price DESC, product_name;`, why: 'descending order' },
    ],
  },
  {
    id: 'sr-ex-top-two',
    lessonId: 'set-operation-rules',
    title: 'Top two tablets and monitors',
    difficulty: 'medium',
    topic: 'Parentheses with ORDER BY and LIMIT',
    context: 'The homepage shows the two most expensive tablets and the two most expensive monitors side by side.',
    statement: 'Return `category_name`, `product_name` and `unit_price` for the **2** most expensive products in **Tablets** and the **2** most expensive in **Monitors** (4 rows).',
    tables: ['products', 'categories'],
    expectedColumns: ['category_name', 'product_name', 'unit_price'],
    orderMatters: false,
    hints: [
      'Each category needs its own `ORDER BY unit_price DESC LIMIT 2`.',
      'A query with its own ORDER BY/LIMIT inside a UNION must be in parentheses.',
      '`(SELECT ... LIMIT 2) UNION ALL (SELECT ... LIMIT 2)`',
    ],
    solution: `(SELECT c.category_name, p.product_name, p.unit_price
 FROM products AS p
 JOIN categories AS c ON c.category_id = p.category_id
 WHERE c.category_name = 'Tablets'
 ORDER BY p.unit_price DESC
 LIMIT 2)
UNION ALL
(SELECT c.category_name, p.product_name, p.unit_price
 FROM products AS p
 JOIN categories AS c ON c.category_id = p.category_id
 WHERE c.category_name = 'Monitors'
 ORDER BY p.unit_price DESC
 LIMIT 2);`,
    explanation: 'Parentheses scope each LIMIT to its own query, so each category contributes exactly two rows.',
    pitfalls: ['Without parentheses PostgreSQL reports a syntax error.', 'One LIMIT on a combined, sorted list only works by luck: with other prices it could return three monitors and one tablet.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `(SELECT c.category_name, p.product_name, p.unit_price FROM products p JOIN categories c ON c.category_id = p.category_id WHERE c.category_name = 'Tablets' ORDER BY p.unit_price LIMIT 2) UNION ALL (SELECT c.category_name, p.product_name, p.unit_price FROM products p JOIN categories c ON c.category_id = p.category_id WHERE c.category_name = 'Monitors' ORDER BY p.unit_price LIMIT 2);`, why: 'cheapest instead of most expensive' },
      { sql: `SELECT c.category_name, p.product_name, p.unit_price FROM products p JOIN categories c ON c.category_id = p.category_id WHERE c.category_name IN ('Tablets', 'Monitors') ORDER BY p.unit_price DESC LIMIT 3;`, why: 'one LIMIT for the combined list' },
    ],
  },
  {
    id: 'sr-ex-kpis-2024',
    lessonId: 'set-operation-rules',
    title: 'KPI table for 2024',
    difficulty: 'hard',
    topic: 'UNION ALL with type resolution',
    context: 'The board pack has a small table of 2024 key figures, one metric per row.',
    statement:
      "Return `metric` and `value` with these four rows: **'orders'** (orders placed in 2024), **'revenue'** (sum of completed payments for orders placed in 2024), **'average order value'** (average of those completed payments, rounded to 2 decimals) and **'returns'** (returns received in 2024).",
    tables: ['orders', 'payments', 'returns'],
    expectedColumns: ['metric', 'value'],
    orderMatters: false,
    hints: [
      'Four one-row aggregate queries, stacked with UNION ALL.',
      'Revenue and average both join payments to orders and filter on the order date and `payment_status`.',
      'COUNT returns bigint and SUM returns numeric; they are compatible, so the column becomes numeric.',
    ],
    solution: `SELECT 'orders' AS metric, COUNT(*) AS value
FROM orders
WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01'
UNION ALL
SELECT 'revenue', SUM(p.amount)
FROM payments AS p
JOIN orders AS o ON o.order_id = p.order_id
WHERE p.payment_status = 'completed'
  AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01'
UNION ALL
SELECT 'average order value', ROUND(AVG(p.amount), 2)
FROM payments AS p
JOIN orders AS o ON o.order_id = p.order_id
WHERE p.payment_status = 'completed'
  AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01'
UNION ALL
SELECT 'returns', COUNT(*)
FROM returns
WHERE return_date >= '2024-01-01' AND return_date < '2025-01-01';`,
    explanation: 'Each part returns exactly one row with a label and a number; UNION ALL stacks them into a 4-row table.',
    pitfalls: ['Summing all payments, not only completed ones, includes pending and refunded money.', 'Filtering payments by payment_date instead of the order date shifts a few late-December orders.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT 'orders' AS metric, COUNT(*) AS value FROM orders WHERE order_date >= '2024-01-01' UNION ALL SELECT 'revenue', SUM(p.amount) FROM payments p JOIN orders o ON o.order_id = p.order_id WHERE o.order_date >= '2024-01-01' UNION ALL SELECT 'average order value', ROUND(AVG(p.amount), 2) FROM payments p JOIN orders o ON o.order_id = p.order_id WHERE o.order_date >= '2024-01-01' UNION ALL SELECT 'returns', COUNT(*) FROM returns WHERE return_date >= '2024-01-01';`, why: 'includes payments that are not completed' },
    ],
  },
  // ---------------------------------------------------------------- 2.3
  {
    id: 'ie-ex-empty-categories',
    lessonId: 'intersect-except',
    title: 'Categories with nothing to sell',
    difficulty: 'easy',
    topic: 'EXCEPT',
    context: 'The website hides empty categories. Find them with a set operation.',
    statement: 'Using EXCEPT, return `category_name` of every category that has **no** products.',
    tables: ['categories', 'products'],
    expectedColumns: ['category_name'],
    orderMatters: false,
    hints: ['Start with all category names.', 'Subtract the names of categories that have at least one product (a join).', '`SELECT ... FROM categories EXCEPT SELECT c.category_name FROM categories c JOIN products p ...`'],
    solution: `SELECT category_name
FROM categories
EXCEPT
SELECT c.category_name
FROM categories AS c
JOIN products AS p ON p.category_id = c.category_id;`,
    explanation: 'All 12 names minus the 11 that have products leaves Gift Cards.',
    pitfalls: ['Reversing the two queries returns nothing.'],
    expectedRowCount: 1,
    wrongAnswers: [
      { sql: `SELECT c.category_name FROM categories c JOIN products p ON p.category_id = c.category_id EXCEPT SELECT category_name FROM categories;`, why: 'reversed EXCEPT' },
    ],
  },
  {
    id: 'ie-ex-both-channels',
    lessonId: 'intersect-except',
    title: 'German customers who use both channels',
    difficulty: 'medium',
    topic: 'INTERSECT',
    context: 'The sales team wants to know which German customers buy both through a sales rep and through the website.',
    statement: 'Return `customer_id` of every customer from **Germany** who has at least one order **with** a sales rep and at least one order **without** a sales rep.',
    tables: ['customers', 'orders'],
    expectedColumns: ['customer_id'],
    orderMatters: false,
    hints: ['Two lists of customer ids: rep orders and web orders.', 'A web order has `sales_rep_id IS NULL`.', 'Keep customers in both lists with INTERSECT, and filter Germany in both queries (or in one of them).'],
    solution: `SELECT o.customer_id
FROM orders AS o
JOIN customers AS c ON c.customer_id = o.customer_id
WHERE c.country = 'Germany'
  AND o.sales_rep_id IS NOT NULL
INTERSECT
SELECT o.customer_id
FROM orders AS o
JOIN customers AS c ON c.customer_id = o.customer_id
WHERE c.country = 'Germany'
  AND o.sales_rep_id IS NULL;`,
    explanation: 'INTERSECT keeps the ids that appear in both lists, once each.',
    pitfalls: ['`sales_rep_id = NULL` is never true; use IS NULL.', 'UNION would return customers who used either channel.'],
    expectedRowCount: 15,
    wrongAnswers: [
      { sql: `SELECT o.customer_id FROM orders o JOIN customers c ON c.customer_id = o.customer_id WHERE c.country = 'Germany' AND o.sales_rep_id IS NOT NULL UNION SELECT o.customer_id FROM orders o JOIN customers c ON c.customer_id = o.customer_id WHERE c.country = 'Germany' AND o.sales_rep_id IS NULL;`, why: 'UNION instead of INTERSECT' },
    ],
  },
  {
    id: 'ie-ex-corporate-dropped',
    lessonId: 'intersect-except',
    title: 'Products corporate buyers stopped buying',
    difficulty: 'hard',
    topic: 'EXCEPT across multi-table queries',
    context: 'The B2B team suspects corporate customers stopped buying some products in 2024 and wants the list.',
    statement:
      "Return `product_name` of every product bought by **Corporate** customers in **2023** but not bought by any Corporate customer in **2024**.",
    tables: ['products', 'order_items', 'orders', 'customers'],
    expectedColumns: ['product_name'],
    orderMatters: false,
    hints: [
      'Write the 2023 query first: products in orders of Corporate customers placed before 2024.',
      'Write the same query for 2024.',
      'First EXCEPT second.',
    ],
    solution: `SELECT p.product_name
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
JOIN customers AS c    ON c.customer_id = o.customer_id
WHERE c.customer_segment = 'Corporate'
  AND o.order_date < '2024-01-01'
EXCEPT
SELECT p.product_name
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
JOIN customers AS c    ON c.customer_id = o.customer_id
WHERE c.customer_segment = 'Corporate'
  AND o.order_date >= '2024-01-01';`,
    explanation: 'EXCEPT removes from the 2023 corporate list every product that corporate customers bought again in 2024, leaving 7 products.',
    pitfalls: ['Forgetting the segment filter in the second query removes products bought by anyone in 2024.', 'INTERSECT answers the opposite question.'],
    expectedRowCount: 7,
    wrongAnswers: [
      { sql: `SELECT p.product_name FROM products p JOIN order_items oi ON oi.product_id = p.product_id JOIN orders o ON o.order_id = oi.order_id JOIN customers c ON c.customer_id = o.customer_id WHERE c.customer_segment = 'Corporate' AND o.order_date < '2024-01-01' EXCEPT SELECT p.product_name FROM products p JOIN order_items oi ON oi.product_id = p.product_id JOIN orders o ON o.order_id = oi.order_id WHERE o.order_date >= '2024-01-01';`, why: 'second query not limited to Corporate' },
      { sql: `SELECT p.product_name FROM products p JOIN order_items oi ON oi.product_id = p.product_id JOIN orders o ON o.order_id = oi.order_id JOIN customers c ON c.customer_id = o.customer_id WHERE c.customer_segment = 'Corporate' AND o.order_date < '2024-01-01' INTERSECT SELECT p.product_name FROM products p JOIN order_items oi ON oi.product_id = p.product_id JOIN orders o ON o.order_id = oi.order_id JOIN customers c ON c.customer_id = o.customer_id WHERE c.customer_segment = 'Corporate' AND o.order_date >= '2024-01-01';`, why: 'INTERSECT instead of EXCEPT' },
    ],
  },
]
