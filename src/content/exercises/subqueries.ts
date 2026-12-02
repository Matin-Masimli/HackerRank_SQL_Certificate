import type { Exercise } from '../types'

export const subqueriesExercises: Exercise[] = [
  // ---------------------------------------------------------------- 3.1
  {
    id: 'us-ex-premium-laptops',
    lessonId: 'understanding-subqueries',
    title: 'Laptops above the laptop average',
    difficulty: 'easy',
    topic: 'Non-correlated scalar subquery',
    context: 'The laptop buyer wants to know which models are priced above the average **laptop** price.',
    statement: 'Return `product_name` and `unit_price` of every product in category **1 (Laptops)** whose price is greater than the average price of all laptops.',
    tables: ['products'],
    expectedColumns: ['product_name', 'unit_price'],
    orderMatters: false,
    hints: [
      'First write the query that returns the average laptop price and run it alone.',
      'The subquery needs its own `WHERE category_id = 1`.',
      '`WHERE category_id = 1 AND unit_price > (SELECT AVG(unit_price) FROM products WHERE category_id = 1)`',
    ],
    solution: `SELECT product_name,
       unit_price
FROM products
WHERE category_id = 1
  AND unit_price > (SELECT AVG(unit_price)
                    FROM products
                    WHERE category_id = 1);`,
    explanation: 'The average laptop price is 1,244.43. Four laptops cost more than that.',
    pitfalls: ['Without the filter inside the subquery, you compare with the average of all 100 products (337.13), and 8 laptops pass.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT product_name, unit_price FROM products WHERE category_id = 1 AND unit_price > (SELECT AVG(unit_price) FROM products);`, why: 'compares with the overall average' },
    ],
  },
  {
    id: 'us-ex-corporate-november',
    lessonId: 'understanding-subqueries',
    title: 'Corporate payments in November 2024',
    difficulty: 'medium',
    topic: 'Nested IN subqueries',
    context: 'The B2B finance team reconciles payments for orders that Corporate customers placed in November 2024.',
    statement:
      "Return `payment_id`, `order_id` and `amount` for payments of orders placed in **November 2024** by customers in the **Corporate** segment. Use subqueries instead of joins.",
    tables: ['payments', 'orders', 'customers'],
    expectedColumns: ['payment_id', 'order_id', 'amount'],
    orderMatters: false,
    hints: [
      'Innermost: the ids of Corporate customers.',
      'Middle: the ids of November 2024 orders of those customers.',
      'Outer: payments whose order_id is in that list.',
    ],
    solution: `SELECT p.payment_id,
       p.order_id,
       p.amount
FROM payments AS p
WHERE p.order_id IN (
        SELECT o.order_id
        FROM orders AS o
        WHERE o.order_date >= '2024-11-01'
          AND o.order_date <  '2024-12-01'
          AND o.customer_id IN (SELECT customer_id
                                FROM customers
                                WHERE customer_segment = 'Corporate'));`,
    explanation: 'Each level narrows the list for the level above it. 16 payments belong to such orders.',
    pitfalls: ['Forgetting the segment level returns the payments of every November order.', 'Filtering `payment_date` instead of the order date answers a different question (here it happens to give the same rows).', 'Using `=` instead of IN fails because each level returns many rows.'],
    expectedRowCount: 16,
    wrongAnswers: [
      { sql: `SELECT p.payment_id, p.order_id, p.amount FROM payments p WHERE p.order_id IN (SELECT o.order_id FROM orders o WHERE o.order_date >= '2024-11-01' AND o.order_date < '2024-12-01');`, why: 'not limited to Corporate customers' },
    ],
  },
  {
    id: 'us-ex-spain-latest',
    lessonId: 'understanding-subqueries',
    title: 'Latest order of every Spanish customer',
    difficulty: 'hard',
    topic: 'Correlated subquery',
    context: 'The Spanish account managers want each customer’s most recent order to plan follow-up calls.',
    statement:
      'For every customer in **Spain** who has ordered, return `customer_id`, `order_id` and `order_date` of their most recent order (if two orders share the latest date, return both).',
    tables: ['orders', 'customers'],
    expectedColumns: ['customer_id', 'order_id', 'order_date'],
    orderMatters: false,
    hints: [
      'For each order, ask: is its date the latest date of **its own customer**?',
      'The subquery must refer to the outer order’s customer: `WHERE o2.customer_id = o.customer_id`.',
      'Restrict to Spanish customers with an IN subquery (or a join).',
    ],
    solution: `SELECT o.customer_id,
       o.order_id,
       o.order_date
FROM orders AS o
WHERE o.customer_id IN (SELECT customer_id
                        FROM customers
                        WHERE country = 'Spain')
  AND o.order_date = (SELECT MAX(o2.order_date)
                      FROM orders AS o2
                      WHERE o2.customer_id = o.customer_id);`,
    explanation: 'The correlated subquery computes the latest date per customer; the outer filter keeps the order(s) on that date. 26 Spanish customers have ordered and each has one order on their latest date.',
    pitfalls: ['Without the correlation, the subquery returns the latest date of all orders, and almost no rows match.', '`ORDER BY order_date DESC LIMIT 1` returns one row for all customers together.'],
    expectedRowCount: 26,
    wrongAnswers: [
      { sql: `SELECT o.customer_id, o.order_id, o.order_date FROM orders o WHERE o.customer_id IN (SELECT customer_id FROM customers WHERE country = 'Spain') AND o.order_date = (SELECT MAX(order_date) FROM orders);`, why: 'not correlated' },
      { sql: `SELECT o.customer_id, MAX(o.order_id) AS order_id, MAX(o.order_date) AS order_date FROM orders o WHERE o.customer_id IN (SELECT customer_id FROM customers WHERE country = 'Spain') GROUP BY o.customer_id HAVING COUNT(*) > 1;`, why: 'drops customers with a single order' },
    ],
  },
  // ---------------------------------------------------------------- 3.2
  {
    id: 'sw-ex-same-city',
    lessonId: 'subqueries-where',
    title: 'Neighbours of customer 1',
    difficulty: 'easy',
    topic: 'Single-row subquery',
    context: 'Customer 1 (Emma Harris) asked to be put in touch with other customers in her city for a user group.',
    statement: 'Return `customer_id`, `first_name` and `last_name` of every **other** customer who lives in the same city as customer **1**.',
    tables: ['customers'],
    expectedColumns: ['customer_id', 'first_name', 'last_name'],
    orderMatters: false,
    hints: ['A subquery can return customer 1’s city.', '`WHERE city = (SELECT city FROM customers WHERE customer_id = 1)`', 'Exclude customer 1 herself.'],
    solution: `SELECT customer_id,
       first_name,
       last_name
FROM customers
WHERE city = (SELECT city
              FROM customers
              WHERE customer_id = 1)
  AND customer_id <> 1;`,
    explanation: 'The subquery returns exactly one value (a primary-key lookup), so `=` is safe. Six other customers live in Brisbane.',
    pitfalls: ['Forgetting `customer_id <> 1` includes Emma herself.'],
    expectedRowCount: 6,
    wrongAnswers: [
      { sql: `SELECT customer_id, first_name, last_name FROM customers WHERE city = (SELECT city FROM customers WHERE customer_id = 1);`, why: 'includes customer 1' },
    ],
  },
  {
    id: 'sw-ex-below-average-later-hires',
    lessonId: 'subqueries-where',
    title: 'Later hires paid below average',
    difficulty: 'medium',
    topic: 'Two scalar subqueries',
    context: 'HR is reviewing pay for people who joined after the executive assistant Samuel Price and earn less than the company average.',
    statement:
      'Return `first_name`, `last_name` and `salary` of employees hired **after** Samuel Price whose salary is **below the average salary** of all employees.',
    tables: ['employees'],
    expectedColumns: ['first_name', 'last_name', 'salary'],
    orderMatters: false,
    hints: ['One scalar subquery for the average salary.', 'Another scalar subquery for Samuel Price’s hire date.', 'Combine both conditions with AND.'],
    solution: `SELECT first_name,
       last_name,
       salary
FROM employees
WHERE salary < (SELECT AVG(salary) FROM employees)
  AND hire_date > (SELECT hire_date
                   FROM employees
                   WHERE first_name = 'Samuel'
                     AND last_name  = 'Price');`,
    explanation: 'Each subquery returns one value. Samuel joined on 2018-10-01 and the average salary is about 83,354; 16 employees meet both conditions.',
    pitfalls: ['`>=` on the hire date would include Samuel if he were below average.', 'Comparing with the median or a hard-coded number becomes wrong when salaries change.'],
    expectedRowCount: 16,
    wrongAnswers: [
      { sql: `SELECT first_name, last_name, salary FROM employees WHERE salary < (SELECT AVG(salary) FROM employees);`, why: 'missing the hire-date condition' },
    ],
  },
  {
    id: 'sw-ex-december-returners',
    lessonId: 'subqueries-where',
    title: 'December payments from customers who returned items',
    difficulty: 'hard',
    topic: 'Multiple-row subquery combined with a join',
    context: 'Risk management watches December 2024 orders from customers who have returned anything before.',
    statement:
      'Return `order_id`, `customer_id` and `amount` (payment amount) for orders placed in **December 2024** that have a payment, by customers who have **at least one return** (at any time).',
    tables: ['orders', 'payments', 'returns', 'order_items'],
    expectedColumns: ['order_id', 'customer_id', 'amount'],
    orderMatters: false,
    hints: [
      'Join orders to payments to get the amount (orders without payment drop out, which is what we want).',
      'Customers with a return: returns → order_items → orders gives customer ids.',
      'Use `o.customer_id IN ( that subquery )`.',
    ],
    solution: `SELECT o.order_id,
       o.customer_id,
       p.amount
FROM orders AS o
JOIN payments AS p ON p.order_id = o.order_id
WHERE o.order_date >= '2024-12-01'
  AND o.customer_id IN (SELECT o2.customer_id
                        FROM returns AS r
                        JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
                        JOIN orders AS o2      ON o2.order_id = oi.order_id);`,
    explanation: 'The subquery lists customers with returns (with repeats, which IN ignores). 18 paid December orders come from those customers.',
    pitfalls: ['Joining returns directly to the December orders only finds returns of those same orders.', 'Using `=` fails: the subquery returns many rows.'],
    expectedRowCount: 18,
    wrongAnswers: [
      { sql: `SELECT o.order_id, o.customer_id, p.amount FROM orders o JOIN payments p ON p.order_id = o.order_id JOIN order_items oi ON oi.order_id = o.order_id JOIN returns r ON r.order_item_id = oi.order_item_id WHERE o.order_date >= '2024-12-01';`, why: 'only returns of the same December orders' },
    ],
  },
  // ---------------------------------------------------------------- 3.3
  {
    id: 'sf-ex-category-prices',
    lessonId: 'subqueries-select-from',
    title: 'Category price overview',
    difficulty: 'easy',
    topic: 'Scalar subqueries in SELECT',
    context: 'Merchandising needs one row per category with the average and the lowest price.',
    statement:
      'For **every** category, return `category_name`, `avg_price` (average product price rounded to 2 decimals) and `min_price`. Categories without products show NULL.',
    tables: ['categories', 'products'],
    expectedColumns: ['category_name', 'avg_price', 'min_price'],
    orderMatters: false,
    hints: ['Use two correlated scalar subqueries in the SELECT list.', '`(SELECT ROUND(AVG(p.unit_price), 2) FROM products p WHERE p.category_id = c.category_id)`', 'No GROUP BY is needed in the outer query.'],
    solution: `SELECT c.category_name,
       (SELECT ROUND(AVG(p.unit_price), 2)
        FROM products AS p
        WHERE p.category_id = c.category_id) AS avg_price,
       (SELECT MIN(p.unit_price)
        FROM products AS p
        WHERE p.category_id = c.category_id) AS min_price
FROM categories AS c;`,
    explanation: 'Each subquery runs for the current category. Gift Cards has no products, so both values are NULL, and the category still appears.',
    pitfalls: ['An inner join with GROUP BY drops Gift Cards.'],
    expectedRowCount: 12,
    wrongAnswers: [
      { sql: `SELECT c.category_name, ROUND(AVG(p.unit_price), 2) AS avg_price, MIN(p.unit_price) AS min_price FROM categories c JOIN products p ON p.category_id = c.category_id GROUP BY c.category_name;`, why: 'loses Gift Cards' },
    ],
  },
  {
    id: 'sf-ex-orders-per-customer-country',
    lessonId: 'subqueries-select-from',
    title: 'Average orders per customer, by country',
    difficulty: 'medium',
    topic: 'Derived table (aggregate twice)',
    context: 'Country managers compare how often their customers order.',
    statement:
      'For every country, return `country` and `avg_orders`: the average number of orders per customer, rounded to 2 decimals, counting only customers who have ordered.',
    tables: ['customers', 'orders'],
    expectedColumns: ['country', 'avg_orders'],
    orderMatters: false,
    hints: ['Step 1: count orders per customer (with their country).', 'Step 2: average those counts per country.', 'Step 1 goes into a derived table in FROM.'],
    solution: `SELECT t.country,
       ROUND(AVG(t.order_count), 2) AS avg_orders
FROM (SELECT c.country,
             c.customer_id,
             COUNT(*) AS order_count
      FROM customers AS c
      JOIN orders AS o ON o.customer_id = c.customer_id
      GROUP BY c.country, c.customer_id) AS t
GROUP BY t.country;`,
    explanation: 'You cannot nest `AVG(COUNT(*))`. The derived table produces one count per customer; the outer query averages them per country. Brazil has the highest average (3.60).',
    pitfalls: ['`COUNT(*) / COUNT(DISTINCT customer_id)` in one query gives an integer division unless cast.', 'A LEFT JOIN would add customers without orders and change the average.'],
    expectedRowCount: 11,
    wrongAnswers: [
      { sql: `SELECT t.country, ROUND(AVG(t.order_count), 2) AS avg_orders FROM (SELECT c.country, c.customer_id, COUNT(o.order_id) AS order_count FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.country, c.customer_id) t GROUP BY t.country;`, why: 'includes customers without orders' },
    ],
  },
  {
    id: 'sf-ex-big-spenders',
    lessonId: 'subqueries-select-from',
    title: 'Customers who spend twice the average',
    difficulty: 'hard',
    topic: 'Derived table compared with an aggregate of itself',
    context: 'The VIP programme invites customers whose completed payments are more than twice the average customer’s.',
    statement:
      "Return `customer_id`, `customer_name` (first and last name) and `total_paid` for customers whose total of **completed** payments is more than **twice** the average total of completed payments per paying customer.",
    tables: ['orders', 'payments', 'customers'],
    expectedColumns: ['customer_id', 'customer_name', 'total_paid'],
    orderMatters: true,
    orderNote: 'highest `total_paid` first.',
    hints: [
      'Build a derived table `t` with one row per customer and their completed total.',
      'The average of those totals needs the same derived table again inside a scalar subquery (or a WITH block used twice).',
      'Compare `t.total_paid > 2 * (SELECT AVG(total_paid) FROM ( ... ) t2)`.',
    ],
    solution: `WITH totals AS (
    SELECT o.customer_id,
           SUM(p.amount) AS total_paid
    FROM orders AS o
    JOIN payments AS p ON p.order_id = o.order_id
    WHERE p.payment_status = 'completed'
    GROUP BY o.customer_id
)
SELECT t.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       t.total_paid
FROM totals AS t
JOIN customers AS c ON c.customer_id = t.customer_id
WHERE t.total_paid > 2 * (SELECT AVG(total_paid) FROM totals)
ORDER BY t.total_paid DESC;`,
    explanation:
      'The WITH block defines the per-customer totals once and uses them twice: as the table to filter, and inside a scalar subquery for the average. 41 customers spend more than twice the average.',
    pitfalls: ['Averaging individual payments instead of customer totals gives a much smaller threshold.', 'Including pending or refunded payments changes both sides of the comparison.'],
    expectedRowCount: 41,
    wrongAnswers: [
      { sql: `SELECT o.customer_id, c.first_name || ' ' || c.last_name AS customer_name, SUM(p.amount) AS total_paid FROM orders o JOIN payments p ON p.order_id = o.order_id JOIN customers c ON c.customer_id = o.customer_id WHERE p.payment_status = 'completed' GROUP BY o.customer_id, c.first_name, c.last_name HAVING SUM(p.amount) > 2 * (SELECT AVG(amount) FROM payments WHERE payment_status = 'completed') ORDER BY total_paid DESC;`, why: 'average of single payments, not of customer totals' },
    ],
  },
  // ---------------------------------------------------------------- 3.4
  {
    id: 'in-ex-spanish-phone-buyers',
    lessonId: 'in-not-in',
    title: 'Spanish smartphone buyers',
    difficulty: 'easy',
    topic: 'IN with a subquery',
    context: 'A phone-accessory campaign in Spain targets customers who already bought a smartphone.',
    statement: 'Return `customer_id`, `first_name` and `last_name` of customers in **Spain** who bought at least one product of category **2 (Smartphones)**.',
    tables: ['customers', 'orders', 'order_items', 'products'],
    expectedColumns: ['customer_id', 'first_name', 'last_name'],
    orderMatters: false,
    hints: ['The subquery returns the customer ids of smartphone orders.', 'It needs orders, order_items and products.', 'IN never duplicates customers, even if they bought several phones.'],
    solution: `SELECT c.customer_id,
       c.first_name,
       c.last_name
FROM customers AS c
WHERE c.country = 'Spain'
  AND c.customer_id IN (SELECT o.customer_id
                        FROM orders AS o
                        JOIN order_items AS oi ON oi.order_id = o.order_id
                        JOIN products AS p     ON p.product_id = oi.product_id
                        WHERE p.category_id = 2);`,
    explanation: '12 Spanish customers bought a smartphone. Each appears once.',
    pitfalls: ['A plain join returns one row per smartphone line, duplicating customers.'],
    expectedRowCount: 12,
    wrongAnswers: [
      { sql: `SELECT c.customer_id, c.first_name, c.last_name FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE c.country = 'Spain' AND p.category_id = 2;`, why: 'join duplicates customers' },
    ],
  },
  {
    id: 'in-ex-laptops-never-returned',
    lessonId: 'in-not-in',
    title: 'Laptops that sold and never came back',
    difficulty: 'medium',
    topic: 'IN and NOT IN together',
    context: 'Quality control wants to highlight laptop models that have been sold but never returned.',
    statement: 'Return `product_name` of laptops (category **1**) that appear in at least one order line and have **never** been returned.',
    tables: ['products', 'order_items', 'returns'],
    expectedColumns: ['product_name'],
    orderMatters: false,
    hints: ['“Sold” → `product_id IN (SELECT product_id FROM order_items)`.', '“Never returned” → NOT IN the product ids of returned lines (returns → order_items).', 'Neither subquery column can be NULL here, so NOT IN is safe.'],
    solution: `SELECT p.product_name
FROM products AS p
WHERE p.category_id = 1
  AND p.product_id IN (SELECT product_id FROM order_items)
  AND p.product_id NOT IN (SELECT oi.product_id
                           FROM returns AS r
                           JOIN order_items AS oi ON oi.order_item_id = r.order_item_id);`,
    explanation: 'Of 9 laptops, one was never sold (Kestrel Studio 16) and six had at least one return. Two models remain: Nimbus Air 13 and Vertex Workbook 16.',
    pitfalls: ['Comparing `p.product_id NOT IN (SELECT order_item_id FROM returns)` mixes up ids.', 'Forgetting the “sold” condition adds the unsold Kestrel Studio 16.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `SELECT p.product_name FROM products p WHERE p.category_id = 1 AND p.product_id NOT IN (SELECT oi.product_id FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id);`, why: 'includes a laptop that never sold' },
      { sql: `SELECT p.product_name FROM products p WHERE p.category_id = 1 AND p.product_id IN (SELECT product_id FROM order_items) AND p.product_id NOT IN (SELECT order_item_id FROM returns);`, why: 'compares product ids with order_item ids' },
    ],
  },
  {
    id: 'in-ex-individual-contributors',
    lessonId: 'in-not-in',
    title: 'Staff with no orders and no reports',
    difficulty: 'hard',
    topic: 'NOT IN with nullable columns',
    context: 'Workforce planning wants employees who neither handle orders nor manage anyone.',
    statement: 'Return `employee_id`, `first_name` and `last_name` of employees who have **never** been the sales rep on an order **and** are **nobody’s** manager.',
    tables: ['employees', 'orders'],
    expectedColumns: ['employee_id', 'first_name', 'last_name'],
    orderMatters: false,
    hints: [
      'Two NOT IN conditions: one on `orders.sales_rep_id`, one on `employees.manager_id`.',
      'Both columns contain NULLs (web orders, and the CEO).',
      'Add `IS NOT NULL` in both subqueries, or use NOT EXISTS.',
    ],
    solution: `SELECT e.employee_id,
       e.first_name,
       e.last_name
FROM employees AS e
WHERE e.employee_id NOT IN (SELECT sales_rep_id
                            FROM orders
                            WHERE sales_rep_id IS NOT NULL)
  AND e.employee_id NOT IN (SELECT manager_id
                            FROM employees
                            WHERE manager_id IS NOT NULL);`,
    explanation: '17 employees never handled an order; removing the 8 managers among them leaves 9 people.',
    pitfalls: ['Without `IS NOT NULL`, either NOT IN returns no rows at all.', 'NOT EXISTS versions of both conditions are equally correct and NULL-safe.'],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `SELECT e.employee_id, e.first_name, e.last_name FROM employees e WHERE e.employee_id NOT IN (SELECT sales_rep_id FROM orders WHERE sales_rep_id IS NOT NULL) AND e.employee_id NOT IN (SELECT manager_id FROM employees);`, why: 'NULL manager_id breaks NOT IN' },
      { sql: `SELECT e.employee_id, e.first_name, e.last_name FROM employees e WHERE e.employee_id NOT IN (SELECT sales_rep_id FROM orders WHERE sales_rep_id IS NOT NULL);`, why: 'managers not excluded' },
    ],
  },
  // ---------------------------------------------------------------- 3.5
  {
    id: 'ex-ex-gift-card-payers',
    lessonId: 'exists',
    title: 'German gift-card payers',
    difficulty: 'easy',
    topic: 'EXISTS',
    context: 'The gift-card team wants to survey German customers who have paid with a gift card.',
    statement: "Return `customer_id`, `first_name` and `last_name` of customers in **Germany** with at least one payment whose method is **'gift_card'**.",
    tables: ['customers', 'orders', 'payments'],
    expectedColumns: ['customer_id', 'first_name', 'last_name'],
    orderMatters: false,
    hints: ['Use EXISTS with a subquery over orders and payments.', 'Correlate on `o.customer_id = c.customer_id`.', "Put `p.payment_method = 'gift_card'` inside the subquery."],
    solution: `SELECT c.customer_id,
       c.first_name,
       c.last_name
FROM customers AS c
WHERE c.country = 'Germany'
  AND EXISTS (SELECT 1
              FROM orders AS o
              JOIN payments AS p ON p.order_id = o.order_id
              WHERE o.customer_id = c.customer_id
                AND p.payment_method = 'gift_card');`,
    explanation: 'Nine German customers have at least one gift-card payment.',
    pitfalls: ['Without the correlation, every German customer is returned.'],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `SELECT c.customer_id, c.first_name, c.last_name FROM customers c WHERE c.country = 'Germany' AND EXISTS (SELECT 1 FROM orders o JOIN payments p ON p.order_id = o.order_id WHERE p.payment_method = 'gift_card');`, why: 'missing correlation' },
    ],
  },
  {
    id: 'ex-ex-return-free-categories',
    lessonId: 'exists',
    title: 'December sellers with a clean quarter',
    difficulty: 'medium',
    topic: 'EXISTS and NOT EXISTS together',
    context: 'The Q4 quality award goes to categories that were still selling in December 2024 and received no returns since 1 October 2024.',
    statement:
      'Return `category_name` of categories that have **at least one order line in an order placed in December 2024** and **no return received on or after 2024-10-01** for any of their products.',
    tables: ['categories', 'products', 'order_items', 'orders', 'returns'],
    expectedColumns: ['category_name'],
    orderMatters: false,
    hints: [
      '“Sold in December” → EXISTS an order line of a product of this category, in an order dated December 2024.',
      "“No recent returns” → NOT EXISTS a return of a product of this category with `return_date >= '2024-10-01'`.",
      'Both subqueries are correlated on `p.category_id = c.category_id`.',
    ],
    solution: `SELECT c.category_name
FROM categories AS c
WHERE EXISTS (SELECT 1
              FROM products AS p
              JOIN order_items AS oi ON oi.product_id = p.product_id
              JOIN orders AS o       ON o.order_id = oi.order_id
              WHERE p.category_id = c.category_id
                AND o.order_date >= '2024-12-01')
  AND NOT EXISTS (SELECT 1
                  FROM products AS p
                  JOIN order_items AS oi ON oi.product_id = p.product_id
                  JOIN returns AS r      ON r.order_item_id = oi.order_item_id
                  WHERE p.category_id = c.category_id
                    AND r.return_date >= '2024-10-01');`,
    explanation: 'Two independent yes/no tests per category. Only Audio and Tablets sold in December without any return since October.',
    pitfalls: [
      'Leaving out the EXISTS test adds Gift Cards, which has no returns only because it has no sales.',
      'Putting the return-date filter on the order date instead of the return date answers a different question.',
    ],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `SELECT c.category_name FROM categories c WHERE NOT EXISTS (SELECT 1 FROM products p JOIN order_items oi ON oi.product_id = p.product_id JOIN returns r ON r.order_item_id = oi.order_item_id WHERE p.category_id = c.category_id AND r.return_date >= '2024-10-01');`, why: 'includes a category with no sales' },
    ],
  },
  {
    id: 'ex-ex-loyal-french',
    lessonId: 'exists',
    title: 'Loyal French customers without returns',
    difficulty: 'hard',
    topic: 'Several EXISTS / NOT EXISTS conditions',
    context: 'The French team rewards customers who ordered in both 2023 and 2024 and never returned anything.',
    statement:
      'Return `customer_id` and `customer_name` (first and last name) of customers in **France** who placed at least one order in **2023**, at least one in **2024**, and **never** returned an item.',
    tables: ['customers', 'orders', 'order_items', 'returns'],
    expectedColumns: ['customer_id', 'customer_name'],
    orderMatters: false,
    hints: ['Three correlated conditions on the same customer.', 'Two EXISTS (one per year) and one NOT EXISTS (returns).', 'The return check needs orders → order_items → returns.'],
    solution: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name
FROM customers AS c
WHERE c.country = 'France'
  AND EXISTS (SELECT 1 FROM orders AS o
              WHERE o.customer_id = c.customer_id
                AND o.order_date < '2024-01-01')
  AND EXISTS (SELECT 1 FROM orders AS o
              WHERE o.customer_id = c.customer_id
                AND o.order_date >= '2024-01-01')
  AND NOT EXISTS (SELECT 1
                  FROM orders AS o
                  JOIN order_items AS oi ON oi.order_id = o.order_id
                  JOIN returns AS r      ON r.order_item_id = oi.order_item_id
                  WHERE o.customer_id = c.customer_id);`,
    explanation: 'Each condition asks a separate yes/no question about the same customer. Six French customers pass all three.',
    pitfalls: ['A single EXISTS with `order_date < 2024 AND order_date >= 2024` is never true.', 'A join to orders would return customers once per order.'],
    expectedRowCount: 6,
    wrongAnswers: [
      { sql: `SELECT c.customer_id, c.first_name || ' ' || c.last_name AS customer_name FROM customers c WHERE c.country = 'France' AND EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id) AND NOT EXISTS (SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN returns r ON r.order_item_id = oi.order_item_id WHERE o.customer_id = c.customer_id);`, why: 'does not check both years' },
    ],
  },
  // ---------------------------------------------------------------- 3.6
  {
    id: 'aa-ex-above-all-audio',
    lessonId: 'any-all',
    title: 'More expensive than any audio product',
    difficulty: 'easy',
    topic: '> ALL',
    context: 'Insurance offers extended cover for products that cost more than every audio product.',
    statement: 'Return `product_name` and `unit_price` of products whose price is greater than the price of **every** product in category **4 (Audio)**.',
    tables: ['products'],
    expectedColumns: ['product_name', 'unit_price'],
    orderMatters: false,
    hints: ['“Greater than every” → `> ALL`.', 'The subquery returns all audio prices.', 'Audio products themselves can never pass.'],
    solution: `SELECT product_name,
       unit_price
