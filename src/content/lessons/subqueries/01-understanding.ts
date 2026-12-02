import type { Lesson } from '../../types'

export const understandingSubqueries: Lesson = {
  id: 'understanding-subqueries',
  moduleId: 'subqueries',
  number: '3.1',
  title: 'Understanding subqueries',
  summary: 'A subquery is a query inside another query. Learn how PostgreSQL evaluates it and the difference between non-correlated and correlated subqueries.',
  topics: ['Understanding subqueries', 'Non-correlated subqueries'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: 'A **subquery** (also called an inner query or nested query) is a complete SELECT statement written inside parentheses within another statement. The outer query uses the subquery’s result as if it were a value, a list of values or a table.',
    },
    {
      type: 'p',
      text: 'Subqueries let you answer a question in steps. “Which products cost more than the average product?” needs the average first, then a comparison. Instead of running two queries and copying a number by hand, you put the first query inside the second: `WHERE unit_price > (SELECT AVG(unit_price) FROM products)`. When the data changes, the answer stays correct.',
    },
    {
      type: 'callout',
      tone: 'info',
      text: 'Sub-queries are one of the three topics HackerRank states for the SQL (Intermediate) certification, and “Subqueries and Nested Queries” is also a skill in the Intermediate Skills Directory.',
    },
  ],
  concepts: [
    {
      id: 'where-subqueries-appear',
      title: 'Where a subquery can appear',
      blocks: [
        {
          type: 'table',
          headers: ['Place', 'What the subquery returns', 'Lesson'],
          rows: [
            ['WHERE / HAVING, with `=`, `>`, …', 'one value (scalar subquery)', '3.2'],
            ['WHERE, with IN / NOT IN', 'one column, many rows', '3.4'],
            ['WHERE, with EXISTS', 'any rows: only “are there rows?” matters', '3.5'],
            ['WHERE, with ANY / ALL', 'one column, many rows', '3.6'],
            ['SELECT list', 'one value per outer row', '3.3'],
            ['FROM (derived table)', 'a whole table', '3.3'],
          ],
        },
      ],
    },
    {
      id: 'non-correlated',
      title: 'Non-correlated subqueries',
      blocks: [
        {
          type: 'p',
          text: 'A **non-correlated** (independent) subquery does not use any column of the outer query. You can select it and run it on its own. PostgreSQL can evaluate it once and reuse the result for every outer row.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Debugging tip',
          text: 'Always test a non-correlated subquery alone first. If `SELECT AVG(unit_price) FROM products` returns 337.13, you know exactly what the outer query compares with.',
        },
      ],
    },
    {
      id: 'correlated-preview',
      title: 'Correlated subqueries (preview)',
      blocks: [
        {
          type: 'p',
          text: 'A **correlated** subquery refers to a column of the outer query, for example `WHERE o2.customer_id = o.customer_id`. It cannot run on its own, and conceptually it is evaluated again for each outer row, with that row’s values. Lesson 3.7 covers correlated subqueries in depth.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT columns
FROM table_a
WHERE column operator (SELECT ... FROM table_b ...);`,
    parts: [
      { part: '( SELECT ... )', meaning: 'The subquery. Parentheses are required.' },
      { part: 'operator', meaning: '`=`, `>`, `<` … for one value; `IN`, `EXISTS`, `ANY`, `ALL` for sets of rows.' },
      { part: 'outer query', meaning: 'Uses the subquery’s result to filter, compute or join.' },
    ],
  },
  examples: [
    {
      id: 'us-above-average',
      title: 'Monitors that cost more than the average product',
      problem: 'Which monitors are priced above the average price of the whole catalogue?',
      tables: ['products'],
      sql: `SELECT product_name,
       unit_price
FROM products
WHERE category_id = 5
  AND unit_price > (SELECT AVG(unit_price)
                    FROM products)
ORDER BY unit_price DESC;`,
      explanation:
        'PostgreSQL first computes the subquery: the average price of all 100 products (337.13). The outer query then keeps monitors whose price is greater than that number.',
      lineNotes: [
        { code: '(SELECT AVG(unit_price) FROM products)', note: 'A non-correlated scalar subquery: one row, one column.' },
        { code: 'unit_price > ( ... )', note: 'The single value is used like a constant.' },
        { code: 'category_id = 5', note: 'Monitors. The subquery is not affected by this filter: it averages all products.' },
      ],
      whyRows:
        'The catalogue average is 337.13. Four of the eight monitors cost more than that: the Aurora 27in Studio Display (1,299.99), Kestrel 34in Ultrawide (599.99), Vertex 32in 4K (449.99) and Helix 27in 165Hz (379.99).',
      expect: { rowCount: 4, firstRow: ['Aurora 27in Studio Display', '1299.99'] },
    },
    {
      id: 'us-list-subquery',
      title: 'A subquery that returns a list',
      problem: 'Show the December 2024 orders placed by customers who live in Japan.',
      tables: ['orders', 'customers'],
      sql: `SELECT o.order_id,
       o.order_date,
       o.customer_id
FROM orders AS o
WHERE o.customer_id IN (SELECT customer_id
                        FROM customers
                        WHERE country = 'Japan')
  AND o.order_date >= '2024-12-01'
ORDER BY o.order_id;`,
      explanation:
        'The subquery returns the ids of the 16 Japanese customers. `IN` keeps an order when its customer_id is in that list. No column from the customers table is shown, so no join is needed.',
      lineNotes: [
        { code: 'IN (SELECT customer_id ...)', note: 'The subquery returns many rows with one column.' },
        { code: "WHERE country = 'Japan'", note: 'This filter is inside the subquery: it shapes the list.' },
      ],
      whyRows: 'Japanese customers placed 5 orders in December 2024; customer 59 placed two of them (orders 860 and 878).',
      expect: { rowCount: 5, firstRow: [856, '2024-12-16', 27] },
    },
    {
      id: 'us-correlated-preview',
      title: 'A first correlated subquery: each customer’s latest order',
      problem: 'For each Brazilian customer who has ordered, show their most recent order.',
      tables: ['orders', 'customers'],
      sql: `SELECT o.customer_id,
       o.order_id,
       o.order_date
FROM orders AS o
WHERE o.customer_id IN (SELECT customer_id
                        FROM customers
                        WHERE country = 'Brazil')
  AND o.order_date = (SELECT MAX(o2.order_date)
                      FROM orders AS o2
                      WHERE o2.customer_id = o.customer_id)
ORDER BY o.customer_id;`,
      explanation:
        'The second subquery mentions `o.customer_id`, a column of the outer query, so it is **correlated**: for each order, it finds the latest date of **that order’s customer**. Only the order on that date survives.',
      lineNotes: [
        { code: 'FROM orders AS o2', note: 'A second alias for orders, used inside the subquery.' },
        { code: 'WHERE o2.customer_id = o.customer_id', note: 'The correlation: links the inner query to the current outer row.' },
        { code: 'o.order_date = (SELECT MAX(...))', note: 'Keep the order whose date equals that customer’s latest date.' },
      ],
      whyRows:
        'Five of the six Brazilian customers have orders (Lucas Wilson has none), and each has one order on their latest date, so there are 5 rows. If a customer had two orders on the same latest day, both would appear.',
      expect: { rowCount: 5, firstRow: [128, 896, '2024-12-29'] },
    },
  ],
  mistakes: [
    {
      title: 'Forgetting the parentheses',
      explanation: 'A subquery must always be enclosed in parentheses. Without them PostgreSQL reports a syntax error.',
      wrongSql: `SELECT product_name FROM products
WHERE unit_price > SELECT AVG(unit_price) FROM products;`,
      fixedSql: `SELECT product_name FROM products
WHERE unit_price > (SELECT AVG(unit_price) FROM products);`,
      runnable: true,
    },
    {
      title: 'Hard-coding a value that a subquery should compute',
      explanation:
        'Writing `WHERE unit_price > 337.13` works today but silently becomes wrong when prices change. Let the subquery compute the value every time the query runs.',
    },
    {
      title: 'Confusing aliases inside and outside',
      explanation:
        'Inside a subquery, an unqualified column is looked up in the subquery’s own tables first, then in the outer query. Using the same alias in both places (or none) can create an accidental correlation. Give inner tables their own alias (`o2`) and qualify every column.',
    },
  ],
  recap: {
    concepts: [
      'A subquery is a SELECT inside parentheses, used by an outer query.',
      'Non-correlated subqueries run independently and can be tested alone.',
      'Correlated subqueries reference outer columns and are evaluated per outer row.',
    ],
    syntax: ['WHERE x > (SELECT AVG(x) FROM t)', 'WHERE id IN (SELECT id FROM t WHERE ...)'],
    takeaways: [
      'Use a subquery when the answer needs an intermediate result.',
      'Run the inner query alone first to check what it returns.',
      'Give inner tables different aliases and qualify columns.',
    ],
  },
  references: ['pgSubquery', 'pgScalarSubquery', 'msSubqueries', 'hrSkillsDirectory'],
  related: ['subqueries-where', 'correlated-subqueries'],
}
