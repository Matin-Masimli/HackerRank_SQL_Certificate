import type { Exercise } from '../types'

export const joinsExercises: Exercise[] = [
  // ---------------------------------------------------------------- 1.1
  {
    id: 'jf-ex-audio-catalogue',
    lessonId: 'join-fundamentals',
    title: 'Audio catalogue with category names',
    difficulty: 'easy',
    topic: 'Basic join with aliases',
    context: 'The web team is building an “Audio” landing page and needs every product in that category with the category name spelled out.',
    statement: 'Return `product_name`, `category_name` and `unit_price` for every product in the **Audio** category.',
    tables: ['products', 'categories'],
    expectedColumns: ['product_name', 'category_name', 'unit_price'],
    orderMatters: false,
    hints: [
      'The category name lives in `categories`; products only store `category_id`.',
      'Join `products` to `categories` on the category id, then filter on the category name.',
      "`... JOIN categories c ON c.category_id = p.category_id WHERE c.category_name = 'Audio'`",
    ],
    solution: `SELECT p.product_name,
       c.category_name,
       p.unit_price
FROM products AS p
JOIN categories AS c
  ON c.category_id = p.category_id
WHERE c.category_name = 'Audio';`,
    explanation: 'Each product matches exactly one category row through the foreign key `products.category_id`. Filtering on the name keeps the 10 Audio products.',
    pitfalls: [
      'Joining `c.category_id = p.product_id` runs without error but matches products to random categories.',
      'Hard-coding `p.category_id = 4` gives the right rows here, but filtering by name is clearer and survives id changes.',
    ],
    expectedRowCount: 10,
    wrongAnswers: [
      { sql: `SELECT p.product_name, c.category_name, p.unit_price FROM products p JOIN categories c ON c.category_id = p.product_id WHERE c.category_name = 'Audio';`, why: 'joins on the wrong column' },
      { sql: `SELECT p.product_name, p.unit_price FROM products p JOIN categories c ON c.category_id = p.category_id WHERE c.category_name = 'Audio';`, why: 'missing the category_name column' },
    ],
  },
  {
    id: 'jf-ex-order-4-lines',
    lessonId: 'join-fundamentals',
    title: 'What was actually charged on order 4',
    difficulty: 'medium',
    topic: 'Choosing the right column after a join',
    context: 'A customer disputes the prices on order 4. Support must see the price that was charged on the order, not today’s list price.',
    statement: 'For order **4**, return `product_name`, `quantity` and `unit_price`, where `unit_price` is the price **charged on the order**.',
    tables: ['order_items', 'products'],
    expectedColumns: ['product_name', 'quantity', 'unit_price'],
    orderMatters: false,
    hints: [
      'Both `order_items` and `products` have a column called `unit_price`. Which one describes the order?',
      'Start from `order_items` (one row per product in the order) and join `products` only for the name.',
      'Select `oi.unit_price`, not `p.unit_price`.',
    ],
    solution: `SELECT p.product_name,
       oi.quantity,
       oi.unit_price
FROM order_items AS oi
JOIN products AS p
  ON p.product_id = oi.product_id
WHERE oi.order_id = 4;`,
    explanation: '`order_items.unit_price` stores the price at the time of the order. Order 4 was placed in 2023, when two of its products were about 5% cheaper than today.',
    pitfalls: [
      '`p.unit_price` is today’s list price: for order 4 it differs on two of the three lines.',
      'An unqualified `unit_price` is ambiguous and raises an error, which is a useful warning here.',
    ],
    expectedRowCount: 3,
    wrongAnswers: [
      { sql: `SELECT p.product_name, oi.quantity, p.unit_price FROM order_items oi JOIN products p ON p.product_id = oi.product_id WHERE oi.order_id = 4;`, why: 'uses the current list price' },
    ],
  },
  {
    id: 'jf-ex-big-march-payments',
    lessonId: 'join-fundamentals',
    title: 'Large payments in March 2024',
    difficulty: 'hard',
    topic: 'Three tables, aliases and ordering',
    context: 'Finance reviews unusually large payments each month. For March 2024 they want the orders paid with more than 1,000.',
    statement:
      'For orders placed in **March 2024** whose payment `amount` is **greater than 1000**, return `order_id`, `customer_name` (first and last name separated by one space), `payment_method` and `amount`.',
    tables: ['orders', 'customers', 'payments'],
    expectedColumns: ['order_id', 'customer_name', 'payment_method', 'amount'],
    orderMatters: true,
    orderNote: 'highest `amount` first.',
    hints: [
      'You need three tables: the date is in `orders`, the name in `customers`, the amount in `payments`.',
      "Filter March with `o.order_date >= '2024-03-01' AND o.order_date < '2024-04-01'`.",
      "Build the name with `c.first_name || ' ' || c.last_name AS customer_name` and sort with `ORDER BY p.amount DESC`.",
    ],
    solution: `SELECT o.order_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       p.payment_method,
       p.amount
FROM orders AS o
JOIN customers AS c ON c.customer_id = o.customer_id
JOIN payments AS p  ON p.order_id = o.order_id
WHERE o.order_date >= '2024-03-01'
  AND o.order_date <  '2024-04-01'
  AND p.amount > 1000
ORDER BY p.amount DESC;`,
    explanation:
      'Orders link to customers (many-to-one) and to payments (one-to-one), so each qualifying order appears once. A half-open date range (>= first day, < first day of next month) is the safest way to select a whole month.',
    pitfalls: [
      "`BETWEEN '2024-03-01' AND '2024-03-31'` also works for DATE columns, but breaks if the column ever becomes a timestamp.",
      'Forgetting `DESC` returns the right rows in the wrong order.',
    ],
    expectedRowCount: 13,
    wrongAnswers: [
      { sql: `SELECT o.order_id, c.first_name || ' ' || c.last_name AS customer_name, p.payment_method, p.amount FROM orders o JOIN customers c ON c.customer_id = o.customer_id JOIN payments p ON p.order_id = o.order_id WHERE o.order_date >= '2024-03-01' AND o.order_date < '2024-04-01' AND p.amount > 1000 ORDER BY p.amount;`, why: 'ascending order' },
      { sql: `SELECT o.order_id, c.first_name || ' ' || c.last_name AS customer_name, p.payment_method, p.amount FROM orders o JOIN customers c ON c.customer_id = o.customer_id JOIN payments p ON p.order_id = o.order_id WHERE o.order_date >= '2024-03-01' AND p.amount > 1000 ORDER BY p.amount DESC;`, why: 'no end date' },
    ],
  },
  // ---------------------------------------------------------------- 1.2
  {
    id: 'ij-ex-discontinued',
    lessonId: 'inner-join',
    title: 'Discontinued products and their category',
    difficulty: 'easy',
    topic: 'INNER JOIN',
    context: 'The catalogue team is cleaning up categories. They need the discontinued products that still belong to a category.',
    statement: 'Return `product_name` and `category_name` for every **discontinued** product that has a category.',
    tables: ['products', 'categories'],
    expectedColumns: ['product_name', 'category_name'],
    orderMatters: false,
    hints: [
      '`products.discontinued` is a boolean column.',
      'An inner join automatically drops products whose `category_id` is NULL.',
      'Join products to categories and filter `WHERE p.discontinued`.',
    ],
    solution: `SELECT p.product_name,
       c.category_name
FROM products AS p
INNER JOIN categories AS c
  ON c.category_id = p.category_id
WHERE p.discontinued = TRUE;`,
    explanation: 'There are 8 discontinued products, but one of them (Refurbished Phone Bundle) has no category, so the inner join returns 7 rows, exactly what was asked.',
    pitfalls: ['A LEFT JOIN keeps the uncategorised product with a NULL category name, which the task excludes.'],
    expectedRowCount: 7,
    wrongAnswers: [
      { sql: `SELECT p.product_name, c.category_name FROM products p LEFT JOIN categories c ON c.category_id = p.category_id WHERE p.discontinued;`, why: 'keeps the product without a category' },
    ],
  },
  {
    id: 'ij-ex-aisha-june',
    lessonId: 'inner-join',
    title: 'Orders handled by Aisha Khan in June 2024',
    difficulty: 'medium',
    topic: 'INNER JOIN with filters on both tables',
    context: 'Aisha Khan’s manager is preparing her mid-year review and wants every order she handled in June 2024.',
    statement: 'Return `order_id`, `order_date` and `order_status` of the orders handled by the sales rep **Aisha Khan** in **June 2024**.',
    tables: ['orders', 'employees'],
    expectedColumns: ['order_id', 'order_date', 'order_status'],
    orderMatters: false,
    hints: [
      '`orders.sales_rep_id` points to `employees.employee_id`.',
      'Filter on the employee’s first and last name, not on an id you looked up by hand.',
      "Use a half-open range: `o.order_date >= '2024-06-01' AND o.order_date < '2024-07-01'`.",
    ],
    solution: `SELECT o.order_id,
       o.order_date,
       o.order_status
FROM orders AS o
JOIN employees AS e
  ON e.employee_id = o.sales_rep_id
WHERE e.first_name = 'Aisha'
  AND e.last_name  = 'Khan'
  AND o.order_date >= '2024-06-01'
  AND o.order_date <  '2024-07-01';`,
    explanation: 'The inner join keeps only orders that have a rep; the name filter keeps Aisha’s, and the date range keeps June. Her cancelled order is still an order she handled, so it stays.',
    pitfalls: ['Joining `e.employee_id = o.customer_id` matches employees to customers with the same number: a silent wrong answer.'],
    expectedRowCount: 6,
    wrongAnswers: [
      { sql: `SELECT o.order_id, o.order_date, o.order_status FROM orders o JOIN employees e ON e.employee_id = o.customer_id WHERE e.first_name = 'Aisha' AND e.last_name = 'Khan' AND o.order_date >= '2024-06-01' AND o.order_date < '2024-07-01';`, why: 'wrong join column' },
      { sql: `SELECT o.order_id, o.order_date, o.order_status FROM orders o JOIN employees e ON e.employee_id = o.sales_rep_id WHERE e.first_name = 'Aisha' AND e.last_name = 'Khan' AND o.order_date >= '2024-06-01' AND o.order_date < '2024-07-01' AND o.order_status <> 'cancelled';`, why: 'drops the cancelled order' },
    ],
  },
  {
    id: 'ij-ex-wrong-item',
    lessonId: 'inner-join',
    title: 'Customers who received the wrong item',
    difficulty: 'hard',
    topic: 'INNER JOIN across a chain of tables',
    context: 'The warehouse wants to apologise to every customer who returned an item because the wrong item was sent.',
    statement: "For every return with the reason **'Wrong item sent'**, return `return_id`, `product_name` and the customer’s `email`.",
    tables: ['returns', 'order_items', 'products', 'orders', 'customers'],
    expectedColumns: ['return_id', 'product_name', 'email'],
    orderMatters: false,
    hints: [
      '`returns` only knows the `order_item_id`.',
      'Path: returns → order_items → products, and order_items → orders → customers.',
      'That is four joins. Every relationship on this path is many-to-one, so no row is duplicated.',
    ],
    solution: `SELECT r.return_id,
       p.product_name,
       c.email
FROM returns AS r
JOIN order_items AS oi ON oi.order_item_id = r.order_item_id
JOIN products AS p     ON p.product_id = oi.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
JOIN customers AS c    ON c.customer_id = o.customer_id
WHERE r.return_reason = 'Wrong item sent';`,
    explanation: 'Each return points to one order line, which points to one product and one order, which points to one customer. So each of the 14 matching returns yields exactly one row.',
    pitfalls: [
      'Joining customers directly on `oi.order_id = c.customer_id` skips the orders table and returns the wrong customers.',
      "Text comparison is case-sensitive: 'wrong item sent' matches nothing.",
    ],
    expectedRowCount: 14,
    wrongAnswers: [
      { sql: `SELECT r.return_id, p.product_name, c.email FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id JOIN products p ON p.product_id = oi.product_id JOIN customers c ON c.customer_id = oi.order_id WHERE r.return_reason = 'Wrong item sent';`, why: 'skips the orders table' },
    ],
  },
  // ---------------------------------------------------------------- 1.3
  {
    id: 'lj-ex-never-ordered',
    lessonId: 'left-join',
    title: 'Products nobody has ordered',
    difficulty: 'easy',
    topic: 'Anti-join with LEFT JOIN',
    context: 'Purchasing wants to stop restocking products that have never sold.',
    statement: 'Return `product_id` and `product_name` of every product that appears in **no** order line.',
    tables: ['products', 'order_items'],
    expectedColumns: ['product_id', 'product_name'],
    orderMatters: false,
    hints: [
      'Keep every product, then look for those with no matching order line.',
      'LEFT JOIN `order_items` and test a column that is never NULL in a real match.',
      '`WHERE oi.order_item_id IS NULL`',
    ],
    solution: `SELECT p.product_id,
       p.product_name
FROM products AS p
LEFT JOIN order_items AS oi
  ON oi.product_id = p.product_id
WHERE oi.order_item_id IS NULL;`,
    explanation: 'Products with sales get one row per order line; products without sales get one row with NULL line columns. Keeping the NULL rows leaves the 8 unsold products.',
    pitfalls: [
      'An INNER JOIN can never return unmatched products, so it returns no rows for this test.',
      '`= NULL` is never true; use `IS NULL`.',
    ],
    expectedRowCount: 8,
    wrongAnswers: [
      { sql: `SELECT p.product_id, p.product_name FROM products p JOIN order_items oi ON oi.product_id = p.product_id WHERE oi.order_item_id IS NULL;`, why: 'inner join returns nothing' },
      { sql: `SELECT DISTINCT p.product_id, p.product_name FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id;`, why: 'no anti-join filter' },
    ],
  },
  {
    id: 'lj-ex-departments-staff',
    lessonId: 'left-join',
    title: 'Every department and its staff',
    difficulty: 'medium',
    topic: 'LEFT JOIN keeps empty parents',
    context: 'HR is printing an organisation chart. Every department must be on it, even those that are still empty.',
    statement:
      "Return `department_name` and `employee_name` (first and last name separated by a space) for every department. Departments without employees appear once with `employee_name` NULL. Employees without a department are **not** needed.",
    tables: ['departments', 'employees'],
    expectedColumns: ['department_name', 'employee_name'],
    orderMatters: false,
    hints: [
      'Which table must keep all its rows? Put it first.',
      '`departments LEFT JOIN employees` keeps empty departments.',
      "Concatenate with `e.first_name || ' ' || e.last_name`; with NULL parts the result is NULL, which is what we want for empty departments.",
    ],
    solution: `SELECT d.department_name,
       e.first_name || ' ' || e.last_name AS employee_name
FROM departments AS d
LEFT JOIN employees AS e
  ON e.department_id = d.department_id;`,
    explanation: '23 employees belong to a department, and 2 departments have nobody, so the result has 23 + 2 = 25 rows.',
    pitfalls: [
      '`employees LEFT JOIN departments` keeps the contractor without a department but loses the empty departments.',
      'An INNER JOIN returns only the 23 matched rows.',
    ],
    expectedRowCount: 25,
    wrongAnswers: [
      { sql: `SELECT d.department_name, e.first_name || ' ' || e.last_name AS employee_name FROM departments d JOIN employees e ON e.department_id = d.department_id;`, why: 'inner join drops empty departments' },
      { sql: `SELECT d.department_name, e.first_name || ' ' || e.last_name AS employee_name FROM employees e LEFT JOIN departments d ON d.department_id = e.department_id;`, why: 'keeps employees instead of departments' },
    ],
  },
  {
    id: 'lj-ex-late-december',
    lessonId: 'left-join',
    title: 'Payment check for the last week of 2024',
    difficulty: 'hard',
    topic: 'LEFT JOIN with a label for missing rows',
    context: 'Before closing the year, finance checks every order placed from 24 December 2024 onwards and needs to see clearly which ones have no payment at all.',
    statement:
      "For every order placed on or after **2024-12-24**, return `order_id`, the customer’s `last_name` and `payment_status`. When an order has no payment row, show the text **'no payment'** as its payment_status.",
    tables: ['orders', 'customers', 'payments'],
    expectedColumns: ['order_id', 'last_name', 'payment_status'],
    orderMatters: true,
    orderNote: 'by `order_id` ascending.',
    hints: [
      'Every order has a customer, but not every order has a payment.',
      'Inner join customers, LEFT JOIN payments.',
      "`COALESCE(p.payment_status, 'no payment') AS payment_status`",
    ],
    solution: `SELECT o.order_id,
       c.last_name,
       COALESCE(p.payment_status, 'no payment') AS payment_status
FROM orders AS o
JOIN customers AS c      ON c.customer_id = o.customer_id
LEFT JOIN payments AS p  ON p.order_id = o.order_id
WHERE o.order_date >= '2024-12-24'
ORDER BY o.order_id;`,
    explanation:
      'The LEFT JOIN keeps unpaid orders with a NULL payment status, and COALESCE replaces that NULL with the label. Customers can be inner joined because every order has a customer.',
    pitfalls: [
      'An inner join to payments silently drops the unpaid orders, which are exactly the ones finance is looking for.',
      'Without COALESCE the unpaid rows show NULL instead of the requested label.',
    ],
    expectedRowCount: 18,
    wrongAnswers: [
      { sql: `SELECT o.order_id, c.last_name, p.payment_status FROM orders o JOIN customers c ON c.customer_id = o.customer_id JOIN payments p ON p.order_id = o.order_id WHERE o.order_date >= '2024-12-24' ORDER BY o.order_id;`, why: 'inner join drops unpaid orders' },
      { sql: `SELECT o.order_id, c.last_name, p.payment_status FROM orders o JOIN customers c ON c.customer_id = o.customer_id LEFT JOIN payments p ON p.order_id = o.order_id WHERE o.order_date >= '2024-12-24' ORDER BY o.order_id;`, why: 'NULL instead of the label' },
    ],
  },
  // ---------------------------------------------------------------- 1.4
  {
    id: 'rf-ex-right-categories',
    lessonId: 'right-full-joins',
    title: 'Networking and Gift Cards range',
    difficulty: 'easy',
    topic: 'RIGHT JOIN',
    context: 'Merchandising is planning two shelves: Networking and Gift Cards. Empty categories must still be listed.',
    statement:
      "Using `products` as the first table, return `category_name` and `product_name` for the categories **Networking** and **Gift Cards**, keeping a category even when it has no products (product_name NULL).",
    tables: ['products', 'categories'],
    expectedColumns: ['category_name', 'product_name'],
    orderMatters: false,
    hints: [
      'With products first, the categories table is on the right.',
      'Which join keeps all rows of the right table?',
      '`FROM products p RIGHT JOIN categories c ON c.category_id = p.category_id WHERE c.category_name IN (...)`',
    ],
    solution: `SELECT c.category_name,
       p.product_name
FROM products AS p
RIGHT JOIN categories AS c
  ON c.category_id = p.category_id
WHERE c.category_name IN ('Networking', 'Gift Cards');`,
    explanation: 'RIGHT JOIN keeps every category. Networking has 8 products; Gift Cards has none and appears once with NULL: 9 rows. `categories LEFT JOIN products` would give the same rows.',
    pitfalls: ['An inner join loses Gift Cards.', 'A filter on `p.` columns in WHERE would also lose it.'],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `SELECT c.category_name, p.product_name FROM products p JOIN categories c ON c.category_id = p.category_id WHERE c.category_name IN ('Networking', 'Gift Cards');`, why: 'inner join loses Gift Cards' },
    ],
  },
  {
    id: 'rf-ex-all-staff-departments',
    lessonId: 'right-full-joins',
    title: 'Everyone and every department',
    difficulty: 'medium',
    topic: 'FULL OUTER JOIN',
    context: 'An auditor wants one list that contains every employee **and** every department, matched where possible.',
    statement:
      "Return `employee_name` (first and last name with a space) and `department_name`. Include employees without a department and departments without employees.",
    tables: ['employees', 'departments'],
    expectedColumns: ['employee_name', 'department_name'],
    orderMatters: false,
    hints: [
      'Neither side may lose rows.',
      'That is a FULL OUTER JOIN.',
      '`FROM employees e FULL OUTER JOIN departments d ON d.department_id = e.department_id`',
    ],
    solution: `SELECT e.first_name || ' ' || e.last_name AS employee_name,
       d.department_name
FROM employees AS e
FULL OUTER JOIN departments AS d
  ON d.department_id = e.department_id;`,
    explanation: '23 matched employees + 1 employee without a department + 2 departments without employees = 26 rows.',
    pitfalls: ['A LEFT JOIN from employees returns 24 rows (no empty departments).', 'A LEFT JOIN from departments returns 25 rows (no contractor).'],
    expectedRowCount: 26,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS employee_name, d.department_name FROM employees e LEFT JOIN departments d ON d.department_id = e.department_id;`, why: 'misses empty departments' },
      { sql: `SELECT e.first_name || ' ' || e.last_name AS employee_name, d.department_name FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id;`, why: 'misses the contractor' },
    ],
  },
  {
    id: 'rf-ex-catalogue-issues',
    lessonId: 'right-full-joins',
    title: 'Catalogue issue report',
    difficulty: 'hard',
    topic: 'FULL OUTER JOIN + CASE',
    context: 'Before a migration, the data team needs a single report of every catalogue inconsistency, with a readable label.',
    statement:
      "Return `category_name`, `product_name` and `issue` for every category without products and every product without a category. `issue` is **'category without products'** or **'product without category'**.",
    tables: ['categories', 'products'],
    expectedColumns: ['category_name', 'product_name', 'issue'],
    orderMatters: false,
    hints: [
      'Mismatches on both sides → FULL OUTER JOIN.',
      'Keep only rows where one side’s key is NULL.',
      "Label with `CASE WHEN p.product_id IS NULL THEN 'category without products' ELSE 'product without category' END`.",
    ],
    solution: `SELECT c.category_name,
       p.product_name,
       CASE WHEN p.product_id IS NULL THEN 'category without products'
            ELSE 'product without category'
       END AS issue
FROM categories AS c
FULL OUTER JOIN products AS p
  ON p.category_id = c.category_id
WHERE c.category_id IS NULL
   OR p.product_id IS NULL;`,
    explanation: 'The FULL JOIN surfaces both kinds of mismatch; the CASE expression checks which side is missing to choose the label. Result: Gift Cards plus the two uncategorised products.',
    pitfalls: ['A LEFT JOIN from categories finds only the empty category.', 'Testing `c.category_name IS NULL` works here, but testing the primary key is the reliable habit.'],
    expectedRowCount: 3,
    wrongAnswers: [
      { sql: `SELECT c.category_name, p.product_name, 'category without products' AS issue FROM categories c LEFT JOIN products p ON p.category_id = c.category_id WHERE p.product_id IS NULL;`, why: 'only one side' },
      { sql: `SELECT c.category_name, p.product_name, CASE WHEN p.product_id IS NULL THEN 'product without category' ELSE 'category without products' END AS issue FROM categories c FULL JOIN products p ON p.category_id = c.category_id WHERE c.category_id IS NULL OR p.product_id IS NULL;`, why: 'labels swapped' },
    ],
  },
  // ---------------------------------------------------------------- 1.5
  {
    id: 'sj-ex-support',
    lessonId: 'self-join',
    title: 'Customer Support reporting lines',
    difficulty: 'easy',
    topic: 'SELF JOIN',
    context: 'The new Customer Support lead wants to know who reports to whom in the team.',
    statement: 'For every employee in the **Customer Support** department, return `employee_name` and `manager_name` (both as first name, space, last name).',
    tables: ['employees', 'departments'],
    expectedColumns: ['employee_name', 'manager_name'],
    orderMatters: false,
    hints: [
      'The manager is another row of `employees`.',
      'Use two aliases: `e` for the employee and `m` for the manager, `ON m.employee_id = e.manager_id`.',
      "Filter with the department name via `departments`, or check which `department_id` Customer Support has.",
    ],
    solution: `SELECT e.first_name || ' ' || e.last_name AS employee_name,
       m.first_name || ' ' || m.last_name AS manager_name
FROM employees AS e
JOIN employees AS m   ON m.employee_id = e.manager_id
JOIN departments AS d ON d.department_id = e.department_id
WHERE d.department_name = 'Customer Support';`,
    explanation: 'Customer Support has three people. Rachel Adams reports to Tomas Berg (Operations director); Ben Torres and Chloe Nguyen report to Rachel.',
    pitfalls: ['`ON m.manager_id = e.employee_id` finds subordinates instead of managers.'],
    expectedRowCount: 3,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS employee_name, m.first_name || ' ' || m.last_name AS manager_name FROM employees e JOIN employees m ON m.manager_id = e.employee_id JOIN departments d ON d.department_id = e.department_id WHERE d.department_name = 'Customer Support';`, why: 'reversed hierarchy' },
    ],
  },
  {
    id: 'sj-ex-direct-reports',
    lessonId: 'self-join',
    title: 'Team sizes',
    difficulty: 'medium',
    topic: 'SELF JOIN + GROUP BY',
    context: 'HR wants to know how many people report directly to each manager.',
    statement: 'Return `manager_name` (first and last name) and `direct_reports` (number of employees whose manager is that person) for every employee who manages at least one person.',
    tables: ['employees'],
    expectedColumns: ['manager_name', 'direct_reports'],
    orderMatters: false,
    hints: [
      'Join the employees table to itself: one copy as the manager, one as the report.',
      'Group by the manager.',
      "`FROM employees m JOIN employees e ON e.manager_id = m.employee_id GROUP BY m.employee_id, m.first_name, m.last_name`",
    ],
    solution: `SELECT m.first_name || ' ' || m.last_name AS manager_name,
       COUNT(*) AS direct_reports
FROM employees AS m
JOIN employees AS e
  ON e.manager_id = m.employee_id
GROUP BY m.employee_id, m.first_name, m.last_name;`,
    explanation: 'Each joined row is one (manager, report) pair. Grouping by the manager and counting gives the team size. An inner join keeps only people who manage someone: 8 managers.',
    pitfalls: [
      'Grouping by the employee copy (`e`) instead of the manager counts managers per employee (always 1).',
      'A LEFT JOIN from managers with COUNT(*) gives every employee at least 1.',
    ],
    expectedRowCount: 8,
    wrongAnswers: [
      { sql: `SELECT m.first_name || ' ' || m.last_name AS manager_name, COUNT(*) AS direct_reports FROM employees m LEFT JOIN employees e ON e.manager_id = m.employee_id GROUP BY m.employee_id, m.first_name, m.last_name;`, why: 'includes non-managers' },
      { sql: `SELECT e.first_name || ' ' || e.last_name AS manager_name, COUNT(*) AS direct_reports FROM employees m JOIN employees e ON e.manager_id = m.employee_id GROUP BY e.employee_id, e.first_name, e.last_name;`, why: 'groups by the wrong copy' },
    ],
  },
  {
    id: 'sj-ex-skip-level',
    lessonId: 'self-join',
    title: 'Full reporting chain for everyone',
    difficulty: 'hard',
    topic: 'Multi-level SELF JOIN with LEFT JOIN',
    context: 'For a new org-chart tool, HR needs every employee with their manager and their manager’s manager, leaving blanks at the top of the hierarchy.',
    statement:
      'Return `employee_id`, `employee_name`, `manager_name` and `skip_level_manager` for **all 24** employees. Names are first name, space, last name; use NULL where a level does not exist.',
    tables: ['employees'],
    expectedColumns: ['employee_id', 'employee_name', 'manager_name', 'skip_level_manager'],
    orderMatters: false,
    hints: [
      'You need the table three times.',
      'The CEO has no manager and the directors have no skip-level manager. Which join keeps them?',
      'Use two LEFT JOINs: `e → m` on `m.employee_id = e.manager_id`, then `m → s` on `s.employee_id = m.manager_id`.',
    ],
    solution: `SELECT e.employee_id,
       e.first_name || ' ' || e.last_name AS employee_name,
       m.first_name || ' ' || m.last_name AS manager_name,
       s.first_name || ' ' || s.last_name AS skip_level_manager
FROM employees AS e
LEFT JOIN employees AS m ON m.employee_id = e.manager_id
LEFT JOIN employees AS s ON s.employee_id = m.manager_id;`,
    explanation: 'LEFT JOINs keep every employee. The second join starts from `m`, so when there is no manager (the CEO) the skip-level is also NULL.',
    pitfalls: ['Inner joins keep only the 18 employees who have two levels above them.', 'Joining `s` on `e.manager_id` repeats the direct manager instead of going one level up.'],
    expectedRowCount: 24,
    wrongAnswers: [
      { sql: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS employee_name, m.first_name || ' ' || m.last_name AS manager_name, s.first_name || ' ' || s.last_name AS skip_level_manager FROM employees e JOIN employees m ON m.employee_id = e.manager_id JOIN employees s ON s.employee_id = m.manager_id;`, why: 'inner joins drop the top levels' },
      { sql: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS employee_name, m.first_name || ' ' || m.last_name AS manager_name, s.first_name || ' ' || s.last_name AS skip_level_manager FROM employees e LEFT JOIN employees m ON m.employee_id = e.manager_id LEFT JOIN employees s ON s.employee_id = e.manager_id;`, why: 'skip-level joined on the wrong column' },
    ],
  },
  // ---------------------------------------------------------------- 1.6
  {
    id: 'cj-ex-shipping-matrix',
    lessonId: 'cross-join',
    title: 'Shipping options for every category',
    difficulty: 'easy',
    topic: 'CROSS JOIN with VALUES',
    context: 'Logistics is defining shipping rules. They need a template with every category combined with each shipping option.',
    statement: "Return `category_name` and `shipping_option` for every combination of category and the two options **'Standard'** and **'Express'**.",
    tables: ['categories'],
    expectedColumns: ['category_name', 'shipping_option'],
    orderMatters: false,
    hints: [
      'The shipping options are not stored in a table; create them inline.',
      "`(VALUES ('Standard'), ('Express')) AS s(shipping_option)`",
      'Every category with every option → CROSS JOIN.',
    ],
    solution: `SELECT c.category_name,
       s.shipping_option
FROM categories AS c
CROSS JOIN (VALUES ('Standard'), ('Express')) AS s(shipping_option);`,
    explanation: '12 categories × 2 options = 24 rows. The VALUES list acts as a tiny two-row table.',
    pitfalls: ['Joining to products first would drop Gift Cards and repeat categories once per product.'],
    expectedRowCount: 24,
    wrongAnswers: [
      { sql: `SELECT c.category_name, 'Standard' AS shipping_option FROM categories c;`, why: 'only one option' },
    ],
  },
  {
    id: 'cj-ex-monitor-gap',
    lessonId: 'cross-join',
    title: 'Distance to the top monitor',
    difficulty: 'medium',
    topic: 'CROSS JOIN with a one-row subquery',
    context: 'The pricing team wants to see how much cheaper each monitor is than the most expensive monitor.',
    statement: 'For every product in the **Monitors** category, return `product_name`, `unit_price` and `below_top_price` = (highest monitor price − this product’s price).',
    tables: ['products', 'categories'],
    expectedColumns: ['product_name', 'unit_price', 'below_top_price'],
    orderMatters: false,
    hints: [
      'First compute the highest price among monitors only (a one-row result).',
      'Cross join that one-row result with the monitors.',
      'The maximum must be computed over Monitors, not over the whole catalogue.',
    ],
    solution: `SELECT p.product_name,
       p.unit_price,
       t.top_price - p.unit_price AS below_top_price
FROM products AS p
JOIN categories AS c ON c.category_id = p.category_id
CROSS JOIN (SELECT MAX(p2.unit_price) AS top_price
            FROM products AS p2
            JOIN categories AS c2 ON c2.category_id = p2.category_id
            WHERE c2.category_name = 'Monitors') AS t
WHERE c.category_name = 'Monitors';`,
    explanation: 'The subquery returns one row (the top monitor price, 1,299.99). Cross joining it adds that value to every monitor so the difference can be computed.',
    pitfalls: ['Using `MAX(unit_price)` over all products compares monitors with the most expensive laptop.'],
    expectedRowCount: 8,
    wrongAnswers: [
      { sql: `SELECT p.product_name, p.unit_price, t.top_price - p.unit_price AS below_top_price FROM products p JOIN categories c ON c.category_id = p.category_id CROSS JOIN (SELECT MAX(unit_price) AS top_price FROM products) t WHERE c.category_name = 'Monitors';`, why: 'maximum over the whole catalogue' },
    ],
  },
  {
    id: 'cj-ex-rep-month-grid',
    lessonId: 'cross-join',
    title: 'Sales rep activity grid for Q4 2024',
    difficulty: 'hard',
    topic: 'CROSS JOIN + LEFT JOIN + GROUP BY',
    context: 'The sales director wants a grid with every sales rep (employees 8 to 15) and every month of Q4 2024, showing 0 when a rep handled no orders.',
    statement:
      "Return `sales_rep` (first and last name), `month` (the first day of the month as a date: 2024-10-01, 2024-11-01, 2024-12-01) and `orders` (number of orders the rep handled that month) for employees **8 to 15**.",
    tables: ['employees', 'orders'],
    expectedColumns: ['sales_rep', 'month', 'orders'],
    orderMatters: false,
    hints: [
      "Build the grid first: employees × `(VALUES (DATE '2024-10-01'), (DATE '2024-11-01'), (DATE '2024-12-01')) AS m(month)`.",
      'LEFT JOIN orders on the rep **and** on the date falling inside that month (both in ON).',
      "`o.order_date >= m.month AND o.order_date < m.month + INTERVAL '1 month'`, then `COUNT(o.order_id)`.",
    ],
    solution: `SELECT e.first_name || ' ' || e.last_name AS sales_rep,
       m.month,
       COUNT(o.order_id) AS orders
FROM employees AS e
CROSS JOIN (VALUES (DATE '2024-10-01'),
                   (DATE '2024-11-01'),
                   (DATE '2024-12-01')) AS m(month)
LEFT JOIN orders AS o
  ON o.sales_rep_id = e.employee_id
 AND o.order_date >= m.month
 AND o.order_date <  m.month + INTERVAL '1 month'
WHERE e.employee_id BETWEEN 8 AND 15
GROUP BY e.employee_id, e.first_name, e.last_name, m.month;`,
    explanation: '8 reps × 3 months = 24 cells. The LEFT JOIN attaches the orders of that rep in that month; `COUNT(o.order_id)` returns 0 for empty cells, such as all three months of the new rep Hannah Weiss.',
    pitfalls: [
      'An inner join to orders removes every empty cell (Hannah Weiss disappears completely).',
      'Putting the date conditions in WHERE also removes the empty cells.',
      'COUNT(*) reports 1 for empty cells.',
    ],
    expectedRowCount: 24,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS sales_rep, m.month, COUNT(o.order_id) AS orders FROM employees e CROSS JOIN (VALUES (DATE '2024-10-01'), (DATE '2024-11-01'), (DATE '2024-12-01')) AS m(month) JOIN orders o ON o.sales_rep_id = e.employee_id AND o.order_date >= m.month AND o.order_date < m.month + INTERVAL '1 month' WHERE e.employee_id BETWEEN 8 AND 15 GROUP BY e.employee_id, e.first_name, e.last_name, m.month;`, why: 'inner join loses empty cells' },
      { sql: `SELECT e.first_name || ' ' || e.last_name AS sales_rep, m.month, COUNT(*) AS orders FROM employees e CROSS JOIN (VALUES (DATE '2024-10-01'), (DATE '2024-11-01'), (DATE '2024-12-01')) AS m(month) LEFT JOIN orders o ON o.sales_rep_id = e.employee_id AND o.order_date >= m.month AND o.order_date < m.month + INTERVAL '1 month' WHERE e.employee_id BETWEEN 8 AND 15 GROUP BY e.employee_id, e.first_name, e.last_name, m.month;`, why: 'COUNT(*) counts empty cells as 1' },
    ],
  },
  // ---------------------------------------------------------------- 1.7
  {
    id: 'mt-ex-order-2',
    lessonId: 'multi-table-joins',
    title: 'Order 2 by category',
    difficulty: 'easy',
    topic: 'Three-table join',
    context: 'A customer wants a breakdown of order 2 by product category for their expense report.',
    statement: 'For order **2**, return `product_name`, `category_name` and `quantity`.',
    tables: ['order_items', 'products', 'categories'],
    expectedColumns: ['product_name', 'category_name', 'quantity'],
    orderMatters: false,
    hints: ['order_items → products → categories.', 'Two joins, each using a table already in the query.', '`WHERE oi.order_id = 2`'],
    solution: `SELECT p.product_name,
       c.category_name,
       oi.quantity
FROM order_items AS oi
JOIN products AS p   ON p.product_id = oi.product_id
JOIN categories AS c ON c.category_id = p.category_id
WHERE oi.order_id = 2;`,
    explanation: 'Order 2 has two lines: a USB-C cable (Accessories) and a Lumen X1 Pro (Smartphones).',
    pitfalls: ['Joining categories on `oi.product_id` compares a product id with a category id.'],
    expectedRowCount: 2,
    wrongAnswers: [
      { sql: `SELECT p.product_name, c.category_name, oi.quantity FROM order_items oi JOIN products p ON p.product_id = oi.product_id JOIN categories c ON c.category_id = oi.product_id WHERE oi.order_id = 2;`, why: 'wrong join column for categories' },
    ],
  },
  {
    id: 'mt-ex-laptop-returns',
    lessonId: 'multi-table-joins',
    title: 'Returned laptops',
    difficulty: 'medium',
    topic: 'Five-table join',
    context: 'Laptop returns are expensive. The quality team wants to call every customer who returned a laptop.',
    statement:
      'For every return of a product in the **Laptops** category, return `return_id`, `product_name`, `return_reason` and `customer_name` (first and last name). Keep returns without a reason.',
    tables: ['returns', 'order_items', 'products', 'categories', 'orders', 'customers'],
    expectedColumns: ['return_id', 'product_name', 'return_reason', 'customer_name'],
    orderMatters: false,
    hints: [
      'Path to the category: returns → order_items → products → categories.',
      'Path to the customer: order_items → orders → customers.',
      'Do not filter on `return_reason`; NULL reasons must stay.',
    ],
    solution: `SELECT r.return_id,
       p.product_name,
       r.return_reason,
       c.first_name || ' ' || c.last_name AS customer_name
FROM returns AS r
JOIN order_items AS oi  ON oi.order_item_id = r.order_item_id
JOIN products AS p      ON p.product_id = oi.product_id
JOIN categories AS cat  ON cat.category_id = p.category_id
JOIN orders AS o        ON o.order_id = oi.order_id
JOIN customers AS c     ON c.customer_id = o.customer_id
WHERE cat.category_name = 'Laptops';`,
    explanation: 'Six tables, five joins, all many-to-one along the path, so each laptop return appears once: 7 returns, four of them without a reason.',
    pitfalls: ['Adding `AND r.return_reason IS NOT NULL` drops the returns where no reason was given.'],
    expectedRowCount: 7,
    wrongAnswers: [
      { sql: `SELECT r.return_id, p.product_name, r.return_reason, c.first_name || ' ' || c.last_name AS customer_name FROM returns r JOIN order_items oi ON oi.order_item_id = r.order_item_id JOIN products p ON p.product_id = oi.product_id JOIN categories cat ON cat.category_id = p.category_id JOIN orders o ON o.order_id = oi.order_id JOIN customers c ON c.customer_id = o.customer_id WHERE cat.category_name = 'Laptops' AND r.return_reason IS NOT NULL;`, why: 'drops returns without a reason' },
    ],
  },
  {
    id: 'mt-ex-abroad-reps',
    lessonId: 'multi-table-joins',
    title: 'Rep-handled orders shipped abroad',
    difficulty: 'hard',
    topic: 'Multiple join conditions across four tables',
    context: 'International shipping needs extra customs paperwork. The sales department wants to know which of its reps handled orders shipped outside the customer’s home country.',
    statement:
      "Return `order_id`, `customer_name`, `home_country`, `shipping_country` and `sales_rep` (first and last names) for every order (any date) that was **shipped to a different country than the customer’s country** and was handled by an employee of the **Sales** department.",
    tables: ['orders', 'customers', 'employees', 'departments'],
    expectedColumns: ['order_id', 'customer_name', 'home_country', 'shipping_country', 'sales_rep'],
    orderMatters: false,
    hints: [
      'Join customers with two conditions: the key and the country difference.',
      'Web orders have no rep. Should they appear?',
      "Join employees, then departments with `AND d.department_name = 'Sales'`.",
    ],
    solution: `SELECT o.order_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       c.country AS home_country,
       o.shipping_country,
       e.first_name || ' ' || e.last_name AS sales_rep
FROM orders AS o
JOIN customers AS c
  ON c.customer_id = o.customer_id
 AND c.country <> o.shipping_country
JOIN employees AS e
  ON e.employee_id = o.sales_rep_id
JOIN departments AS d
  ON d.department_id = e.department_id
 AND d.department_name = 'Sales';`,
    explanation: 'Every join is an inner join because every part is required: a customer abroad, a rep, and the rep’s department being Sales. 18 orders qualify.',
    pitfalls: ['A LEFT JOIN to employees keeps web orders with a NULL rep, which the task excludes.', 'Comparing `c.city` with `o.shipping_city` answers a different question.'],
    expectedRowCount: 18,
    wrongAnswers: [
      { sql: `SELECT o.order_id, c.first_name || ' ' || c.last_name AS customer_name, c.country AS home_country, o.shipping_country, e.first_name || ' ' || e.last_name AS sales_rep FROM orders o JOIN customers c ON c.customer_id = o.customer_id AND c.country <> o.shipping_country LEFT JOIN employees e ON e.employee_id = o.sales_rep_id;`, why: 'includes web orders' },
    ],
  },
  // ---------------------------------------------------------------- 1.8
  {
    id: 'ow-ex-new-hires',
    lessonId: 'on-vs-where',
    title: 'Recent hires by department',
    difficulty: 'easy',
    topic: 'Filter in ON',
    context: 'HR wants a list of all departments with any employee hired since 2023, so they can plan onboarding sessions.',
    statement:
      "Return `department_name` and `employee_name` (first and last name) for **every** department. Only attach employees hired on or after **2023-01-01**; departments without such an employee appear once with NULL.",
    tables: ['departments', 'employees'],
    expectedColumns: ['department_name', 'employee_name'],
    orderMatters: false,
    hints: [
      'Every department must appear → LEFT JOIN from departments.',
      'The hire-date filter limits which employees may match.',
      'Put the date condition in ON, not in WHERE.',
    ],
    solution: `SELECT d.department_name,
       e.first_name || ' ' || e.last_name AS employee_name
FROM departments AS d
LEFT JOIN employees AS e
  ON e.department_id = d.department_id
 AND e.hire_date >= '2023-01-01';`,
    explanation: 'Only Mia Rossi (Marketing) and Hannah Weiss (Sales) were hired since 2023 into a department. The other six departments appear with NULL: 8 rows.',
    pitfalls: ['With the date filter in WHERE, only the 2 matched rows remain.'],
    expectedRowCount: 8,
    wrongAnswers: [
      { sql: `SELECT d.department_name, e.first_name || ' ' || e.last_name AS employee_name FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id WHERE e.hire_date >= '2023-01-01';`, why: 'filter in WHERE' },
    ],
  },
  {
    id: 'ow-ex-brazil-2024',
    lessonId: 'on-vs-where',
    title: '2024 orders per Brazilian customer',
    difficulty: 'medium',
    topic: 'Counting with the filter in ON',
    context: 'The Brazilian partner wants to know how active each of our customers in Brazil was in 2024, including inactive ones.',
    statement: 'For every customer in **Brazil**, return `customer_id`, `customer_name` (first and last name) and `orders_2024` (orders placed in 2024, 0 if none).',
    tables: ['customers', 'orders'],
    expectedColumns: ['customer_id', 'customer_name', 'orders_2024'],
    orderMatters: false,
    hints: [
      'LEFT JOIN from customers, group by customer.',
      'The 2024 condition belongs in ON; the country condition in WHERE.',
      'Count `o.order_id`, not `*`.',
    ],
    solution: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name,
       COUNT(o.order_id) AS orders_2024
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.customer_id
 AND o.order_date >= '2024-01-01'
 AND o.order_date <  '2025-01-01'
WHERE c.country = 'Brazil'
GROUP BY c.customer_id, c.first_name, c.last_name;`,
    explanation: 'All 6 Brazilian customers are kept. Two of them (Lucas Wilson and Mark Allen) placed no order in 2024 and get 0.',
    pitfalls: ['With the date filter in WHERE, the two inactive customers disappear.', 'COUNT(*) gives them 1 instead of 0.'],
    expectedRowCount: 6,
    wrongAnswers: [
      { sql: `SELECT c.customer_id, c.first_name || ' ' || c.last_name AS customer_name, COUNT(o.order_id) AS orders_2024 FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE c.country = 'Brazil' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' GROUP BY c.customer_id, c.first_name, c.last_name;`, why: 'date filter in WHERE' },
      { sql: `SELECT c.customer_id, c.first_name || ' ' || c.last_name AS customer_name, COUNT(*) AS orders_2024 FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' WHERE c.country = 'Brazil' GROUP BY c.customer_id, c.first_name, c.last_name;`, why: 'COUNT(*)' },
    ],
  },
  {
    id: 'ow-ex-japan-delivered',
    lessonId: 'on-vs-where',
    title: 'Japanese customers: delivered 2024 orders and money received',
    difficulty: 'hard',
    topic: 'Two LEFT JOINs with filters in ON',
    context: 'The Tokyo office prepares customer-loyalty gifts and needs, for every customer in Japan, the delivered 2024 orders and the money actually received for them.',
    statement:
      "For every customer in **Japan**, return `customer_id`, `delivered_orders_2024` (orders with status 'delivered' placed in 2024) and `total_paid` (sum of **completed** payments for those orders, 0 when none).",
    tables: ['customers', 'orders', 'payments'],
    expectedColumns: ['customer_id', 'delivered_orders_2024', 'total_paid'],
    orderMatters: false,
    hints: [
      'All Japanese customers must appear, so every join after customers is a LEFT JOIN.',
      "Status and date filters go in the ON clause of orders; the 'completed' filter goes in the ON clause of payments.",
      'Use `COUNT(o.order_id)` and `COALESCE(SUM(p.amount), 0)`. Payments are one-to-one with orders, so there is no fan-out.',
    ],
    solution: `SELECT c.customer_id,
       COUNT(o.order_id) AS delivered_orders_2024,
       COALESCE(SUM(p.amount), 0) AS total_paid
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.customer_id
 AND o.order_status = 'delivered'
 AND o.order_date >= '2024-01-01'
 AND o.order_date <  '2025-01-01'
LEFT JOIN payments AS p
  ON p.order_id = o.order_id
 AND p.payment_status = 'completed'
WHERE c.country = 'Japan'
GROUP BY c.customer_id;`,
    explanation:
      'Each filter is placed on the table it restricts, inside that table’s ON clause, so no Japanese customer is lost. Customers without qualifying orders get 0 orders, and COALESCE turns their NULL sum into 0.',
    pitfalls: [
      "Writing `WHERE p.payment_status = 'completed'` removes customers without payments.",
      'Using an inner join to orders loses customers with no delivered 2024 order.',
    ],
    expectedRowCount: 16,
    wrongAnswers: [
      { sql: `SELECT c.customer_id, COUNT(o.order_id) AS delivered_orders_2024, COALESCE(SUM(p.amount), 0) AS total_paid FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.order_status = 'delivered' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' LEFT JOIN payments p ON p.order_id = o.order_id WHERE c.country = 'Japan' AND p.payment_status = 'completed' GROUP BY c.customer_id;`, why: 'payment filter in WHERE' },
      { sql: `SELECT c.customer_id, COUNT(o.order_id) AS delivered_orders_2024, SUM(p.amount) AS total_paid FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.order_status = 'delivered' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' LEFT JOIN payments p ON p.order_id = o.order_id AND p.payment_status = 'completed' WHERE c.country = 'Japan' GROUP BY c.customer_id;`, why: 'NULL instead of 0' },
    ],
  },
  // ---------------------------------------------------------------- 1.9
  {
    id: 'ja-ex-products-per-category',
    lessonId: 'joins-aggregation',
    title: 'Products per category',
    difficulty: 'easy',
    topic: 'LEFT JOIN + COUNT(column)',
    context: 'The catalogue overview page shows how many products each category has, including empty categories.',
    statement: 'Return `category_name` and `product_count` for **every** category (0 for categories without products).',
    tables: ['categories', 'products'],
    expectedColumns: ['category_name', 'product_count'],
    orderMatters: false,
    hints: ['Every category → LEFT JOIN from categories.', 'Group by the category.', 'Count `p.product_id`, not `*`.'],
    solution: `SELECT c.category_name,
       COUNT(p.product_id) AS product_count
FROM categories AS c
LEFT JOIN products AS p
  ON p.category_id = c.category_id
GROUP BY c.category_name;`,
    explanation: 'Gift Cards has one NULL-padded row; `COUNT(p.product_id)` ignores the NULL and reports 0.',
    pitfalls: ['`COUNT(*)` reports 1 for Gift Cards.', 'An inner join drops Gift Cards completely.'],
    expectedRowCount: 12,
    wrongAnswers: [
      { sql: `SELECT c.category_name, COUNT(*) AS product_count FROM categories c LEFT JOIN products p ON p.category_id = c.category_id GROUP BY c.category_name;`, why: 'COUNT(*)' },
      { sql: `SELECT c.category_name, COUNT(p.product_id) AS product_count FROM categories c JOIN products p ON p.category_id = c.category_id GROUP BY c.category_name;`, why: 'inner join' },
    ],
  },
  {
    id: 'ja-ex-audio-units',
    lessonId: 'joins-aggregation',
    title: 'Audio units sold',
    difficulty: 'medium',
    topic: 'Joins + SUM with a filter',
    context: 'The audio buyer wants to know how many units of each audio product were really sold, ignoring cancelled orders.',
    statement:
      "For every **Audio** product that was sold at least once in an order that is **not cancelled**, return `product_name` and `units_sold` (total quantity).",
    tables: ['products', 'categories', 'order_items', 'orders'],
    expectedColumns: ['product_name', 'units_sold'],
    orderMatters: false,
    hints: [
      'Order status lives in `orders`, quantities in `order_items`.',
      "Filter `o.order_status <> 'cancelled'` and the category name.",
      'Group by the product and `SUM(oi.quantity)`.',
    ],
    solution: `SELECT p.product_name,
       SUM(oi.quantity) AS units_sold
FROM products AS p
JOIN categories AS c   ON c.category_id = p.category_id
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
WHERE c.category_name = 'Audio'
  AND o.order_status <> 'cancelled'
GROUP BY p.product_id, p.product_name;`,
    explanation: 'The joined rows are order lines, so SUM(quantity) is at the right grain. 9 of the 10 audio products were sold (the gaming headset never was).',
    pitfalls: ['Forgetting the cancelled filter overstates sales.', 'Grouping only by product_name works here, but grouping by the key is safer when names can repeat.'],
    expectedRowCount: 9,
    wrongAnswers: [
      { sql: `SELECT p.product_name, SUM(oi.quantity) AS units_sold FROM products p JOIN categories c ON c.category_id = p.category_id JOIN order_items oi ON oi.product_id = p.product_id WHERE c.category_name = 'Audio' GROUP BY p.product_id, p.product_name;`, why: 'includes cancelled orders' },
    ],
  },
  {
    id: 'ja-ex-segment-summary',
    lessonId: 'joins-aggregation',
    title: 'Segment summary without fan-out',
    difficulty: 'hard',
    topic: 'Pre-aggregation to avoid inflated totals',
    context: 'The CFO wants one row per customer segment with activity and money received. Previous versions of this report showed totals that were far too high.',
    statement:
      "Return `customer_segment` (show **'Unknown'** when the segment is NULL), `customers` (distinct customers who ordered), `orders`, `units` (total quantity of all their order lines) and `total_paid` (sum of **completed** payments).",
    tables: ['customers', 'orders', 'order_items', 'payments'],
    expectedColumns: ['customer_segment', 'customers', 'orders', 'units', 'total_paid'],
    orderMatters: false,
    hints: [
      'Joining order_items repeats every payment once per line. That is the bug in the old report.',
      'Aggregate order_items to one row per order in a subquery: `SELECT order_id, SUM(quantity) AS units FROM order_items GROUP BY order_id`.',
      "Join that subquery and LEFT JOIN payments with `AND p.payment_status = 'completed'`; group by `COALESCE(c.customer_segment, 'Unknown')`.",
    ],
    solution: `SELECT COALESCE(c.customer_segment, 'Unknown') AS customer_segment,
       COUNT(DISTINCT c.customer_id) AS customers,
       COUNT(o.order_id) AS orders,
       SUM(i.units) AS units,
       SUM(p.amount) AS total_paid
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
JOIN (SELECT order_id, SUM(quantity) AS units
      FROM order_items
      GROUP BY order_id) AS i
  ON i.order_id = o.order_id
LEFT JOIN payments AS p
  ON p.order_id = o.order_id
 AND p.payment_status = 'completed'
GROUP BY COALESCE(c.customer_segment, 'Unknown');`,
    explanation:
      'After pre-aggregating, every joined row is exactly one order, so orders can be counted with COUNT and both units and payments summed without duplication. Customers still repeat once per order, so they need COUNT(DISTINCT).',
    pitfalls: [
      'Joining order_items directly multiplies each payment by the number of lines: total_paid becomes about three times too high.',
      'Grouping by `c.customer_segment` without COALESCE shows NULL instead of Unknown.',
    ],
    expectedRowCount: 4,
    wrongAnswers: [
      { sql: `SELECT COALESCE(c.customer_segment, 'Unknown') AS customer_segment, COUNT(DISTINCT c.customer_id) AS customers, COUNT(DISTINCT o.order_id) AS orders, SUM(oi.quantity) AS units, SUM(p.amount) AS total_paid FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id LEFT JOIN payments p ON p.order_id = o.order_id AND p.payment_status = 'completed' GROUP BY 1;`, why: 'fan-out inflates total_paid' },
    ],
  },
  // ---------------------------------------------------------------- 1.10
  {
    id: 'ch-ex-employees-departments',
    lessonId: 'choosing-joins',
    title: 'Staff directory',
    difficulty: 'easy',
    topic: 'Choosing LEFT JOIN',
    context: 'The intranet staff directory lists every employee with their department. Contractors without a department must still be listed.',
    statement: 'Return `employee_name` (first and last name) and `department_name` for **all** employees.',
    tables: ['employees', 'departments'],
    expectedColumns: ['employee_name', 'department_name'],
    orderMatters: false,
    hints: ['Which table must keep all its rows?', 'Employees first, LEFT JOIN departments.', 'The contractor gets a NULL department.'],
    solution: `SELECT e.first_name || ' ' || e.last_name AS employee_name,
       d.department_name
FROM employees AS e
LEFT JOIN departments AS d
  ON d.department_id = e.department_id;`,
    explanation: '“All employees” makes employees the driving table and the department optional: 24 rows.',
    pitfalls: ['An inner join hides Arjun Mehta (23 rows).'],
    expectedRowCount: 24,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS employee_name, d.department_name FROM employees e JOIN departments d ON d.department_id = e.department_id;`, why: 'inner join' },
    ],
  },
  {
    id: 'ch-ex-sales-delivered',
    lessonId: 'choosing-joins',
    title: 'Delivered orders per Sales employee in 2024',
    difficulty: 'medium',
    topic: 'LEFT JOIN + filters in ON + COUNT',
    context: 'Bonus planning needs every employee of the Sales department with their number of delivered orders in 2024, including people with none.',
    statement: "For every employee in the **Sales** department, return `sales_rep` (first and last name) and `delivered_orders_2024`.",
    tables: ['employees', 'departments', 'orders'],
    expectedColumns: ['sales_rep', 'delivered_orders_2024'],
    orderMatters: false,
    hints: [
      'Driving table: employees of the Sales department.',
      'Orders are optional and filtered by status and year → LEFT JOIN with both conditions in ON.',
      'Count `o.order_id`.',
    ],
    solution: `SELECT e.first_name || ' ' || e.last_name AS sales_rep,
       COUNT(o.order_id) AS delivered_orders_2024
FROM employees AS e
JOIN departments AS d
  ON d.department_id = e.department_id
LEFT JOIN orders AS o
  ON o.sales_rep_id = e.employee_id
 AND o.order_status = 'delivered'
 AND o.order_date >= '2024-01-01'
 AND o.order_date <  '2025-01-01'
WHERE d.department_name = 'Sales'
GROUP BY e.employee_id, e.first_name, e.last_name;`,
    explanation: 'The department join is required (we only want Sales), the orders join is optional. All 11 Sales employees appear; the VP, the two managers and the new rep have 0.',
    pitfalls: ['An inner join to orders returns only the 7 reps with deliveries.', 'Status or date filters in WHERE remove the zero rows.'],
    expectedRowCount: 11,
    wrongAnswers: [
      { sql: `SELECT e.first_name || ' ' || e.last_name AS sales_rep, COUNT(o.order_id) AS delivered_orders_2024 FROM employees e JOIN departments d ON d.department_id = e.department_id JOIN orders o ON o.sales_rep_id = e.employee_id AND o.order_status = 'delivered' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' WHERE d.department_name = 'Sales' GROUP BY e.employee_id, e.first_name, e.last_name;`, why: 'inner join loses zero rows' },
    ],
  },
  {
    id: 'ch-ex-category-2024',
    lessonId: 'choosing-joins',
    title: 'Category performance in 2024',
    difficulty: 'hard',
    topic: 'Choosing joins for a complete report',
    context: 'The annual review needs every category with its 2024 revenue and number of distinct buyers, including categories that sold nothing.',
    statement:
      "For **every** category, return `category_name`, `revenue_2024` (sum of quantity × unit_price × (1 − discount_percentage/100) for order lines of **non-cancelled** orders placed in **2024**, rounded to 2 decimals, 0 when none) and `customers` (distinct customers who bought from that category in those orders).",
    tables: ['categories', 'products', 'order_items', 'orders'],
    expectedColumns: ['category_name', 'revenue_2024', 'customers'],
    orderMatters: true,
    orderNote: 'highest `revenue_2024` first.',
    hints: [
      'Every category must appear, so categories is the driving table and everything else is optional.',
      'Careful: filtering `orders` in an outer-join ON clause does **not** remove the 2023 order lines. Filter the lines first.',
      'Build a subquery with the 2024, non-cancelled lines (category_id, customer_id, line revenue) and LEFT JOIN it to categories.',
    ],
    solution: `SELECT c.category_name,
       COALESCE(ROUND(SUM(s.line_revenue), 2), 0) AS revenue_2024,
       COUNT(DISTINCT s.customer_id) AS customers
FROM categories AS c
LEFT JOIN (
    SELECT p.category_id,
           o.customer_id,
           oi.quantity * oi.unit_price * (1 - oi.discount_percentage / 100) AS line_revenue
    FROM order_items AS oi
    JOIN orders AS o   ON o.order_id = oi.order_id
    JOIN products AS p ON p.product_id = oi.product_id
    WHERE o.order_date >= '2024-01-01'
      AND o.order_date <  '2025-01-01'
      AND o.order_status <> 'cancelled'
) AS s
  ON s.category_id = c.category_id
GROUP BY c.category_name
ORDER BY revenue_2024 DESC;`,
    explanation:
      'The subquery contains only qualifying 2024 lines, so the LEFT JOIN attaches exactly the right lines to each category and keeps categories with none. Gift Cards ends with 0 revenue and 0 customers.',
    pitfalls: [
      'Chaining `categories LEFT JOIN products LEFT JOIN order_items LEFT JOIN orders ON ... AND <2024 filter>` keeps the 2023 lines (only their order columns become NULL), so revenue includes both years.',
      'Inner joins drop Gift Cards.',
    ],
    expectedRowCount: 12,
    wrongAnswers: [
      { sql: `SELECT c.category_name, COALESCE(ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage/100)), 2), 0) AS revenue_2024, COUNT(DISTINCT o.customer_id) AS customers FROM categories c LEFT JOIN products p ON p.category_id = c.category_id LEFT JOIN order_items oi ON oi.product_id = p.product_id LEFT JOIN orders o ON o.order_id = oi.order_id AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' AND o.order_status <> 'cancelled' GROUP BY c.category_name ORDER BY revenue_2024 DESC;`, why: 'revenue includes 2023 lines' },
      { sql: `SELECT c.category_name, ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount_percentage/100)), 2) AS revenue_2024, COUNT(DISTINCT o.customer_id) AS customers FROM categories c JOIN products p ON p.category_id = c.category_id JOIN order_items oi ON oi.product_id = p.product_id JOIN orders o ON o.order_id = oi.order_id WHERE o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' AND o.order_status <> 'cancelled' GROUP BY c.category_name ORDER BY revenue_2024 DESC;`, why: 'inner joins drop Gift Cards' },
    ],
  },
]
