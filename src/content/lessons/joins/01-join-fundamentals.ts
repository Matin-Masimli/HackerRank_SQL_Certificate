import type { Lesson } from '../../types'

export const joinFundamentals: Lesson = {
  id: 'join-fundamentals',
  moduleId: 'joins',
  number: '1.1',
  title: 'Join fundamentals, keys and table aliases',
  summary: 'Understand how tables are related through keys, how a join matches rows, and how aliases keep multi-table queries readable.',
  topics: ['JOIN fundamentals and relational relationships', 'Table aliases and column qualification'],
  minutes: 18,
  intro: [
    {
      type: 'p',
      text: 'A relational database does not keep everything in one big table. It splits data into several tables, one for each kind of thing: customers, orders, products, payments. This avoids repeating the same information again and again. If a customer changes their email, you change it in **one** row of `customers`, not in every order they ever placed.',
    },
    {
      type: 'p',
      text: 'The cost of this design is that the answer to a real question is usually spread over several tables. “Which customer placed order 4?” needs `orders` (which has the customer number) and `customers` (which has the name). A **join** puts the matching rows of two tables side by side in one result, so you can read them together.',
    },
    {
      type: 'callout',
      tone: 'info',
      title: 'Where joins are used',
      text: 'Almost every business report uses joins: invoices (orders + customers + items), staff lists (employees + departments), sales dashboards (orders + products + categories). In the HackerRank SQL (Intermediate) certification, “complex joins” is one of the three stated topics.',
    },
  ],
  concepts: [
    {
      id: 'keys',
      title: 'Primary keys and foreign keys',
      blocks: [
        {
          type: 'p',
          text: 'A **primary key** is a column whose value is different in every row, so it identifies one row. In `customers`, `customer_id` is the primary key: customer 69 is exactly one person.',
        },
        {
          type: 'p',
          text: 'A **foreign key** is a column that stores the primary key of a row in another table. `orders.customer_id` is a foreign key: it says “this order belongs to customer 69”. PostgreSQL checks foreign keys, so an order can never point to a customer that does not exist.',
        },
        {
          type: 'table',
          caption: 'The main relationships in querylab_db',
          headers: ['Foreign key', 'Points to', 'Relationship'],
          rows: [
            ['`orders.customer_id`', '`customers.customer_id`', 'one customer → many orders'],
            ['`order_items.order_id`', '`orders.order_id`', 'one order → many order lines'],
            ['`order_items.product_id`', '`products.product_id`', 'one product → many order lines'],
            ['`payments.order_id`', '`orders.order_id`', 'one order → at most one payment (one-to-one)'],
            ['`employees.manager_id`', '`employees.employee_id`', 'one manager → many employees (same table)'],
          ],
        },
        {
          type: 'p',
          text: 'Most relationships are **one-to-many**: one row on the “one” side (a customer) matches many rows on the “many” side (their orders). `payments.order_id` is also UNIQUE, which makes orders → payments **one-to-one**: an order has zero or one payment. Knowing which side is “many” tells you how many rows a join will return.',
        },
      ],
    },
    {
      id: 'how-a-join-works',
      title: 'How a join matches rows',
      blocks: [
        {
          type: 'p',
          text: 'You can think of a join in two steps. First, imagine every row of the left table paired with every row of the right table. Then keep only the pairs where the **join condition** after `ON` is true. For `orders JOIN customers ON customers.customer_id = orders.customer_id`, the only pairs kept are an order together with its own customer.',
        },
        {
          type: 'p',
          text: 'The database does not really build all pairs (it uses faster methods), but the result is always the same as this mental model. The model also explains two important facts: a row can appear **several times** if it matches several rows, and a row disappears if it matches **nothing** (with an inner join).',
        },
      ],
    },
    {
      id: 'aliases',
      title: 'Table aliases and column qualification',
      blocks: [
        {
          type: 'p',
          text: 'An **alias** is a short name for a table inside one query: `FROM orders AS o`. After that you write `o.order_date` instead of `orders.order_date`. The keyword `AS` is optional for tables, so `FROM orders o` means the same thing.',
        },
        {
          type: 'p',
          text: '**Qualifying** a column means writing the table name or alias in front of it. It is required when the same column name exists in more than one joined table. Both `orders` and `customers` have `customer_id`, so `SELECT customer_id` is **ambiguous** and PostgreSQL rejects it. Even when a name is unique, qualifying every column makes the query easier to read and protects it if a table gets a new column later.',
        },
        {
          type: 'callout',
          tone: 'tip',
          text: 'A good habit: give every table a short alias (first letters of its name: `o`, `c`, `oi`, `p`) and qualify every column in SELECT, ON, WHERE and ORDER BY.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT a.column1, b.column2
FROM table_a AS a
JOIN table_b AS b
  ON b.key_column = a.key_column
WHERE condition
ORDER BY a.column1;`,
    parts: [
      { part: 'FROM table_a AS a', meaning: 'The first (left) table and its alias.' },
      { part: 'JOIN table_b AS b', meaning: 'The second (right) table. `JOIN` on its own means `INNER JOIN`.' },
      { part: 'ON b.key_column = a.key_column', meaning: 'The join condition. Usually “foreign key = primary key”. Only pairs where it is true are kept.' },
      { part: 'a.column1', meaning: 'A qualified column: the alias tells PostgreSQL which table the column comes from.' },
      { part: 'WHERE / ORDER BY', meaning: 'Work on the joined rows, exactly like in a single-table query.' },
    ],
  },
  examples: [
    {
      id: 'jf-employees-departments',
      title: 'Employees with their department name',
      problem: 'HR wants a list of everyone who works in Marketing or Finance, showing the department **name** instead of the department number.',
      tables: ['employees', 'departments'],
      sql: `SELECT e.employee_id,
       e.first_name,
       e.last_name,
       d.department_name
FROM employees AS e
JOIN departments AS d
  ON d.department_id = e.department_id
WHERE d.department_name IN ('Marketing', 'Finance')
ORDER BY d.department_name, e.employee_id;`,
      explanation:
        '`employees` only stores `department_id`. The join finds, for each employee, the department row with the same id and adds its `department_name` to the result. The WHERE clause then keeps only two departments.',
      lineNotes: [
        { code: 'FROM employees AS e', note: 'Start from employees and call the table `e`.' },
        { code: 'JOIN departments AS d', note: 'Bring in departments, alias `d`.' },
        { code: 'ON d.department_id = e.department_id', note: 'Foreign key (`e.department_id`) equals primary key (`d.department_id`).' },
        { code: "WHERE d.department_name IN (...)", note: 'Filters the joined rows. We can filter on a column from either table.' },
      ],
      whyRows:
        'Finance has two employees (Grace Okafor and Victor Hale) and Marketing has three (Priya Nair, Oscar Lindqvist, Mia Rossi), so the result has 5 rows. Rows are sorted by department name first, so Finance comes before Marketing.',
      expect: { rowCount: 5, firstRow: [5, 'Grace', 'Okafor', 'Finance'] },
    },
    {
      id: 'jf-orders-customers',
      title: 'Qualifying a column that exists in both tables',
      problem: 'Show the first five orders with the customer number, name and country of the person who placed each order.',
      tables: ['orders', 'customers'],
      sql: `SELECT o.order_id,
       o.order_date,
       o.customer_id,
       c.first_name,
       c.last_name,
       c.country
FROM orders AS o
JOIN customers AS c
  ON c.customer_id = o.customer_id
WHERE o.order_id <= 5
ORDER BY o.order_id;`,
      explanation:
        '`customer_id` exists in both tables, so it must be written as `o.customer_id` (or `c.customer_id`, which has the same value after the join). Every other column is qualified too, so a reader can see at once where each value comes from.',
      lineNotes: [
        { code: 'o.customer_id', note: 'Qualified with the alias of `orders`. Writing only `customer_id` here would cause the error “column reference is ambiguous”.' },
        { code: 'c.first_name, c.last_name, c.country', note: 'These come from the customer row that matched.' },
        { code: 'WHERE o.order_id <= 5', note: 'Keep only orders 1 to 5 so the result is small.' },
      ],
      whyRows:
        'Each order has exactly one customer (orders → customers is many-to-one), so five orders give five rows. Order 1 belongs to Hannah Walker (customer 69) from the Netherlands. She also placed order 7, which is outside this range.',
      expect: { rowCount: 5, firstRow: [1, '2023-01-08', 69, 'Hannah', 'Walker', 'Netherlands'] },
    },
    {
      id: 'jf-orders-payments',
      title: 'A one-to-one relationship: orders and payments',
      problem: 'Finance wants to check the payment recorded for each of the first six orders.',
      tables: ['orders', 'payments'],
      sql: `SELECT o.order_id,
       o.order_status,
       p.payment_id,
       p.amount,
       p.payment_status
FROM orders AS o
JOIN payments AS p
  ON p.order_id = o.order_id
WHERE o.order_id <= 6
ORDER BY o.order_id;`,
      explanation:
        '`payments.order_id` is UNIQUE, so each order matches at most one payment. The join therefore never repeats an order: the result has one row per paid order.',
      lineNotes: [
        { code: 'ON p.order_id = o.order_id', note: 'Match each payment to its order.' },
        { code: 'p.payment_status', note: 'Order 1 was cancelled, so its payment was refunded.' },
      ],
      whyRows:
        'Orders 1 to 6 all have a payment row, so there are 6 rows. If one of these orders had no payment, an inner join would simply leave it out. Lesson 1.3 shows how to keep such orders with LEFT JOIN.',
      expect: { rowCount: 6, firstRow: [1, 'cancelled', 1, '241.95', 'refunded'] },
    },
  ],
  mistakes: [
    {
      title: 'Unqualified column that exists in two tables',
      explanation:
        'When two joined tables have a column with the same name, PostgreSQL cannot guess which one you mean and stops with “column reference is ambiguous”. Put the alias in front of the column.',
      wrongSql: `SELECT order_id, customer_id, first_name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE order_id <= 3;`,
      fixedSql: `SELECT o.order_id, o.customer_id, c.first_name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.order_id <= 3;`,
      runnable: true,
    },
    {
      title: 'Joining on the wrong columns',
      explanation:
        'A join condition must connect a foreign key to the key it references. Comparing two unrelated id columns still runs without an error, but the rows are matched by accident and the result is nonsense. Always check the foreign key in the Database Explorer before writing ON.',
      wrongSql: `-- Wrong: order_id has nothing to do with customer_id
SELECT o.order_id, c.first_name, c.last_name
FROM orders o
JOIN customers c ON c.customer_id = o.order_id
WHERE o.order_id <= 3;`,
      fixedSql: `SELECT o.order_id, c.first_name, c.last_name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.order_id <= 3;`,
      runnable: true,
    },
    {
      title: 'Using an alias and then the full table name',
      explanation:
        'Once a table has an alias, you must use the alias in that query. `FROM orders o ... WHERE orders.order_id = 1` fails with “invalid reference to FROM-clause entry for table orders”.',
      wrongSql: `SELECT o.order_id FROM orders o WHERE orders.order_id = 1;`,
      fixedSql: `SELECT o.order_id FROM orders o WHERE o.order_id = 1;`,
      runnable: true,
    },
  ],
  recap: {
    concepts: [
      'Tables are linked by **foreign keys** that store the **primary key** of a row in another table.',
      'A join keeps the pairs of rows for which the ON condition is true.',
      'Most links are one-to-many; `payments.order_id` is one-to-one because it is UNIQUE.',
      'Aliases shorten table names; qualified columns (`alias.column`) remove ambiguity.',
    ],
    syntax: ['FROM a JOIN b ON b.key = a.key', 'FROM orders AS o', 'SELECT o.order_id, c.first_name'],
    takeaways: [
      'Before writing a join, find the foreign key that connects the two tables.',
      'The join condition is usually “foreign key = primary key”.',
      'Qualify every column in a multi-table query, not only the ambiguous ones.',
      'Know which side is “many”: it decides how many rows the join returns.',
    ],
  },
  references: ['pgJoinedTables', 'pgTableExpressions', 'msFrom', 'hrCertOverview'],
  related: ['inner-join', 'multi-table-joins'],
}
