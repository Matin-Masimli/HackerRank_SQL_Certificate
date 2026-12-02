import type { MockExamSet } from './types'

/**
 * Original practice sets in the style of a timed intermediate SQL assessment:
 * two questions (medium + hard) on joins, unions and subqueries.
 * They are not HackerRank questions.
 */
export const MOCK_EXAMS: MockExamSet[] = [
  {
    id: 'mock-a',
    title: 'Set A · Retail analytics',
    description: 'Customer activity and category leaders.',
    questions: [
      {
        id: 'mock-a-q1',
        title: 'Quiet 2023 sign-ups',
        difficulty: 'medium',
        topic: 'LEFT JOIN / NOT EXISTS',
        context: 'Marketing wants to re-activate customers who joined in 2023 but did not buy anything in 2024.',
        statement:
          'Return `customer_id`, `customer_name` (first name, space, last name) and `country` for customers whose `signup_date` is in **2023** and who placed **no order in 2024**. Customers who never ordered at all are included.',
        tables: ['customers', 'orders'],
        expectedColumns: ['customer_id', 'customer_name', 'country'],
        orderMatters: false,
        solution: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       c.country
FROM customers AS c
WHERE c.signup_date >= '2023-01-01'
  AND c.signup_date <  '2024-01-01'
  AND NOT EXISTS (SELECT 1
                  FROM orders AS o
                  WHERE o.customer_id = c.customer_id
                    AND o.order_date >= '2024-01-01'
                    AND o.order_date <  '2025-01-01');`,
        explanation:
          'NOT EXISTS checks, for each 2023 sign-up, that no 2024 order exists. Customers without any orders pass automatically. An equivalent answer uses LEFT JOIN orders with the 2024 condition in ON and `WHERE o.order_id IS NULL`.',
        pitfalls: [
          'Putting the 2024 date filter in WHERE after a LEFT JOIN removes exactly the customers you are looking for.',
          'An inner join to orders loses customers who never ordered.',
        ],
        expectedRowCount: 33,
        wrongAnswers: [
          { sql: `SELECT c.customer_id, c.first_name || ' ' || c.last_name AS customer_name, c.country FROM customers c JOIN orders o ON o.customer_id = c.customer_id WHERE c.signup_date >= '2023-01-01' AND c.signup_date < '2024-01-01' GROUP BY c.customer_id, c.first_name, c.last_name, c.country HAVING MAX(o.order_date) < '2024-01-01';`, why: 'loses customers who never ordered' },
        ],
      },
      {
        id: 'mock-a-q2',
        title: 'Category best-sellers of 2024',
        difficulty: 'hard',
        topic: 'Derived tables + correlated subquery (top per group)',
        context: 'Each category manager wants to know their best-selling product of 2024.',
        statement:
          'For each category, return `category_name`, `product_name` and `units` for the product(s) with the **highest total quantity** sold in **non-cancelled** orders placed in **2024**. Include ties.',
        tables: ['categories', 'products', 'order_items', 'orders'],
        expectedColumns: ['category_name', 'product_name', 'units'],
        orderMatters: false,
        solution: `WITH product_units AS (
    SELECT p.category_id,
           p.product_name,
           SUM(oi.quantity) AS units
    FROM order_items AS oi
    JOIN orders AS o   ON o.order_id = oi.order_id
    JOIN products AS p ON p.product_id = oi.product_id
    WHERE o.order_date >= '2024-01-01'
      AND o.order_date <  '2025-01-01'
      AND o.order_status <> 'cancelled'
    GROUP BY p.category_id, p.product_id, p.product_name
)
SELECT c.category_name,
       pu.product_name,
       pu.units
FROM product_units AS pu
JOIN categories AS c ON c.category_id = pu.category_id
WHERE pu.units = (SELECT MAX(pu2.units)
                  FROM product_units AS pu2
                  WHERE pu2.category_id = pu.category_id);`,
        explanation:
          'Step 1 totals units per product (2024, not cancelled). Step 2 keeps, in each category, the product(s) whose total equals the category maximum, using a correlated subquery on the same derived table. The inner join to categories excludes uncategorised products.',
        pitfalls: [
          'Using `ORDER BY units DESC LIMIT 1` returns one product overall, not one per category.',
          'Taking MAX(quantity) of single lines finds the biggest order line, not the best seller.',
        ],
        expectedRowCount: 13,
        wrongAnswers: [
          { sql: `SELECT c.category_name, p.product_name, MAX(oi.quantity) AS units FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN products p ON p.product_id = oi.product_id JOIN categories c ON c.category_id = p.category_id WHERE o.order_date >= '2024-01-01' AND o.order_status <> 'cancelled' GROUP BY c.category_name, p.product_name;`, why: 'largest single line per product, for every product' },
        ],
      },
    ],
  },
  {
    id: 'mock-b',
    title: 'Set B · Sales organisation',
    description: 'Reporting lines and monthly cash flow.',
    questions: [
      {
        id: 'mock-b-q1',
        title: 'Sales staff, managers and 2024 orders',
        difficulty: 'medium',
        topic: 'SELF JOIN + LEFT JOIN + COUNT',
        context: 'The sales director prepares one-to-one meetings and needs each Sales employee with their manager and 2024 workload.',
        statement:
          "For every employee of the **Sales** department, return `employee_name`, `manager_name` (first and last names; NULL when there is no manager) and `orders_2024` (orders handled in 2024, 0 if none).",
        tables: ['employees', 'departments', 'orders'],
        expectedColumns: ['employee_name', 'manager_name', 'orders_2024'],
        orderMatters: false,
        solution: `SELECT e.first_name || ' ' || e.last_name AS employee_name,
       m.first_name || ' ' || m.last_name AS manager_name,
       COUNT(o.order_id) AS orders_2024
FROM employees AS e
JOIN departments AS d     ON d.department_id = e.department_id
LEFT JOIN employees AS m  ON m.employee_id = e.manager_id
LEFT JOIN orders AS o
  ON o.sales_rep_id = e.employee_id
 AND o.order_date >= '2024-01-01'
 AND o.order_date <  '2025-01-01'
WHERE d.department_name = 'Sales'
GROUP BY e.employee_id, e.first_name, e.last_name, m.first_name, m.last_name;`,
        explanation:
          'The self join adds the manager; the LEFT JOIN with the year in ON keeps employees without 2024 orders, and COUNT(o.order_id) gives them 0. Group by the employee and the manager name columns.',
        pitfalls: ['Inner joining orders removes the VP, the managers and the new rep.', 'A date filter in WHERE has the same effect.'],
        expectedRowCount: 11,
        wrongAnswers: [
          { sql: `SELECT e.first_name || ' ' || e.last_name AS employee_name, m.first_name || ' ' || m.last_name AS manager_name, COUNT(o.order_id) AS orders_2024 FROM employees e JOIN departments d ON d.department_id = e.department_id LEFT JOIN employees m ON m.employee_id = e.manager_id JOIN orders o ON o.sales_rep_id = e.employee_id WHERE d.department_name = 'Sales' AND o.order_date >= '2024-01-01' GROUP BY e.employee_id, e.first_name, e.last_name, m.first_name, m.last_name;`, why: 'loses employees with no 2024 orders' },
        ],
      },
      {
        id: 'mock-b-q2',
        title: 'Net cash per month in 2024',
        difficulty: 'hard',
        topic: 'UNION ALL + aggregation',
        context: 'Treasury tracks money in (completed payments) minus money out (refunds) by the month of the payment date.',
        statement:
          "For each month of **2024** (by `payment_date`), return `month` (first day of the month as a date) and `net_amount` = sum of **completed** payment amounts minus sum of **refunded** payment amounts. Months with only one kind still appear.",
        tables: ['payments'],
        expectedColumns: ['month', 'net_amount'],
        orderMatters: true,
        orderNote: 'by `month` ascending.',
        solution: `SELECT m.month,
       SUM(m.amount) AS net_amount
FROM (
    SELECT DATE_TRUNC('month', payment_date)::date AS month, amount
    FROM payments
    WHERE payment_status = 'completed'
      AND payment_date >= '2024-01-01' AND payment_date < '2025-01-01'
    UNION ALL
    SELECT DATE_TRUNC('month', payment_date)::date, -amount
    FROM payments
    WHERE payment_status = 'refunded'
      AND payment_date >= '2024-01-01' AND payment_date < '2025-01-01'
) AS m
GROUP BY m.month
ORDER BY m.month;`,
        explanation:
          'Money in and money out are stacked as signed movements with UNION ALL, then summed per month. UNION would merge equal (month, amount) movements and corrupt the totals. A CASE inside SUM would also work.',
        pitfalls: ['UNION instead of UNION ALL drops repeated amounts.', 'Forgetting the minus sign adds refunds instead of subtracting them.'],
        expectedRowCount: 12,
        wrongAnswers: [
          { sql: `SELECT m.month, SUM(m.amount) AS net_amount FROM (SELECT DATE_TRUNC('month', payment_date)::date AS month, amount FROM payments WHERE payment_status = 'completed' AND payment_date >= '2024-01-01' UNION ALL SELECT DATE_TRUNC('month', payment_date)::date, amount FROM payments WHERE payment_status = 'refunded' AND payment_date >= '2024-01-01') m GROUP BY m.month ORDER BY m.month;`, why: 'refunds added instead of subtracted' },
        ],
      },
    ],
  },
  {
    id: 'mock-c',
    title: 'Set C · Customer behaviour',
    description: 'Perfect delivery records and unusually large baskets.',
    questions: [
      {
        id: 'mock-c-q1',
        title: 'Flawless German customers',
        difficulty: 'medium',
        topic: 'NOT EXISTS + HAVING',
        context: 'Customer success writes a case study about German customers whose every order was delivered.',
        statement:
          "Return `customer_id`, `customer_name` (first and last name) and `orders` for customers in **Germany** with **at least 3** orders, **all** of which have the status **'delivered'**.",
        tables: ['customers', 'orders'],
        expectedColumns: ['customer_id', 'customer_name', 'orders'],
        orderMatters: false,
        solution: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       COUNT(*) AS orders
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
WHERE c.country = 'Germany'
  AND NOT EXISTS (SELECT 1
                  FROM orders AS o2
                  WHERE o2.customer_id = c.customer_id
                    AND o2.order_status <> 'delivered')
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING COUNT(*) >= 3;`,
        explanation:
          '“All orders delivered” = “no order that is not delivered” → NOT EXISTS. The join and HAVING count orders per customer. `HAVING SUM(CASE WHEN status <> \'delivered\' THEN 1 ELSE 0 END) = 0` is an equivalent alternative.',
        pitfalls: ["`WHERE o.order_status = 'delivered'` only ignores the other orders; it does not exclude customers who have them."],
        expectedRowCount: 7,
        wrongAnswers: [
          { sql: `SELECT c.customer_id, c.first_name || ' ' || c.last_name AS customer_name, COUNT(*) AS orders FROM customers c JOIN orders o ON o.customer_id = c.customer_id WHERE c.country = 'Germany' AND o.order_status = 'delivered' GROUP BY c.customer_id, c.first_name, c.last_name HAVING COUNT(*) >= 3;`, why: 'customers with other statuses are not excluded' },
        ],
      },
      {
        id: 'mock-c-q2',
        title: 'Baskets above the country average',
        difficulty: 'hard',
        topic: 'Derived tables joined to aggregates',
        context: 'Fraud prevention reviews December 2024 orders whose value is far above what is usual in the destination country.',
        statement:
          'For orders placed in **December 2024**, return `order_id`, `shipping_country`, `order_total` and `country_avg` (both rounded to 2 decimals), where `order_total` is the sum of the order’s line totals (quantity × unit_price × (1 − discount/100)) and `country_avg` is the average order total of **all** orders (any date) shipped to the same country. Keep only orders whose total is **more than twice** their country average.',
        tables: ['orders', 'order_items'],
        expectedColumns: ['order_id', 'shipping_country', 'order_total', 'country_avg'],
        orderMatters: false,
        solution: `WITH order_totals AS (
    SELECT o.order_id,
           o.order_date,
           o.shipping_country,
           SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage / 100)) AS order_total
    FROM orders AS o
    JOIN order_items AS oi ON oi.order_id = o.order_id
    GROUP BY o.order_id, o.order_date, o.shipping_country
),
country_avg AS (
    SELECT shipping_country, AVG(order_total) AS avg_total
    FROM order_totals
    GROUP BY shipping_country
)
SELECT t.order_id,
       t.shipping_country,
       ROUND(t.order_total, 2) AS order_total,
       ROUND(a.avg_total, 2)   AS country_avg
FROM order_totals AS t
JOIN country_avg AS a ON a.shipping_country = t.shipping_country
WHERE t.order_date >= '2024-12-01'
  AND t.order_total > 2 * a.avg_total;`,
        explanation:
          'First compute one total per order, then the average of those totals per country, then join the two and compare. The average is over all orders, while only December orders are reported.',
        pitfalls: [
          'Averaging line totals instead of order totals produces a much lower average.',
          'Filtering December before computing the average changes the baseline.',
        ],
        expectedRowCount: 16,
        wrongAnswers: [
          { sql: `WITH order_totals AS (SELECT o.order_id, o.order_date, o.shipping_country, SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage / 100)) AS order_total FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.order_date >= '2024-12-01' GROUP BY o.order_id, o.order_date, o.shipping_country), country_avg AS (SELECT shipping_country, AVG(order_total) AS avg_total FROM order_totals GROUP BY shipping_country) SELECT t.order_id, t.shipping_country, ROUND(t.order_total, 2) AS order_total, ROUND(a.avg_total, 2) AS country_avg FROM order_totals t JOIN country_avg a ON a.shipping_country = t.shipping_country WHERE t.order_total > 2 * a.avg_total;`, why: 'average computed from December only' },
        ],
      },
    ],
  },
  {
    id: 'mock-d',
    title: 'Set D · Catalogue and returns',
    description: 'Catalogue gaps and return rates.',
    questions: [
      {
        id: 'mock-d-q1',
        title: 'Catalogue gaps in one list',
        difficulty: 'medium',
        topic: 'UNION ALL with NOT EXISTS',
        context: 'Before a catalogue review, merchandising wants one list of unused products and empty categories.',
        statement:
          "Return `item_type` and `item_name`: every product that was **never ordered** (type **'product'**, its product_name) and every category **without products** (type **'category'**, its category_name).",
        tables: ['products', 'order_items', 'categories'],
        expectedColumns: ['item_type', 'item_name'],
        orderMatters: false,
        solution: `SELECT 'product' AS item_type,
       p.product_name AS item_name
FROM products AS p
WHERE NOT EXISTS (SELECT 1 FROM order_items AS oi WHERE oi.product_id = p.product_id)
UNION ALL
SELECT 'category',
       c.category_name
FROM categories AS c
WHERE NOT EXISTS (SELECT 1 FROM products AS p WHERE p.category_id = c.category_id);`,
        explanation: 'Two anti-joins, one per kind of gap, stacked with UNION ALL and labelled. 8 unused products + 1 empty category = 9 rows.',
        pitfalls: ['NOT IN over `products.category_id` (which has NULLs) returns no categories at all.'],
        expectedRowCount: 9,
        wrongAnswers: [
          { sql: `SELECT 'product' AS item_type, p.product_name AS item_name FROM products p WHERE NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.product_id) UNION ALL SELECT 'category', c.category_name FROM categories c WHERE c.category_id NOT IN (SELECT category_id FROM products);`, why: 'NOT IN with NULLs loses the empty category' },
        ],
      },
      {
        id: 'mock-d-q2',
        title: 'Return rate by category',
        difficulty: 'hard',
        topic: 'Pre-aggregated derived tables (no fan-out)',
        context: 'Quality management ranks categories by the share of sold units that came back.',
        statement:
          'For every category that sold at least one unit in a **non-cancelled** order, return `category_name`, `units_sold`, `units_returned` (0 if none) and `return_rate_pct` = 100 × units_returned ÷ units_sold, rounded to 2 decimals.',
        tables: ['categories', 'products', 'order_items', 'orders', 'returns'],
        expectedColumns: ['category_name', 'units_sold', 'units_returned', 'return_rate_pct'],
        orderMatters: true,
        orderNote: 'highest `return_rate_pct` first, then `category_name`.',
        solution: `WITH sold AS (
    SELECT p.category_id, SUM(oi.quantity) AS units_sold
    FROM order_items AS oi
    JOIN orders AS o   ON o.order_id = oi.order_id
    JOIN products AS p ON p.product_id = oi.product_id
    WHERE o.order_status <> 'cancelled'
    GROUP BY p.category_id
),
returned AS (
    SELECT p.category_id, SUM(r.quantity) AS units_returned
    FROM returns AS r
    JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
    JOIN products AS p     ON p.product_id = oi.product_id
    GROUP BY p.category_id
)
SELECT c.category_name,
       s.units_sold,
       COALESCE(rt.units_returned, 0) AS units_returned,
       ROUND(100.0 * COALESCE(rt.units_returned, 0) / s.units_sold, 2) AS return_rate_pct
FROM sold AS s
JOIN categories AS c     ON c.category_id = s.category_id
LEFT JOIN returned AS rt ON rt.category_id = s.category_id
ORDER BY return_rate_pct DESC, c.category_name;`,
        explanation:
          'Sold and returned units are aggregated separately per category, then joined: one row per category on each side, so nothing is duplicated. Joining returns directly to order lines and summing quantity would count every sold unit once per return row of the same line (fan-out) — here each line has at most one return, but the pre-aggregated version is safe in general.',
        pitfalls: ['`100 * a / b` with integers truncates the percentage.', 'Inner joining returns removes categories without returns.'],
        expectedRowCount: 11,
        wrongAnswers: [
          { sql: `WITH sold AS (SELECT p.category_id, SUM(oi.quantity) AS units_sold FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.order_status <> 'cancelled' GROUP BY p.category_id), returned AS (SELECT p.category_id, SUM(r.quantity) AS units_returned FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id JOIN products p ON p.product_id = oi.product_id GROUP BY p.category_id) SELECT c.category_name, s.units_sold, COALESCE(rt.units_returned, 0) AS units_returned, ROUND(100 * COALESCE(rt.units_returned, 0) / s.units_sold, 2) AS return_rate_pct FROM sold s JOIN categories c ON c.category_id = s.category_id LEFT JOIN returned rt ON rt.category_id = s.category_id ORDER BY return_rate_pct DESC, c.category_name;`, why: 'integer division' },
        ],
      },
    ],
  },
]
