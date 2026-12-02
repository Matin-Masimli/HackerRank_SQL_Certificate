import type { Lesson } from '../../types'

export const nestedAggregateSubqueries: Lesson = {
  id: 'nested-aggregate-subqueries',
  moduleId: 'subqueries',
  number: '3.8',
  title: 'Nested subqueries and subqueries with aggregates',
  summary: 'Put subqueries inside subqueries, and combine them with aggregate functions to answer “the second highest”, “the most”, “above the average of the averages”.',
  topics: ['Nested subqueries', 'Subqueries with aggregate functions'],
  minutes: 20,
  intro: [
    {
      type: 'p',
      text: 'A subquery can contain another subquery. Each level answers one small question, and the outer level uses the answer. PostgreSQL evaluates them from the inside out: the innermost query is computed first.',
    },
    {
      type: 'p',
      text: 'Many classic interview and test questions combine subqueries with aggregates: the second highest salary, the customer with the most orders, the categories whose average price is above the overall average. They all follow the same idea: compute an aggregate, then compare with it.',
    },
  ],
  concepts: [
    {
      id: 'inside-out',
      title: 'Read and write from the inside out',
      blocks: [
        {
          type: 'p',
          text: 'Start with the innermost question and test it alone. Then wrap it in the next query. If a query has more than two or three levels, consider rewriting some levels as joins or as derived tables (or `WITH` blocks) to keep it readable.',
        },
      ],
    },
    {
      id: 'aggregate-patterns',
      title: 'Three patterns worth memorising',
      blocks: [
        {
          type: 'table',
          headers: ['Question', 'Pattern'],
          rows: [
            ['Second highest value', '`SELECT MAX(x) FROM t WHERE x < (SELECT MAX(x) FROM t)`'],
            ['Row(s) with the highest count', '`HAVING COUNT(*) = (SELECT MAX(cnt) FROM (SELECT COUNT(*) AS cnt ... GROUP BY ...) t)`'],
            ['Groups above the overall average', '`HAVING AVG(x) > (SELECT AVG(x) FROM t)`'],
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          text: '`ORDER BY ... LIMIT 1` also finds “the most”, but it returns only one row even when there is a tie. The subquery pattern returns every tied row.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT ...
FROM t
WHERE col IN (SELECT ... FROM u
              WHERE other IN (SELECT ... FROM v
                              WHERE ...));

SELECT g, COUNT(*)
FROM t
GROUP BY g
HAVING COUNT(*) = (SELECT MAX(cnt)
                   FROM (SELECT COUNT(*) AS cnt FROM t GROUP BY g) AS x);`,
    parts: [
      { part: 'nested IN ( ... IN ( ... ) )', meaning: 'Each level narrows the list for the level above it.' },
      { part: 'HAVING COUNT(*) = (SELECT MAX(cnt) ...)', meaning: 'Keeps the group(s) with the highest count, including ties.' },
      { part: 'FROM (SELECT COUNT(*) AS cnt ...) AS x', meaning: 'A derived table of counts, so we can take MAX of them.' },
    ],
  },
  examples: [
    {
      id: 'na-second-salary',
      title: 'The second highest salary',
      problem: 'What is the second highest salary in the company?',
      tables: ['employees'],
      sql: `SELECT MAX(salary) AS second_highest_salary
FROM employees
WHERE salary < (SELECT MAX(salary)
                FROM employees);`,
      explanation:
        'The inner query finds the highest salary (215,000). The outer query finds the highest salary among the rest, which is the second highest distinct value.',
      lineNotes: [
        { code: '(SELECT MAX(salary) FROM employees)', note: 'Level 1: the top salary.' },
        { code: 'WHERE salary < ( ... )', note: 'Remove everyone paid the top salary.' },
        { code: 'MAX(salary)', note: 'The highest of what is left.' },
      ],
      whyRows: 'Aggregate without GROUP BY → exactly 1 row: 168,000 (Marcus Reid, VP of Sales). If nobody else existed, the result would be NULL.',
      expect: { rowCount: 1, firstRow: ['168000.00'] },
    },
    {
      id: 'na-most-orders',
      title: 'The customer(s) with the most orders',
      problem: 'Which customer has placed the most orders? If several are tied, show all of them.',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name,
       COUNT(*) AS orders
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING COUNT(*) = (SELECT MAX(order_count)
                   FROM (SELECT COUNT(*) AS order_count
                         FROM orders
                         GROUP BY customer_id) AS per_customer);`,
      explanation:
        'The innermost query counts orders per customer. The next level takes the maximum of those counts (13). The outer query keeps the customer group(s) whose count equals that maximum.',
      lineNotes: [
        { code: 'SELECT COUNT(*) AS order_count ... GROUP BY customer_id', note: 'Level 1: one count per customer.' },
        { code: 'SELECT MAX(order_count) FROM ( ... )', note: 'Level 2: the largest count.' },
        { code: 'HAVING COUNT(*) = ( ... )', note: 'Level 3: keep the group(s) with that count.' },
      ],
      whyRows: 'The highest number of orders is 13 and only Liam Walker (148) has it, so there is 1 row. With a tie, every tied customer would appear.',
      expect: { rowCount: 1, firstRow: [148, 'Liam', 'Walker', 13] },
    },
    {
      id: 'na-nested-in',
      title: 'Three levels of nesting',
      problem: 'Which customers in Australia have bought a laptop?',
      tables: ['customers', 'orders', 'order_items', 'products', 'categories'],
      sql: `SELECT c.customer_id,
       c.first_name,
       c.last_name
FROM customers AS c
WHERE c.country = 'Australia'
  AND c.customer_id IN (
        SELECT o.customer_id
        FROM orders AS o
        WHERE o.order_id IN (
              SELECT oi.order_id
              FROM order_items AS oi
              WHERE oi.product_id IN (
                    SELECT p.product_id
                    FROM products AS p
                    WHERE p.category_id = (SELECT category_id
                                           FROM categories
                                           WHERE category_name = 'Laptops'))))
ORDER BY c.customer_id;`,
      explanation:
        'Read it from the inside out: the laptop category id → laptop product ids → orders containing those products → customers of those orders → Australian customers in that list. A join would also work, but would need DISTINCT.',
      lineNotes: [
        { code: "WHERE category_name = 'Laptops'", note: 'Innermost: one category id.' },
        { code: 'oi.product_id IN ( ... )', note: 'Orders that contain a laptop.' },
        { code: 'c.customer_id IN ( ... )', note: 'Outermost: customers of those orders.' },
      ],
      whyRows: 'Four Australian customers bought at least one laptop. Each is returned once, however many laptops they bought.',
      expect: { rowCount: 4, firstRow: [85, 'Sophia', 'Williams'] },
    },
  ],
  mistakes: [
    {
      title: 'Using LIMIT 1 when ties are possible',
      explanation: '“The customer with the most orders” using `ORDER BY COUNT(*) DESC LIMIT 1` silently hides any other customer with the same count. Use the MAX subquery pattern when ties matter.',
    },
    {
      title: 'Second highest with OFFSET and duplicates',
      explanation:
        '`ORDER BY salary DESC LIMIT 1 OFFSET 1` returns the second **row**, which is the top salary again if two people share it. `MAX(...) WHERE salary < MAX` returns the second highest **value**.',
      wrongSql: `SELECT salary FROM (VALUES (300), (300), (200)) AS t(salary)
ORDER BY salary DESC LIMIT 1 OFFSET 1;`,
      fixedSql: `SELECT MAX(salary) AS second_highest
FROM (VALUES (300), (300), (200)) AS t(salary)
WHERE salary < (SELECT MAX(salary) FROM (VALUES (300), (300), (200)) AS t2(salary));`,
      runnable: true,
    },
    {
      title: 'Too many levels',
      explanation: 'Deeply nested IN lists are hard to read and debug. When you need columns from several levels, rewrite as joins (with DISTINCT if needed) or use WITH blocks.',
    },
  ],
  recap: {
    concepts: [
      'Nested subqueries are evaluated from the inside out.',
      'Aggregates in subqueries provide the values to compare with.',
      'A derived table of counts lets you take MAX/AVG of an aggregate.',
    ],
    syntax: [
      'SELECT MAX(x) FROM t WHERE x < (SELECT MAX(x) FROM t)',
      'HAVING COUNT(*) = (SELECT MAX(cnt) FROM (SELECT COUNT(*) AS cnt FROM t GROUP BY g) s)',
    ],
    takeaways: [
      'Write and test the innermost query first.',
      'Prefer subquery-with-MAX over LIMIT 1 when ties are possible.',
      'Keep nesting shallow; switch to joins or WITH when it grows.',
    ],
  },
  references: ['pgSubquery', 'pgAggregates', 'pgSubqueryFrom', 'msSubqueries'],
  related: ['subqueries-select-from', 'correlated-subqueries', 'having'],
}
