import type { Exercise } from '../types'

export const aggregationExercises: Exercise[] = [
  // ---------------------------------------------------------------- 4.1
  {
    id: 'gm-ex-payment-matrix',
    lessonId: 'group-by-multiple',
    title: 'Payments by method and status',
    difficulty: 'easy',
    topic: 'GROUP BY two columns',
    context: 'Finance reviews how each payment method performs: how many payments completed, failed, were refunded or are pending.',
    statement: 'Return `payment_method`, `payment_status`, `payments` (count) and `total_amount` (sum of amount) for every combination that exists.',
    tables: ['payments'],
    expectedColumns: ['payment_method', 'payment_status', 'payments', 'total_amount'],
    orderMatters: false,
    hints: ['Group by both columns.', 'COUNT(*) and SUM(amount) per group.', '`GROUP BY payment_method, payment_status`'],
    solution: `SELECT payment_method,
       payment_status,
       COUNT(*)    AS payments,
       SUM(amount) AS total_amount
FROM payments
GROUP BY payment_method, payment_status;`,
    explanation: '4 methods × 4 statuses = 16 possible combinations, and all 16 occur in the data.',
    pitfalls: ['Grouping by only one column merges the statuses.'],
    expectedRowCount: 16,
    wrongAnswers: [
      { sql: `SELECT payment_method, MAX(payment_status) AS payment_status, COUNT(*) AS payments, SUM(amount) AS total_amount FROM payments GROUP BY payment_method;`, why: 'grouped by method only' },
    ],
  },
  {
    id: 'gm-ex-category-year-units',
    lessonId: 'group-by-multiple',
    title: 'Units sold per category and year',
    difficulty: 'medium',
    topic: 'GROUP BY a column and an expression',
    context: 'Buyers plan next year’s stock from units sold per category per year, ignoring cancelled orders.',
    statement:
      "Return `category_name`, `order_year` (year of the order date as an integer) and `units` (total quantity) for order lines of orders that are **not cancelled**. Only categories with sales appear.",
    tables: ['order_items', 'orders', 'products', 'categories'],
    expectedColumns: ['category_name', 'order_year', 'units'],
    orderMatters: false,
    hints: ['Join lines → orders (date, status) → products → categories.', '`EXTRACT(YEAR FROM o.order_date)::int AS order_year`', 'Group by the category name and the year expression.'],
    solution: `SELECT c.category_name,
       EXTRACT(YEAR FROM o.order_date)::int AS order_year,
       SUM(oi.quantity) AS units
FROM order_items AS oi
JOIN orders AS o     ON o.order_id = oi.order_id
JOIN products AS p   ON p.product_id = oi.product_id
JOIN categories AS c ON c.category_id = p.category_id
WHERE o.order_status <> 'cancelled'
GROUP BY c.category_name, EXTRACT(YEAR FROM o.order_date);`,
    explanation: '11 categories sold in both years: 22 rows.',
    pitfalls: ['Grouping by `o.order_date` creates one group per day.', 'Including cancelled orders inflates the units.'],
    expectedRowCount: 22,
    wrongAnswers: [
      { sql: `SELECT c.category_name, EXTRACT(YEAR FROM o.order_date)::int AS order_year, SUM(oi.quantity) AS units FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN products p ON p.product_id = oi.product_id JOIN categories c ON c.category_id = p.category_id GROUP BY c.category_name, EXTRACT(YEAR FROM o.order_date);`, why: 'includes cancelled orders' },
    ],
  },
  {
    id: 'gm-ex-channel-months',
    lessonId: 'group-by-multiple',
    title: 'Orders per channel and month in Q4 2024',
    difficulty: 'hard',
    topic: 'Grouping by computed expressions with NULL handling',
    context: 'The sales director compares each rep with the website channel, month by month, for the last quarter of 2024.',
    statement:
      "For orders placed from **2024-10-01**, return `channel` (the sales rep’s first and last name, or **'Web'** when the order has no rep), `month` (first day of the month as a date) and `orders` (count).",
    tables: ['orders', 'employees'],
    expectedColumns: ['channel', 'month', 'orders'],
    orderMatters: false,
    hints: [
      'Web orders have no rep: you need a LEFT JOIN to keep them.',
      "`COALESCE(e.first_name || ' ' || e.last_name, 'Web')` turns the missing name into the label.",
      "`DATE_TRUNC('month', o.order_date)::date`, then `GROUP BY 1, 2`.",
    ],
    solution: `SELECT COALESCE(e.first_name || ' ' || e.last_name, 'Web') AS channel,
       DATE_TRUNC('month', o.order_date)::date AS month,
       COUNT(*) AS orders
FROM orders AS o
LEFT JOIN employees AS e ON e.employee_id = o.sales_rep_id
WHERE o.order_date >= '2024-10-01'
GROUP BY 1, 2;`,
    explanation: '7 active reps plus the Web channel, over 3 months: 8 × 3 = 24 rows.',
    pitfalls: ['An inner join drops all web orders.', 'Grouping by the rep id and the label separately can create two rows per month.'],
    expectedRowCount: 24,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS channel, DATE_TRUNC('month', o.order_date)::date AS month, COUNT(*) AS orders FROM orders o JOIN employees e ON e.employee_id = o.sales_rep_id WHERE o.order_date >= '2024-10-01' GROUP BY 1, 2;`, why: 'inner join drops web orders' },
    ],
  },
  // ---------------------------------------------------------------- 4.2
  {
    id: 'hv-ex-big-markets',
    lessonId: 'having',
    title: 'Markets with more than 30 customers',
    difficulty: 'easy',
    topic: 'HAVING with COUNT',
    context: 'Country teams are only funded for markets with more than 30 customers.',
    statement: 'Return `country` and `customers` for countries with **more than 30** customers.',
    tables: ['customers'],
    expectedColumns: ['country', 'customers'],
    orderMatters: false,
    hints: ['Group by country.', 'The condition is about the count: HAVING.', '`HAVING COUNT(*) > 30`'],
    solution: `SELECT country,
       COUNT(*) AS customers
FROM customers
GROUP BY country
HAVING COUNT(*) > 30;`,
    explanation: 'Four countries qualify: the United States, the United Kingdom, Germany and Canada.',
    pitfalls: ['`>= 30` would also include France (exactly 30).'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT country, COUNT(*) AS customers FROM customers GROUP BY country HAVING COUNT(*) >= 30;`, why: 'includes France with exactly 30' },
    ],
  },
  {
    id: 'hv-ex-busy-reps',
    lessonId: 'having',
    title: 'Reps with many deliveries',
    difficulty: 'medium',
    topic: 'WHERE + GROUP BY + HAVING',
    context: 'Reps who delivered more than 75 orders (all time) join the senior programme.',
    statement: "Return `sales_rep` (first and last name) and `delivered_orders` for reps with **more than 75** orders whose status is **'delivered'**.",
    tables: ['employees', 'orders'],
    expectedColumns: ['sales_rep', 'delivered_orders'],
    orderMatters: false,
    hints: ['The status filter is about single rows: WHERE.', 'The “more than 75” filter is about groups: HAVING.', 'Group by the employee.'],
    solution: `SELECT e.first_name || ' ' || e.last_name AS sales_rep,
       COUNT(*) AS delivered_orders
FROM employees AS e
JOIN orders AS o ON o.sales_rep_id = e.employee_id
WHERE o.order_status = 'delivered'
GROUP BY e.employee_id, e.first_name, e.last_name
HAVING COUNT(*) > 75;`,
    explanation: 'Only Kenji Mori delivered more than 75 orders (82).',
    pitfalls: ['Counting all orders (without WHERE) raises everyone’s count: more reps pass.'],
    expectedRowCount: 1,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS sales_rep, COUNT(*) AS delivered_orders FROM employees e JOIN orders o ON o.sales_rep_id = e.employee_id GROUP BY e.employee_id, e.first_name, e.last_name HAVING COUNT(*) > 75;`, why: 'counts all statuses' },
    ],
  },
  {
    id: 'hv-ex-valuable-2024',
    lessonId: 'having',
    title: 'Frequent, high-value customers in 2024',
    difficulty: 'hard',
    topic: 'Two aggregate conditions in HAVING',
    context: 'Key-account management selects customers who ordered often and spent a lot per order in 2024.',
    statement:
      "Return `customer_id`, `orders_2024` and `avg_paid` (rounded to 2 decimals) for customers with at least **4** orders placed in **2024** that have a **completed** payment, and whose average completed payment for those orders is **above 1500**.",
    tables: ['orders', 'payments'],
    expectedColumns: ['customer_id', 'orders_2024', 'avg_paid'],
    orderMatters: false,
    hints: ['Join orders and payments; filter year and status in WHERE.', 'Group by customer.', 'HAVING COUNT(*) >= 4 AND AVG(p.amount) > 1500.'],
    solution: `SELECT o.customer_id,
       COUNT(*) AS orders_2024,
       ROUND(AVG(p.amount), 2) AS avg_paid
FROM orders AS o
JOIN payments AS p ON p.order_id = o.order_id
WHERE p.payment_status = 'completed'
  AND o.order_date >= '2024-01-01'
  AND o.order_date <  '2025-01-01'
GROUP BY o.customer_id
HAVING COUNT(*) >= 4
   AND AVG(p.amount) > 1500;`,
    explanation: 'Row filters (year, completed) in WHERE, group filters (count, average) in HAVING. 10 customers qualify.',
    pitfalls: ['Comparing the rounded average `ROUND(AVG(...),2) > 1500` gives the same result here, but compare unrounded values in general.', 'Putting `p.payment_status` in HAVING is not allowed unless it is grouped.'],
    expectedRowCount: 10,
    wrongAnswers: [
      { sql: `SELECT o.customer_id, COUNT(*) AS orders_2024, ROUND(AVG(p.amount), 2) AS avg_paid FROM orders o JOIN payments p ON p.order_id = o.order_id WHERE o.order_date >= '2024-01-01' GROUP BY o.customer_id HAVING COUNT(*) >= 4 AND AVG(p.amount) > 1500;`, why: 'includes payments that are not completed' },
    ],
  },
  // ---------------------------------------------------------------- 4.3
  {
    id: 'aj-ex-gaming-buyers',
    lessonId: 'aggregates-with-joins',
    title: 'Different buyers per gaming product',
    difficulty: 'easy',
    topic: 'COUNT(DISTINCT) after joins',
    context: 'The gaming buyer wants to know how many different customers bought each gaming product.',
    statement: 'For every product in category **10 (Gaming)** that was ordered, return `product_name` and `customers` (number of **different** customers who ordered it).',
    tables: ['products', 'order_items', 'orders'],
    expectedColumns: ['product_name', 'customers'],
    orderMatters: false,
    hints: ['The customer is in `orders`.', 'One customer can buy the same product in several orders.', '`COUNT(DISTINCT o.customer_id)`'],
    solution: `SELECT p.product_name,
       COUNT(DISTINCT o.customer_id) AS customers
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
WHERE p.category_id = 10
GROUP BY p.product_id, p.product_name;`,
    explanation: '8 gaming products were ordered (the handheld console never was). DISTINCT counts each buyer once per product.',
    pitfalls: ['COUNT(*) counts order lines, which over-counts repeat buyers.'],
    expectedRowCount: 8,
    wrongAnswers: [
      { sql: `SELECT p.product_name, COUNT(*) AS customers FROM products p JOIN order_items oi ON oi.product_id = p.product_id JOIN orders o ON o.order_id = oi.order_id WHERE p.category_id = 10 GROUP BY p.product_id, p.product_name;`, why: 'counts lines, not customers' },
    ],
  },
  {
    id: 'aj-ex-country-reach',
    lessonId: 'aggregates-with-joins',
    title: 'Market reach per shipping country in 2024',
    difficulty: 'medium',
    topic: 'Several COUNT(DISTINCT) in one query',
    context: 'Each country manager gets three numbers for 2024: orders, buyers and different products shipped.',
    statement: 'For orders placed in **2024**, return `shipping_country`, `orders`, `customers` and `products` (all as **distinct** counts).',
    tables: ['orders', 'order_items'],
    expectedColumns: ['shipping_country', 'orders', 'customers', 'products'],
    orderMatters: false,
    hints: ['Join orders to order_items to see products: the grain becomes one order line.', 'Orders now repeat once per line, so count them with DISTINCT too.', 'Three COUNT(DISTINCT ...) expressions.'],
    solution: `SELECT o.shipping_country,
       COUNT(DISTINCT o.order_id)    AS orders,
       COUNT(DISTINCT o.customer_id) AS customers,
       COUNT(DISTINCT oi.product_id) AS products
FROM orders AS o
JOIN order_items AS oi ON oi.order_id = o.order_id
WHERE o.order_date >= '2024-01-01'
  AND o.order_date <  '2025-01-01'
GROUP BY o.shipping_country;`,
    explanation: 'After the join every order appears once per line, so all three entities need DISTINCT. 11 countries.',
    pitfalls: ['`COUNT(o.order_id)` without DISTINCT counts lines.'],
    expectedRowCount: 11,
    wrongAnswers: [
      { sql: `SELECT o.shipping_country, COUNT(o.order_id) AS orders, COUNT(DISTINCT o.customer_id) AS customers, COUNT(DISTINCT oi.product_id) AS products FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.order_date >= '2024-01-01' GROUP BY o.shipping_country;`, why: 'orders counted per line' },
    ],
  },
  {
    id: 'aj-ex-rep-portfolio',
    lessonId: 'aggregates-with-joins',
    title: 'Sales rep portfolios',
    difficulty: 'hard',
    topic: 'COUNT(DISTINCT) with HAVING',
    context: 'Reps with a broad customer base (at least 68 different customers, all time) mentor new colleagues.',
    statement:
      'Return `sales_rep` (first and last name), `customers` (distinct customers served), `orders` and `countries` (distinct shipping countries) for reps who served **at least 68** different customers.',
    tables: ['employees', 'orders'],
    expectedColumns: ['sales_rep', 'customers', 'orders', 'countries'],
    orderMatters: false,
    hints: ['One row per rep: group by the employee.', 'Two DISTINCT counts and one plain count.', '`HAVING COUNT(DISTINCT o.customer_id) >= 68`'],
    solution: `SELECT e.first_name || ' ' || e.last_name AS sales_rep,
       COUNT(DISTINCT o.customer_id)      AS customers,
       COUNT(*)                           AS orders,
       COUNT(DISTINCT o.shipping_country) AS countries
FROM employees AS e
JOIN orders AS o ON o.sales_rep_id = e.employee_id
GROUP BY e.employee_id, e.first_name, e.last_name
HAVING COUNT(DISTINCT o.customer_id) >= 68;`,
    explanation: 'The grain is one order, so COUNT(*) counts orders. Four reps served at least 68 different customers.',
    pitfalls: ['`HAVING COUNT(*) >= 68` filters on orders, not customers, and lets more reps through.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS sales_rep, COUNT(DISTINCT o.customer_id) AS customers, COUNT(*) AS orders, COUNT(DISTINCT o.shipping_country) AS countries FROM employees e JOIN orders o ON o.sales_rep_id = e.employee_id GROUP BY e.employee_id, e.first_name, e.last_name HAVING COUNT(*) >= 68;`, why: 'filters on orders instead of customers' },
    ],
  },
  // ---------------------------------------------------------------- 4.4
  {
    id: 'bp-ex-payment-methods',
    lessonId: 'grouping-business-problems',
    title: 'Payment methods with above-average tickets',
    difficulty: 'easy',
    topic: 'HAVING with a scalar subquery',
    context: 'Card schemes charge more on big tickets. Finance wants the methods whose average payment is above the overall average.',
    statement: 'Return `payment_method` and `avg_amount` (rounded to 2 decimals) for methods whose average payment amount is **above** the average of all payments.',
    tables: ['payments'],
    expectedColumns: ['payment_method', 'avg_amount'],
    orderMatters: false,
    hints: ['Group by method.', 'The overall average is a scalar subquery.', '`HAVING AVG(amount) > (SELECT AVG(amount) FROM payments)`'],
    solution: `SELECT payment_method,
       ROUND(AVG(amount), 2) AS avg_amount
FROM payments
GROUP BY payment_method
HAVING AVG(amount) > (SELECT AVG(amount) FROM payments);`,
    explanation: 'Credit card and bank transfer payments are larger than average on this data.',
    pitfalls: ['Comparing the rounded value is fine here but can flip results that are very close.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `SELECT payment_method, ROUND(AVG(amount), 2) AS avg_amount FROM payments GROUP BY payment_method HAVING AVG(amount) < (SELECT AVG(amount) FROM payments);`, why: 'below instead of above' },
    ],
  },
  {
    id: 'bp-ex-best-sellers',
    lessonId: 'grouping-business-problems',
    title: 'Products that sell more than the typical product',
    difficulty: 'medium',
    topic: 'HAVING compared with the average of group totals',
    context: 'Replenishment priority goes to products whose total units sold exceed the average total per sold product.',
    statement: 'Return `product_name` and `units` (total quantity in order_items, all statuses) for products whose units are **above the average units per product** (counting only products that were ordered).',
    tables: ['products', 'order_items'],
    expectedColumns: ['product_name', 'units'],
    orderMatters: false,
    hints: ['Total units per product: GROUP BY product.', 'Average of those totals: a derived table of totals inside a subquery.', 'Compare in HAVING.'],
    solution: `SELECT p.product_name,
       SUM(oi.quantity) AS units
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
GROUP BY p.product_id, p.product_name
HAVING SUM(oi.quantity) > (SELECT AVG(t.units)
                           FROM (SELECT SUM(quantity) AS units
                                 FROM order_items
                                 GROUP BY product_id) AS t);`,
    explanation: 'The comparison value is the average of per-product totals (about 37 units). 32 products sell more than that.',
    pitfalls: ['`(SELECT AVG(quantity) FROM order_items)` is the average line quantity (about 1.6), so almost every product passes.'],
    expectedRowCount: 32,
    wrongAnswers: [
      { sql: `SELECT p.product_name, SUM(oi.quantity) AS units FROM products p JOIN order_items oi ON oi.product_id = p.product_id GROUP BY p.product_id, p.product_name HAVING SUM(oi.quantity) > (SELECT AVG(quantity) FROM order_items);`, why: 'average line quantity instead of average product total' },
    ],
  },
  {
    id: 'bp-ex-best-month',
    lessonId: 'grouping-business-problems',
    title: 'The best month of 2024',
    difficulty: 'hard',
    topic: 'Group equal to the maximum of group totals',
    context: 'The CEO’s annual letter mentions the best month of 2024 by completed revenue.',
    statement: "Return `month` (first day of the month as a date) and `revenue` (sum of **completed** payments for orders placed that month in **2024**) for the month(s) with the highest revenue.",
    tables: ['orders', 'payments'],
    expectedColumns: ['month', 'revenue'],
    orderMatters: false,
    hints: ['Revenue per month: group by `DATE_TRUNC(\'month\', o.order_date)`.', 'Highest monthly revenue: MAX over a derived table of monthly totals.', 'Keep the month whose total equals that maximum (HAVING).'],
    solution: `SELECT DATE_TRUNC('month', o.order_date)::date AS month,
       SUM(p.amount) AS revenue
FROM orders AS o
JOIN payments AS p ON p.order_id = o.order_id
WHERE p.payment_status = 'completed'
  AND o.order_date >= '2024-01-01'
  AND o.order_date <  '2025-01-01'
GROUP BY 1
HAVING SUM(p.amount) = (
    SELECT MAX(t.revenue)
    FROM (SELECT SUM(p2.amount) AS revenue
          FROM orders AS o2
          JOIN payments AS p2 ON p2.order_id = o2.order_id
          WHERE p2.payment_status = 'completed'
            AND o2.order_date >= '2024-01-01'
            AND o2.order_date <  '2025-01-01'
          GROUP BY DATE_TRUNC('month', o2.order_date)) AS t);`,
    explanation: 'November 2024 had the highest completed revenue (65,441.07). The pattern would also return several months if they tied.',
    pitfalls: ['Grouping the inner query by a different expression (e.g. by day) changes the maximum.', '`ORDER BY revenue DESC LIMIT 1` gives the same row here but hides ties.'],
    expectedRowCount: 1,
    wrongAnswers: [
      { sql: `SELECT DATE_TRUNC('month', o.order_date)::date AS month, SUM(p.amount) AS revenue FROM orders o JOIN payments p ON p.order_id = o.order_id WHERE o.order_date >= '2024-01-01' GROUP BY 1 ORDER BY revenue DESC LIMIT 1;`, why: 'includes payments that are not completed' },
    ],
  },
]