FROM products
WHERE unit_price > ALL (SELECT unit_price
                        FROM products
                        WHERE category_id = 4);`,
    explanation: 'The most expensive audio product costs 329.99; 29 products cost more.',
    pitfalls: ['`> ANY` means greater than the cheapest audio product (59.99): far more rows.'],
    expectedRowCount: 29,
    wrongAnswers: [
      { sql: `SELECT product_name, unit_price FROM products WHERE unit_price > ANY (SELECT unit_price FROM products WHERE category_id = 4);`, why: 'ANY instead of ALL' },
    ],
  },
  {
    id: 'aa-ex-reps-below-marketing',
    lessonId: 'any-all',
    title: 'Reps paid less than everyone in Marketing',
    difficulty: 'medium',
    topic: '< ALL',
    context: 'Compensation reviews sales reps (employees 8–15) who earn less than every Marketing employee.',
    statement: 'Return `first_name`, `last_name` and `salary` of employees **8 to 15** whose salary is lower than the salary of **every** employee in department **3 (Marketing)**.',
    tables: ['employees'],
    expectedColumns: ['first_name', 'last_name', 'salary'],
    orderMatters: false,
    hints: ['“Lower than every” → `< ALL`.', 'Restrict the outer query to `employee_id BETWEEN 8 AND 15`.', 'Equivalent to `< (SELECT MIN(salary) ...)`.'],
    solution: `SELECT first_name,
       last_name,
       salary
