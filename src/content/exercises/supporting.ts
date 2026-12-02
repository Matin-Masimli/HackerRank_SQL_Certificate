import type { Exercise } from '../types'

export const supportingExercises: Exercise[] = [
  // ---------------------------------------------------------------- 5.1
  {
    id: 'cw-ex-stock-levels',
    lessonId: 'case-when',
    title: 'Audio stock levels',
    difficulty: 'easy',
    topic: 'CASE labels',
    context: 'The warehouse dashboard colours audio products by stock level.',
    statement:
      "For products in category **4 (Audio)**, return `product_name`, `stock_quantity` and `stock_level`: **'out of stock'** when the quantity is 0, **'low'** when it is below 50, otherwise **'ok'**.",
    tables: ['products'],
    expectedColumns: ['product_name', 'stock_quantity', 'stock_level'],
    orderMatters: false,
    hints: ['One CASE with three outcomes.', 'Test the zero case first.', "`CASE WHEN stock_quantity = 0 THEN 'out of stock' WHEN stock_quantity < 50 THEN 'low' ELSE 'ok' END`"],
    solution: `SELECT product_name,
       stock_quantity,
       CASE WHEN stock_quantity = 0  THEN 'out of stock'
            WHEN stock_quantity < 50 THEN 'low'
            ELSE 'ok'
       END AS stock_level
FROM products
WHERE category_id = 4;`,
    explanation: 'Ten audio products; only the USB microphone (19 units) is low.',
    pitfalls: ['Testing `< 50` first would label an empty shelf as “low”.'],
    expectedRowCount: 10,
    wrongAnswers: [
      { sql: `SELECT product_name, stock_quantity, CASE WHEN stock_quantity = 0 THEN 'out of stock' WHEN stock_quantity < 200 THEN 'low' ELSE 'ok' END AS stock_level FROM products WHERE category_id = 4;`, why: 'wrong threshold' },
    ],
  },
  {
    id: 'cw-ex-method-pivot',
    lessonId: 'case-when',
    title: 'Payment methods by segment (pivot)',
    difficulty: 'medium',
    topic: 'Conditional aggregation',
    context: 'Finance wants one row per customer segment with one column per payment method.',
    statement:
      "Return `segment` (**'Unknown'** for a NULL segment) and the number of payments made with each method as columns `credit_card`, `paypal`, `bank_transfer` and `gift_card`.",
    tables: ['customers', 'orders', 'payments'],
    expectedColumns: ['segment', 'credit_card', 'paypal', 'bank_transfer', 'gift_card'],
    orderMatters: false,
    hints: ['Join customers → orders → payments.', 'One `SUM(CASE WHEN p.payment_method = ... THEN 1 ELSE 0 END)` per method.', "Group by `COALESCE(c.customer_segment, 'Unknown')`."],
    solution: `SELECT COALESCE(c.customer_segment, 'Unknown') AS segment,
       SUM(CASE WHEN p.payment_method = 'credit_card'   THEN 1 ELSE 0 END) AS credit_card,
       SUM(CASE WHEN p.payment_method = 'paypal'        THEN 1 ELSE 0 END) AS paypal,
       SUM(CASE WHEN p.payment_method = 'bank_transfer' THEN 1 ELSE 0 END) AS bank_transfer,
       SUM(CASE WHEN p.payment_method = 'gift_card'     THEN 1 ELSE 0 END) AS gift_card
FROM customers AS c
JOIN orders AS o   ON o.customer_id = c.customer_id
JOIN payments AS p ON p.order_id = o.order_id
GROUP BY COALESCE(c.customer_segment, 'Unknown');`,
    explanation: 'Each payment adds 1 to exactly one method column. Corporate customers prefer bank transfers (74).',
    pitfalls: ['Grouping by method as well produces one row per segment and method instead of a pivot.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT c.customer_segment AS segment, SUM(CASE WHEN p.payment_method = 'credit_card' THEN 1 ELSE 0 END) AS credit_card, SUM(CASE WHEN p.payment_method = 'paypal' THEN 1 ELSE 0 END) AS paypal, SUM(CASE WHEN p.payment_method = 'bank_transfer' THEN 1 ELSE 0 END) AS bank_transfer, SUM(CASE WHEN p.payment_method = 'gift_card' THEN 1 ELSE 0 END) AS gift_card FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN payments p ON p.order_id = o.order_id GROUP BY c.customer_segment;`, why: 'NULL instead of Unknown' },
    ],
  },
  {
    id: 'cw-ex-tiers',
    lessonId: 'case-when',
    title: 'Customer tiers',
    difficulty: 'hard',
    topic: 'CASE on an aggregate inside a derived table',
    context: 'The loyalty programme puts paying customers into tiers by their total completed payments.',
    statement:
      "Classify every customer with at least one completed payment: **'gold'** for a total of 8000 or more, **'silver'** for 3000 to 7999.99, otherwise **'bronze'**. Return `tier` and `customers` (number of customers in the tier).",
    tables: ['orders', 'payments'],
    expectedColumns: ['tier', 'customers'],
    orderMatters: false,
    hints: ['Step 1: total completed payments per customer (derived table).', 'Step 1b: CASE on that total gives the tier.', 'Step 2: count customers per tier.'],
    solution: `SELECT t.tier,
       COUNT(*) AS customers
FROM (SELECT o.customer_id,
             CASE WHEN SUM(p.amount) >= 8000 THEN 'gold'
                  WHEN SUM(p.amount) >= 3000 THEN 'silver'
                  ELSE 'bronze'
             END AS tier
      FROM orders AS o
      JOIN payments AS p ON p.order_id = o.order_id
      WHERE p.payment_status = 'completed'
      GROUP BY o.customer_id) AS t
GROUP BY t.tier;`,
    explanation: 'CASE can use aggregates inside a grouped query. The outer query then counts customers per label: 16 gold, 71 silver, 210 bronze.',
    pitfalls: ['Applying CASE to single payments classifies payments, not customers.'],
    expectedRowCount: 3,
    wrongAnswers: [
      { sql: `SELECT CASE WHEN p.amount >= 8000 THEN 'gold' WHEN p.amount >= 3000 THEN 'silver' ELSE 'bronze' END AS tier, COUNT(DISTINCT o.customer_id) AS customers FROM orders o JOIN payments p ON p.order_id = o.order_id WHERE p.payment_status = 'completed' GROUP BY 1;`, why: 'tiers single payments, not customer totals' },
    ],
  },
  // ---------------------------------------------------------------- 5.2
  {
    id: 'nh-ex-staff-departments',
    lessonId: 'null-handling',
    title: 'Departments with a fallback label',
    difficulty: 'easy',
    topic: 'COALESCE after a LEFT JOIN',
    context: 'The phone list must show a department for everyone; contractors get a fixed label.',
    statement: "Return `employee_name` (first and last name) and `department` for all employees, showing **'No department'** when there is none.",
    tables: ['employees', 'departments'],
    expectedColumns: ['employee_name', 'department'],
    orderMatters: false,
    hints: ['LEFT JOIN departments so nobody is lost.', "`COALESCE(d.department_name, 'No department')`"],
    solution: `SELECT e.first_name || ' ' || e.last_name AS employee_name,
       COALESCE(d.department_name, 'No department') AS department
FROM employees AS e
LEFT JOIN departments AS d ON d.department_id = e.department_id;`,
    explanation: '24 rows; Arjun Mehta shows “No department”.',
    pitfalls: ['An inner join drops the contractor.'],
    expectedRowCount: 24,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS employee_name, d.department_name AS department FROM employees e LEFT JOIN departments d ON d.department_id = e.department_id;`, why: 'NULL instead of the label' },
    ],
  },
  {
    id: 'nh-ex-segments',
    lessonId: 'null-handling',
    title: 'Customers per segment including unknown',
    difficulty: 'medium',
    topic: 'COALESCE in GROUP BY',
    context: 'The CRM report shows customers per segment and must name the missing segment group.',
    statement: "Return `customer_segment` (**'Unknown'** for NULL) and `customers` (count) for all customers.",
    tables: ['customers'],
    expectedColumns: ['customer_segment', 'customers'],
    orderMatters: false,
    hints: ['NULL segments already form one group.', 'Replace the NULL label with COALESCE.', 'Group by the same COALESCE expression (or by position 1).'],
    solution: `SELECT COALESCE(customer_segment, 'Unknown') AS customer_segment,
       COUNT(*) AS customers
FROM customers
GROUP BY COALESCE(customer_segment, 'Unknown');`,
    explanation: 'Four groups: Consumer 203, Corporate 69, Small Business 55 and Unknown 23.',
    pitfalls: ['`COUNT(customer_segment)` returns 0 for the Unknown group because it ignores NULLs.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT COALESCE(customer_segment, 'Unknown') AS customer_segment, COUNT(customer_segment) AS customers FROM customers GROUP BY 1;`, why: 'COUNT(column) ignores NULLs' },
    ],
  },
  {
    id: 'nh-ex-different-city',
    lessonId: 'null-handling',
    title: 'Orders shipped away from home (NULL-safe)',
    difficulty: 'hard',
    topic: 'IS DISTINCT FROM',
    context: 'Fraud checks flag 2024 orders shipped to a city other than the customer’s home city, including cases where one of the two cities is unknown.',
    statement:
      'Return `order_id`, `home_city` and `shipping_city` for orders placed in **2024** where the shipping city is different from the customer’s city, treating a NULL on one side as different and NULL on both sides as equal.',
    tables: ['orders', 'customers'],
    expectedColumns: ['order_id', 'home_city', 'shipping_city'],
    orderMatters: false,
    hints: ['`<>` returns unknown when a side is NULL.', 'You need a NULL-safe comparison.', '`o.shipping_city IS DISTINCT FROM c.city`'],
    solution: `SELECT o.order_id,
       c.city AS home_city,
       o.shipping_city
FROM orders AS o
JOIN customers AS c ON c.customer_id = o.customer_id
WHERE o.order_date >= '2024-01-01'
  AND o.order_date <  '2025-01-01'
  AND o.shipping_city IS DISTINCT FROM c.city;`,
    explanation: 'IS DISTINCT FROM is true for “value vs NULL” and false for “NULL vs NULL”. 64 orders in 2024 qualify.',
    pitfalls: ['`<>` misses the orders where exactly one city is NULL.', '`<> OR IS NULL` checks would also flag NULL-vs-NULL, which the task treats as equal.'],
    expectedRowCount: 64,
    wrongAnswers: [
      { sql: `SELECT o.order_id, c.city AS home_city, o.shipping_city FROM orders o JOIN customers c ON c.customer_id = o.customer_id WHERE o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' AND o.shipping_city <> c.city;`, why: '<> drops rows with one NULL city' },
    ],
  },
  // ---------------------------------------------------------------- 5.3
  {
    id: 'df-ex-weekdays',
    lessonId: 'date-functions',
    title: 'Orders per weekday in 2024',
    difficulty: 'easy',
    topic: 'EXTRACT and TO_CHAR',
    context: 'Customer service plans staffing by weekday.',
    statement: "For orders placed in **2024**, return `iso_weekday` (1 = Monday … 7 = Sunday), `weekday` (abbreviated name like 'Mon', from `TO_CHAR(order_date, 'Dy')`) and `orders`.",
    tables: ['orders'],
    expectedColumns: ['iso_weekday', 'weekday', 'orders'],
    orderMatters: true,
    orderNote: 'by `iso_weekday`.',
    hints: ['`EXTRACT(ISODOW FROM order_date)` gives 1–7.', "`TO_CHAR(order_date, 'Dy')` gives Mon, Tue …", 'Group by both expressions and order by the number.'],
    solution: `SELECT EXTRACT(ISODOW FROM order_date) AS iso_weekday,
       TO_CHAR(order_date, 'Dy')       AS weekday,
       COUNT(*) AS orders
FROM orders
WHERE order_date >= '2024-01-01'
  AND order_date <  '2025-01-01'
GROUP BY 1, 2
ORDER BY 1;`,
    explanation: 'Seven rows, Monday to Sunday. Friday is the busiest day (105 orders).',
    pitfalls: ['Ordering by the weekday name sorts alphabetically (Fri, Mon, Sat …).', '`EXTRACT(DOW ...)` uses 0 = Sunday.'],
    expectedRowCount: 7,
    wrongAnswers: [
      { sql: `SELECT EXTRACT(ISODOW FROM order_date) AS iso_weekday, TO_CHAR(order_date, 'Dy') AS weekday, COUNT(*) AS orders FROM orders WHERE order_date >= '2024-01-01' GROUP BY 1, 2 ORDER BY 2;`, why: 'sorted by name' },
    ],
  },
  {
    id: 'df-ex-return-delay',
    lessonId: 'date-functions',
    title: 'Days until return, per reason',
    difficulty: 'medium',
    topic: 'Date subtraction with joins',
    context: 'The returns team checks how long after the order each kind of return arrives.',
    statement:
      "Return `return_reason` (**'No reason given'** for NULL), `returns` (count) and `avg_days` (average days between the order date and the return date, rounded to 1 decimal).",
    tables: ['returns', 'order_items', 'orders'],
    expectedColumns: ['return_reason', 'returns', 'avg_days'],
    orderMatters: false,
    hints: ['The order date is two joins away: returns → order_items → orders.', '`r.return_date - o.order_date` is a number of days.', 'COALESCE the reason and group by it.'],
    solution: `SELECT COALESCE(r.return_reason, 'No reason given') AS return_reason,
       COUNT(*) AS returns,
       ROUND(AVG(r.return_date - o.order_date), 1) AS avg_days
FROM returns AS r
JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
JOIN orders AS o       ON o.order_id = oi.order_id
GROUP BY 1;`,
    explanation: 'Seven reason groups including the missing reason. Returns arrive 15–19 days after the order on average.',
    pitfalls: ['Using `payment_date` or `CURRENT_DATE` measures something else.'],
    expectedRowCount: 7,
    wrongAnswers: [
      { sql: `SELECT r.return_reason, COUNT(*) AS returns, ROUND(AVG(r.return_date - o.order_date), 1) AS avg_days FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id JOIN orders o ON o.order_id = oi.order_id GROUP BY 1;`, why: 'NULL reason not labelled' },
    ],
  },
  {
    id: 'df-ex-slow-starters',
    lessonId: 'date-functions',
    title: 'Customers who waited a year to buy',
    difficulty: 'hard',
    topic: 'Date arithmetic with a correlated subquery',
    context: 'Marketing studies customers who placed their first order more than a year after signing up.',
    statement:
      'Return `customer_id`, `signup_date`, `first_order_date` and `days_to_first_order` for customers whose first order came **more than 365 days** after their signup date.',
    tables: ['customers', 'orders'],
    expectedColumns: ['customer_id', 'signup_date', 'first_order_date', 'days_to_first_order'],
    orderMatters: false,
    hints: ['First order date per customer: `MIN(order_date)` in a derived table grouped by customer.', 'Join it to customers.', 'Days = first_order_date − signup_date; keep those > 365.'],
    solution: `SELECT c.customer_id,
       c.signup_date,
       f.first_order_date,
       f.first_order_date - c.signup_date AS days_to_first_order
FROM customers AS c
JOIN (SELECT customer_id, MIN(order_date) AS first_order_date
      FROM orders
      GROUP BY customer_id) AS f
  ON f.customer_id = c.customer_id
WHERE f.first_order_date - c.signup_date > 365;`,
    explanation: 'The derived table gives one first-order date per customer; date subtraction gives days. 85 customers waited more than a year (many signed up in 2022, before the order history starts).',
    pitfalls: ["`> INTERVAL '1 year'` compares with a calendar year, which can differ by a day in leap years.", 'Using MAX(order_date) measures the latest order instead.'],
    expectedRowCount: 85,
    wrongAnswers: [
      { sql: `SELECT c.customer_id, c.signup_date, f.first_order_date, f.first_order_date - c.signup_date AS days_to_first_order FROM customers c JOIN (SELECT customer_id, MAX(order_date) AS first_order_date FROM orders GROUP BY customer_id) f ON f.customer_id = c.customer_id WHERE f.first_order_date - c.signup_date > 365;`, why: 'uses the latest order' },
    ],
  },
  // ---------------------------------------------------------------- 5.4
  {
    id: 'sfn-ex-obrien',
    lessonId: 'string-functions',
    title: 'Find the O’Briens',
    difficulty: 'easy',
    topic: 'Escaping quotes in literals',
    context: 'A customer called “Mrs O’Brien” phoned without giving her first name. Support needs every customer with that last name.',
    statement: "Return `customer_id`, `first_name` and `last_name` of customers whose last name is **O'Brien**.",
    tables: ['customers'],
    expectedColumns: ['customer_id', 'first_name', 'last_name'],
    orderMatters: false,
    hints: ['The apostrophe ends a string literal unless it is doubled.', "Write `'O''Brien'`."],
    solution: `SELECT customer_id,
       first_name,
       last_name
FROM customers
WHERE last_name = 'O''Brien';`,
    explanation: 'The doubled quote stands for one apostrophe. Six customers are called O’Brien.',
    pitfalls: ["`'O'Brien'` is a syntax error.", "Removing the apostrophe (`'OBrien'`) runs but finds nobody."],
    expectedRowCount: 6,
    wrongAnswers: [
      { sql: `SELECT customer_id, first_name, last_name FROM customers WHERE last_name = 'OBrien';`, why: 'apostrophe removed instead of escaped' },
    ],
  },
  {
    id: 'sfn-ex-display-names',
    lessonId: 'string-functions',
    title: 'Badge names for the executive team',
    difficulty: 'medium',
    topic: 'LEFT, UPPER and concatenation',
    context: 'Conference badges print the first initial and the last name in capitals, e.g. “E. VANCE”.',
    statement: "Return `display_name` for every employee in department **1 (Executive)**: the first letter of the first name, a dot, a space, then the last name in upper case.",
    tables: ['employees'],
    expectedColumns: ['display_name'],
    orderMatters: false,
    hints: ['`LEFT(first_name, 1)` gives the initial.', "Concatenate with `'. '`.", '`UPPER(last_name)`'],
    solution: `SELECT LEFT(first_name, 1) || '. ' || UPPER(last_name) AS display_name
FROM employees
WHERE department_id = 1;`,
    explanation: 'Two executives: E. VANCE and S. PRICE.',
    pitfalls: ['Forgetting the space after the dot changes the text, so the checker reports different rows.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `SELECT LEFT(first_name, 1) || '.' || UPPER(last_name) AS display_name FROM employees WHERE department_id = 1;`, why: 'missing space' },
    ],
  },
  {
    id: 'sfn-ex-brand-revenue',
    lessonId: 'string-functions',
    title: 'Revenue per brand',
    difficulty: 'hard',
    topic: 'Grouping by a string expression',
    context: 'Brand managers want revenue per brand, where the brand is the first word of the product name.',
    statement:
      "For brands (first word of `product_name`) with **at least 5** different products sold, return `brand`, `products` (distinct products sold) and `revenue` (sum of quantity × unit_price × (1 − discount/100) over lines of **non-cancelled** orders, rounded to 2 decimals).",
    tables: ['products', 'order_items', 'orders'],
    expectedColumns: ['brand', 'products', 'revenue'],
    orderMatters: true,
    orderNote: 'highest `revenue` first.',
    hints: ["`SPLIT_PART(p.product_name, ' ', 1)` is the brand.", 'Join lines and orders; exclude cancelled orders in WHERE.', '`HAVING COUNT(DISTINCT p.product_id) >= 5`, then `ORDER BY revenue DESC`.'],
    solution: `SELECT SPLIT_PART(p.product_name, ' ', 1) AS brand,
       COUNT(DISTINCT p.product_id) AS products,
       ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage / 100)), 2) AS revenue
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
WHERE o.order_status <> 'cancelled'
GROUP BY 1
HAVING COUNT(DISTINCT p.product_id) >= 5
ORDER BY revenue DESC;`,
    explanation: 'Eight brands qualify; Aurora earns the most (159,718.21) with only 8 products.',
    pitfalls: ['`COUNT(*)` in HAVING counts lines, so generic “brands” with few products slip through.', 'Including cancelled orders inflates revenue.'],
    expectedRowCount: 8,
    wrongAnswers: [
      { sql: `SELECT SPLIT_PART(p.product_name, ' ', 1) AS brand, COUNT(DISTINCT p.product_id) AS products, ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage / 100)), 2) AS revenue FROM products p JOIN order_items oi ON oi.product_id = p.product_id GROUP BY 1 HAVING COUNT(DISTINCT p.product_id) >= 5 ORDER BY revenue DESC;`, why: 'includes cancelled orders' },
    ],
  },
  // ---------------------------------------------------------------- 5.5
  {
    id: 'as-ex-inventory-value',
    lessonId: 'arithmetic-sorting',
    title: 'Most valuable stock',
    difficulty: 'easy',
    topic: 'Computed columns, ORDER BY and LIMIT',
    context: 'Insurance needs the five products with the highest stock value.',
    statement: 'Return `product_name` and `inventory_value` (stock_quantity × unit_price) for the **5** products with the highest inventory value.',
    tables: ['products'],
    expectedColumns: ['product_name', 'inventory_value'],
    orderMatters: true,
    orderNote: 'highest `inventory_value` first.',
    hints: ['Compute the product in SELECT with an alias.', 'Sort by the alias descending.', '`LIMIT 5`'],
    solution: `SELECT product_name,
       stock_quantity * unit_price AS inventory_value
FROM products
ORDER BY inventory_value DESC
LIMIT 5;`,
    explanation: 'The Helix Gaming Laptop 17 tops the list with 695,396.34 of stock value.',
    pitfalls: ['Sorting ascending returns the least valuable products.'],
    expectedRowCount: 5,
    wrongAnswers: [
      { sql: `SELECT product_name, stock_quantity * unit_price AS inventory_value FROM products ORDER BY unit_price DESC LIMIT 5;`, why: 'sorted by price, not value' },
    ],
  },
  {
    id: 'as-ex-delivery-rate',
    lessonId: 'arithmetic-sorting',
    title: 'Delivery rate per country',
    difficulty: 'medium',
    topic: 'Avoiding integer division',
    context: 'Operations compares the share of delivered orders per shipping country.',
    statement:
      'Return `shipping_country` and `delivered_pct` = 100 × delivered orders ÷ all orders, rounded to **1** decimal.',
    tables: ['orders'],
    expectedColumns: ['shipping_country', 'delivered_pct'],
    orderMatters: false,
    hints: ['Count delivered orders with SUM(CASE ...).', 'Both counts are integers: multiply by 100.0 first.', '`ROUND(100.0 * SUM(...) / COUNT(*), 1)`'],
    solution: `SELECT shipping_country,
       ROUND(100.0 * SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END)
             / COUNT(*), 1) AS delivered_pct
FROM orders
GROUP BY shipping_country;`,
    explanation: '100.0 makes the division numeric. Canada has the highest rate (87.5%).',
    pitfalls: ['`SUM(...) / COUNT(*) * 100` performs integer division first and returns 0 for every country.'],
    expectedRowCount: 11,
    wrongAnswers: [
      { sql: `SELECT shipping_country, SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) / COUNT(*) * 100 AS delivered_pct FROM orders GROUP BY shipping_country;`, why: 'integer division' },
    ],
  },
  {
    id: 'as-ex-page-two',
    lessonId: 'arithmetic-sorting',
    title: 'Second page of the catalogue',
    difficulty: 'hard',
    topic: 'Deterministic pagination',
    context: 'The online shop lists active products from most to least expensive, 10 per page. Show page 2.',
    statement:
      'Return `product_name` and `unit_price` for **page 2** (rows 11–20) of active (not discontinued) products sorted by price descending; products with the same price are sorted by name ascending.',
    tables: ['products'],
    expectedColumns: ['product_name', 'unit_price'],
    orderMatters: true,
    orderNote: '`unit_price` descending, then `product_name` ascending.',
    hints: ['Filter out discontinued products.', 'Two sort keys make the order deterministic.', '`LIMIT 10 OFFSET 10`'],
    solution: `SELECT product_name,
       unit_price
FROM products
WHERE NOT discontinued
ORDER BY unit_price DESC, product_name
LIMIT 10 OFFSET 10;`,
    explanation: 'OFFSET 10 skips page 1. The name tie-breaker decides the order of equal prices, e.g. the two products at 599.99 and at 499.99.',
    pitfalls: ['`OFFSET 20` returns page 3.', 'Without the name tie-breaker, products with equal prices can swap places between runs.'],
    expectedRowCount: 10,
    wrongAnswers: [
      { sql: `SELECT product_name, unit_price FROM products WHERE NOT discontinued ORDER BY unit_price DESC, product_name LIMIT 10 OFFSET 20;`, why: 'page 3' },
      { sql: `SELECT product_name, unit_price FROM products ORDER BY unit_price DESC, product_name LIMIT 10 OFFSET 10;`, why: 'includes discontinued products' },
    ],
  },
]