FROM employees
WHERE employee_id BETWEEN 8 AND 15
  AND salary < ALL (SELECT salary
                    FROM employees
                    WHERE department_id = 3);`,
    explanation: 'The lowest Marketing salary is 62,000. Four reps earn less: Noah Fischer, Emma Laurent, Lucas Silva and Hannah Weiss.',
    pitfalls: ['`< ANY` means lower than the highest Marketing salary: every rep passes.'],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT first_name, last_name, salary FROM employees WHERE employee_id BETWEEN 8 AND 15 AND salary < ANY (SELECT salary FROM employees WHERE department_id = 3);`, why: 'ANY instead of ALL' },
    ],
  },
  {
    id: 'aa-ex-record-payments',
    lessonId: 'any-all',
    title: 'Payments above every January 2024 payment',
    difficulty: 'hard',
    topic: '> ALL with a filtered subquery',
    context: 'Finance flags record payments: larger than every completed payment received in January 2024.',
    statement:
      "Return `payment_id` and `amount` of payments (any status) whose amount is greater than **every completed** payment with a payment_date in **January 2024**.",
    tables: ['payments'],
    expectedColumns: ['payment_id', 'amount'],
    orderMatters: false,
    hints: ['The subquery: completed payments dated January 2024.', 'Use `> ALL`.', 'Check: the subquery must not be empty, or ALL is true for every row.'],
    solution: `SELECT payment_id,
       amount
FROM payments
WHERE amount > ALL (SELECT amount
                    FROM payments
                    WHERE payment_status = 'completed'
                      AND payment_date >= '2024-01-01'
                      AND payment_date <  '2024-02-01');`,
    explanation: 'The largest completed January 2024 payment sets the bar; 15 payments are larger.',
    pitfalls: ['Forgetting the status filter raises the bar if a large pending or refunded payment happened in January.', 'A typo in the date range that makes the subquery empty returns all 850 payments.'],
    expectedRowCount: 15,
    wrongAnswers: [
      { sql: `SELECT payment_id, amount FROM payments WHERE amount > ALL (SELECT amount FROM payments WHERE payment_status = 'completed' AND payment_date >= '2024-01-31' AND payment_date < '2024-01-01');`, why: 'empty subquery makes ALL true' },
      { sql: `SELECT payment_id, amount FROM payments WHERE amount > ANY (SELECT amount FROM payments WHERE payment_status = 'completed' AND payment_date >= '2024-01-01' AND payment_date < '2024-02-01');`, why: 'ANY instead of ALL' },
    ],
  },
  // ---------------------------------------------------------------- 3.7
  {
    id: 'cs-ex-cheapest-per-category',
    lessonId: 'correlated-subqueries',
    title: 'Cheapest product of each category',
    difficulty: 'easy',
    topic: 'Correlated MIN per group',
    context: 'The “entry price” badge goes on the cheapest product of each category.',
    statement: 'Return `category_id`, `product_name` and `unit_price` of the cheapest product(s) in each category.',
    tables: ['products'],
    expectedColumns: ['category_id', 'product_name', 'unit_price'],
    orderMatters: false,
    hints: ['Compare each product with the minimum of its own category.', '`WHERE p.unit_price = (SELECT MIN(p2.unit_price) FROM products p2 WHERE p2.category_id = p.category_id)`', 'Uncategorised products cannot match `= NULL`, which is fine here.'],
    solution: `SELECT p.category_id,
       p.product_name,
       p.unit_price
FROM products AS p
WHERE p.unit_price = (SELECT MIN(p2.unit_price)
                      FROM products AS p2
                      WHERE p2.category_id = p.category_id);`,
    explanation: 'One row per category that has products, 11 in total (no ties at the minimum in this data).',
    pitfalls: ['Without the correlation you get only the single cheapest product overall.'],
    expectedRowCount: 11,
    wrongAnswers: [
      { sql: `SELECT p.category_id, p.product_name, p.unit_price FROM products p WHERE p.unit_price = (SELECT MIN(unit_price) FROM products);`, why: 'not correlated' },
    ],
  },
  {
    id: 'cs-ex-india-above-own-avg',
    lessonId: 'correlated-subqueries',
    title: 'Above-average orders of Indian customers',
    difficulty: 'medium',
    topic: 'Correlated AVG per customer',
    context: 'The India team studies unusually large orders compared with each customer’s own habits.',
    statement:
      'For customers in **India**, return `order_id`, `customer_id` and `amount` of paid orders whose payment amount is greater than that **customer’s own average** payment amount (all payment statuses).',
    tables: ['orders', 'payments', 'customers'],
    expectedColumns: ['order_id', 'customer_id', 'amount'],
    orderMatters: false,
    hints: ['Outer query: orders + payments + customers (for the country).', 'Inner query: average payment of the same customer.', 'Correlate on `o2.customer_id = o.customer_id`.'],
    solution: `SELECT o.order_id,
       o.customer_id,
       p.amount
FROM orders AS o
JOIN payments AS p  ON p.order_id = o.order_id
JOIN customers AS c ON c.customer_id = o.customer_id
WHERE c.country = 'India'
  AND p.amount > (SELECT AVG(p2.amount)
                  FROM payments AS p2
                  JOIN orders AS o2 ON o2.order_id = p2.order_id
                  WHERE o2.customer_id = o.customer_id);`,
    explanation: 'For each order, the subquery computes that customer’s average payment. 13 orders are above their customer’s average.',
    pitfalls: ['Comparing with the average of all Indian customers answers a different question.'],
    expectedRowCount: 13,
    wrongAnswers: [
      { sql: `SELECT o.order_id, o.customer_id, p.amount FROM orders o JOIN payments p ON p.order_id = o.order_id JOIN customers c ON c.customer_id = o.customer_id WHERE c.country = 'India' AND p.amount > (SELECT AVG(p2.amount) FROM payments p2 JOIN orders o2 ON o2.order_id = p2.order_id JOIN customers c2 ON c2.customer_id = o2.customer_id WHERE c2.country = 'India');`, why: 'country average instead of customer average' },
    ],
  },
  {
    id: 'cs-ex-first-orders',
    lessonId: 'correlated-subqueries',
    title: 'First orders of UK corporate customers',
    difficulty: 'hard',
    topic: 'Correlated MIN on a key',
    context: 'Account managers in the UK want to see how each corporate relationship started.',
    statement:
      'For **Corporate** customers in the **United Kingdom**, return `customer_id`, `order_id` and `order_date` of their **first** order (the one with the smallest order_id).',
    tables: ['orders', 'customers'],
    expectedColumns: ['customer_id', 'order_id', 'order_date'],
    orderMatters: false,
    hints: ['Order ids increase with the order date, so the smallest id is the first order.', 'Correlated: `o.order_id = (SELECT MIN(o2.order_id) FROM orders o2 WHERE o2.customer_id = o.customer_id)`.', 'Filter country and segment on customers.'],
    solution: `SELECT o.customer_id,
       o.order_id,
       o.order_date
FROM orders AS o
JOIN customers AS c ON c.customer_id = o.customer_id
WHERE c.country = 'United Kingdom'
  AND c.customer_segment = 'Corporate'
  AND o.order_id = (SELECT MIN(o2.order_id)
                    FROM orders AS o2
                    WHERE o2.customer_id = o.customer_id);`,
    explanation: 'Using the unique order_id avoids ties that a date comparison could create. Only two UK corporate customers have ordered.',
    pitfalls: ['`MIN(order_date)` with `GROUP BY customer_id` gives the date but not the matching order id.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `SELECT o.customer_id, MIN(o.order_id) AS order_id, MAX(o.order_date) AS order_date FROM orders o JOIN customers c ON c.customer_id = o.customer_id WHERE c.country = 'United Kingdom' AND c.customer_segment = 'Corporate' GROUP BY o.customer_id;`, why: 'mixes the first id with the latest date' },
    ],
  },
  // ---------------------------------------------------------------- 3.8
  {
    id: 'na-ex-second-laptop-price',
    lessonId: 'nested-aggregate-subqueries',
    title: 'Second highest laptop price',
    difficulty: 'easy',
    topic: 'MAX below MAX',
    context: 'The laptop range has one flagship. Marketing wants the price of the next model down.',
    statement: 'Return one column `second_highest_price`: the second highest distinct price among laptops (category **1**).',
    tables: ['products'],
    expectedColumns: ['second_highest_price'],
    orderMatters: false,
    hints: ['The inner query finds the highest laptop price.', 'The outer query finds the highest laptop price below it.', 'Both queries need `category_id = 1`.'],
    solution: `SELECT MAX(unit_price) AS second_highest_price
FROM products
WHERE category_id = 1
  AND unit_price < (SELECT MAX(unit_price)
                    FROM products
                    WHERE category_id = 1);`,
    explanation: 'The flagship costs 2,199.99; the second highest laptop price is 1,899.99.',
    pitfalls: ['Forgetting the category in the subquery compares with the overall maximum (also a laptop here, by luck).'],
    expectedRowCount: 1,
    wrongAnswers: [
      { sql: `SELECT MAX(unit_price) AS second_highest_price FROM products WHERE category_id = 1;`, why: 'returns the highest price' },
    ],
  },
  {
    id: 'na-ex-largest-categories',
    lessonId: 'nested-aggregate-subqueries',
    title: 'The largest categories',
    difficulty: 'medium',
    topic: 'HAVING = MAX of counts (ties)',
    context: 'The site’s navigation highlights the category (or categories) with the most products.',
    statement: 'Return `category_name` and `product_count` for the category or categories with the **highest** number of products. Include ties.',
    tables: ['categories', 'products'],
    expectedColumns: ['category_name', 'product_count'],
    orderMatters: false,
    hints: ['Count products per category with GROUP BY.', 'The maximum count comes from a derived table of counts.', '`HAVING COUNT(*) = (SELECT MAX(cnt) FROM (SELECT COUNT(*) AS cnt FROM products GROUP BY category_id) t)`'],
    solution: `SELECT c.category_name,
       COUNT(*) AS product_count
FROM categories AS c
JOIN products AS p ON p.category_id = c.category_id
GROUP BY c.category_name
HAVING COUNT(*) = (SELECT MAX(cnt)
                   FROM (SELECT COUNT(*) AS cnt
                         FROM products
                         WHERE category_id IS NOT NULL
                         GROUP BY category_id) AS t);`,
    explanation: 'The maximum is 10 products, and two categories share it: Accessories and Audio.',
    pitfalls: ['`ORDER BY product_count DESC LIMIT 1` returns only one of the two tied categories.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `SELECT c.category_name, COUNT(*) AS product_count FROM categories c JOIN products p ON p.category_id = c.category_id GROUP BY c.category_name ORDER BY product_count DESC LIMIT 1;`, why: 'LIMIT 1 hides the tie' },
    ],
  },
  {
    id: 'na-ex-best-rep-2024',
    lessonId: 'nested-aggregate-subqueries',
    title: 'Top sales rep of 2024',
    difficulty: 'hard',
    topic: 'Aggregate compared with the maximum of aggregates',
    context: 'The “rep of the year” award goes to the rep(s) whose 2024 orders brought in the most completed payments.',
    statement:
      'Return `sales_rep` (first and last name) and `total_paid` (sum of **completed** payments for orders placed in **2024** that the rep handled) for the rep(s) with the highest total.',
    tables: ['employees', 'orders', 'payments'],
    expectedColumns: ['sales_rep', 'total_paid'],
    orderMatters: false,
    hints: [
      'Compute the total per rep with joins and GROUP BY.',
      'The highest total needs the same calculation in a derived table, then MAX.',
      'Compare in HAVING: `HAVING SUM(p.amount) = (SELECT MAX(total) FROM (...) t)`.',
    ],
    solution: `SELECT e.first_name || ' ' || e.last_name AS sales_rep,
       SUM(p.amount) AS total_paid
FROM employees AS e
JOIN orders AS o   ON o.sales_rep_id = e.employee_id
JOIN payments AS p ON p.order_id = o.order_id
WHERE p.payment_status = 'completed'
  AND o.order_date >= '2024-01-01'
  AND o.order_date <  '2025-01-01'
GROUP BY e.employee_id, e.first_name, e.last_name
HAVING SUM(p.amount) = (
    SELECT MAX(total)
    FROM (SELECT SUM(p2.amount) AS total
          FROM orders AS o2
          JOIN payments AS p2 ON p2.order_id = o2.order_id
          WHERE p2.payment_status = 'completed'
            AND o2.order_date >= '2024-01-01'
            AND o2.order_date <  '2025-01-01'
            AND o2.sales_rep_id IS NOT NULL
          GROUP BY o2.sales_rep_id) AS t);`,
    explanation: 'The inner derived table totals each rep; MAX picks the best total; HAVING keeps the matching rep. Aisha Khan wins with 58,563.53.',
    pitfalls: ['Forgetting `sales_rep_id IS NOT NULL` in the inner query lets web orders form a group (NULL) whose total is far larger than any rep’s.', 'Mismatched filters between the outer and inner query make the comparison fail silently.'],
    expectedRowCount: 1,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS sales_rep, SUM(p.amount) AS total_paid FROM employees e JOIN orders o ON o.sales_rep_id = e.employee_id JOIN payments p ON p.order_id = o.order_id WHERE p.payment_status = 'completed' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' GROUP BY e.employee_id, e.first_name, e.last_name HAVING SUM(p.amount) = (SELECT MAX(total) FROM (SELECT SUM(p2.amount) AS total FROM orders o2 JOIN payments p2 ON p2.order_id = o2.order_id WHERE p2.payment_status = 'completed' AND o2.order_date >= '2024-01-01' AND o2.order_date < '2025-01-01' GROUP BY o2.sales_rep_id) t);`, why: 'the NULL group (web orders) wins, so nobody matches' },
    ],
  },
  // ---------------------------------------------------------------- 3.9
  {
    id: 'jv-ex-uk-returners',
    lessonId: 'join-vs-subquery',
    title: 'UK customers with returns, no duplicates',
    difficulty: 'easy',
    topic: 'EXISTS instead of a duplicating join',
    context: 'A satisfaction survey goes once to every UK customer who has returned something.',
    statement: 'Return `customer_id` and `first_name` of customers in the **United Kingdom** with at least one return, each customer **once**.',
    tables: ['customers', 'orders', 'order_items', 'returns'],
    expectedColumns: ['customer_id', 'first_name'],
    orderMatters: false,
    hints: ['A join returns one row per return.', 'EXISTS (or IN, or SELECT DISTINCT) returns each customer once.', 'Duplicates count as wrong rows for the checker.'],
    solution: `SELECT c.customer_id,
       c.first_name
FROM customers AS c
WHERE c.country = 'United Kingdom'
  AND EXISTS (SELECT 1
              FROM orders AS o
              JOIN order_items AS oi ON oi.order_id = o.order_id
              JOIN returns AS r      ON r.order_item_id = oi.order_item_id
              WHERE o.customer_id = c.customer_id);`,
    explanation: '11 UK customers have at least one return.',
    pitfalls: ['A plain join returns a customer once per returned line, which the checker reports as unexpected extra rows.'],
    expectedRowCount: 11,
    wrongAnswers: [
      { sql: `SELECT c.customer_id, c.first_name FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id JOIN returns r ON r.order_item_id = oi.order_item_id WHERE c.country = 'United Kingdom';`, why: 'duplicates customers with several returns' },
    ],
  },
  {
    id: 'jv-ex-canada-vs-own-avg',
    lessonId: 'join-vs-subquery',
    title: 'Show the average you compared with',
    difficulty: 'medium',
    topic: 'JOIN to a derived table',
    context: 'Canadian account managers want each large order next to the customer’s average, to judge how unusual it is.',
    statement:
      'For customers in **Canada**, return `order_id`, `customer_id`, `amount` and `customer_avg` (the customer’s average payment amount, rounded to 2 decimals) for orders whose payment amount is **above** that customer’s average.',
    tables: ['orders', 'payments', 'customers'],
    expectedColumns: ['order_id', 'customer_id', 'amount', 'customer_avg'],
    orderMatters: false,
    hints: ['The average must be shown as a column, so a WHERE subquery alone is not enough.', 'Build a derived table with one average per customer and join it.', 'Compare with the unrounded average, display the rounded one.'],
    solution: `SELECT o.order_id,
       o.customer_id,
       p.amount,
       ROUND(a.avg_amount, 2) AS customer_avg
FROM orders AS o
JOIN payments AS p  ON p.order_id = o.order_id
JOIN customers AS c ON c.customer_id = o.customer_id
JOIN (SELECT o2.customer_id, AVG(p2.amount) AS avg_amount
      FROM orders AS o2
      JOIN payments AS p2 ON p2.order_id = o2.order_id
      GROUP BY o2.customer_id) AS a
  ON a.customer_id = o.customer_id
WHERE c.country = 'Canada'
  AND p.amount > a.avg_amount;`,
    explanation: 'The derived table computes every customer’s average once and the join attaches it, so it can be both compared and displayed. 32 orders qualify.',
    pitfalls: ['A scalar subquery in SELECT plus another in WHERE also works but repeats the logic twice.'],
    expectedRowCount: 32,
    wrongAnswers: [
      { sql: `SELECT o.order_id, o.customer_id, p.amount, ROUND(a.avg_amount, 2) AS customer_avg FROM orders o JOIN payments p ON p.order_id = o.order_id JOIN customers c ON c.customer_id = o.customer_id CROSS JOIN (SELECT AVG(amount) AS avg_amount FROM payments) a WHERE c.country = 'Canada' AND p.amount > a.avg_amount;`, why: 'overall average instead of the customer’s' },
    ],
  },
  {
    id: 'jv-ex-not-sold-in-germany',
    lessonId: 'join-vs-subquery',
    title: 'Computers never bought in Germany',
    difficulty: 'hard',
    topic: 'NOT EXISTS vs a join',
    context: 'The German launch team looks for laptops and tablets that no German customer has ever bought.',
    statement: 'Return `product_name` of products in the **Laptops** or **Tablets** categories that were **never** ordered by a customer whose country is **Germany**.',
    tables: ['products', 'categories', 'order_items', 'orders', 'customers'],
    expectedColumns: ['product_name'],
    orderMatters: false,
    hints: [
      'This is an anti-join with conditions on two other tables.',
      'NOT EXISTS (order line of this product, in an order of a German customer).',
      'Products that were never ordered at all also qualify.',
    ],
    solution: `SELECT p.product_name
FROM products AS p
JOIN categories AS c ON c.category_id = p.category_id
WHERE c.category_name IN ('Laptops', 'Tablets')
  AND NOT EXISTS (SELECT 1
                  FROM order_items AS oi
                  JOIN orders AS o     ON o.order_id = oi.order_id
                  JOIN customers AS cu ON cu.customer_id = o.customer_id
                  WHERE oi.product_id = p.product_id
                    AND cu.country = 'Germany');`,
    explanation: 'All the conditions that describe a “German purchase” sit inside the subquery. Six products have none, including Kestrel Studio 16, which was never ordered anywhere.',
    pitfalls: [
      'A join with `WHERE cu.country <> \'Germany\'` returns products bought **outside** Germany, a completely different question.',
      'NOT IN over a join is fine here (no NULL product ids), but NOT EXISTS is easier to extend.',
    ],
    expectedRowCount: 6,
    wrongAnswers: [
      { sql: `SELECT DISTINCT p.product_name FROM products p JOIN categories c ON c.category_id = p.category_id JOIN order_items oi ON oi.product_id = p.product_id JOIN orders o ON o.order_id = oi.order_id JOIN customers cu ON cu.customer_id = o.customer_id WHERE c.category_name IN ('Laptops', 'Tablets') AND cu.country <> 'Germany';`, why: 'products bought outside Germany' },
    ],
  },
]
