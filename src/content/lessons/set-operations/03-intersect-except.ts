import type { Lesson } from '../../types'

export const intersectExcept: Lesson = {
  id: 'intersect-except',
  moduleId: 'set-operations',
  number: '2.3',
  title: 'INTERSECT and EXCEPT',
  summary: 'Find rows that appear in both results (INTERSECT) or in the first result but not the second (EXCEPT).',
  topics: ['INTERSECT and EXCEPT as additional related concepts'],
  minutes: 14,
  intro: [
    {
      type: 'p',
      text: '`INTERSECT` returns the rows that appear in **both** query results. `EXCEPT` returns the rows of the first result that do **not** appear in the second. They follow the same column rules as UNION and also remove duplicates unless you add `ALL`.',
    },
    {
      type: 'callout',
      tone: 'info',
      title: 'Beyond the stated test topics',
      text: 'HackerRank lists “unions” as a certification topic; INTERSECT and EXCEPT are closely related extras. They are useful to know, and the same questions can always be answered with EXISTS / NOT EXISTS (Module 3), which work in every SQL dialect.',
    },
  ],
  concepts: [
    {
      id: 'venn',
      title: 'Thinking in sets',
      blocks: [
        {
          type: 'table',
          headers: ['Operation', 'Returns', 'Business wording'],
          rows: [
            ['A UNION B', 'rows in A or B', '“… or …”, “combined list”'],
            ['A INTERSECT B', 'rows in A and in B', '“both … and …”, “in both years”'],
            ['A EXCEPT B', 'rows in A but not in B', '“… but not …”, “never … since …”'],
          ],
        },
        {
          type: 'p',
          text: 'The comparison uses **all selected columns**. If you select customer_id and name, a row is only “in both” when both values match. Select only the columns that identify what you are comparing, then join for extra details if needed.',
        },
      ],
    },
    {
      id: 'order-of-operations',
      title: 'Precedence and the ALL variants',
      blocks: [
        {
          type: 'p',
          text: 'INTERSECT binds more tightly than UNION and EXCEPT. `A UNION B INTERSECT C` means `A UNION (B INTERSECT C)`. Use parentheses whenever you mix operators.',
        },
        {
          type: 'p',
          text: '`INTERSECT ALL` and `EXCEPT ALL` count duplicates: if a row appears 3 times in A and once in B, `EXCEPT ALL` keeps it twice. PostgreSQL supports both; SQL Server does not support the ALL forms.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT key_columns FROM ... WHERE condition_a
INTERSECT          -- or EXCEPT, INTERSECT ALL, EXCEPT ALL
SELECT key_columns FROM ... WHERE condition_b
ORDER BY 1;`,
    parts: [
      { part: 'INTERSECT', meaning: 'Rows present in both results (distinct).' },
      { part: 'EXCEPT', meaning: 'Rows of the first result missing from the second (distinct). Order matters: A EXCEPT B ≠ B EXCEPT A.' },
      { part: 'ALL', meaning: 'Keep duplicates, counting how often each row appears.' },
    ],
  },
  examples: [
    {
      id: 'ie-both-years',
      title: 'INTERSECT: Dutch customers who ordered in both years',
      problem: 'Marketing wants to thank loyal Dutch customers who ordered in 2023 **and** in 2024.',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id, c.first_name, c.last_name
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands'
  AND o.order_date < '2024-01-01'
INTERSECT
SELECT c.customer_id, c.first_name, c.last_name
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands'
  AND o.order_date >= '2024-01-01'
ORDER BY customer_id;`,
      explanation:
        'The first query lists Dutch customers with a 2023 order (once per order), the second those with a 2024 order. INTERSECT keeps only customers present in both lists, each once.',
      lineNotes: [
        { code: "o.order_date < '2024-01-01'", note: 'Orders from 2023 (all orders are from 2023 or 2024).' },
        { code: 'INTERSECT', note: 'Rows that are in both results, duplicates removed.' },
      ],
      whyRows: 'Four Dutch customers ordered in both years: Lisa Hill (55), Mary Mitchell (66), Hannah Walker (69) and Jennifer Clark (158).',
      expect: { rowCount: 4, firstRow: [55, 'Lisa', 'Hill'] },
    },
    {
      id: 'ie-new-products',
      title: 'EXCEPT: products sold for the first time in 2024',
      problem: 'Which products were sold in 2024 but never in 2023?',
      tables: ['products', 'order_items', 'orders'],
      sql: `SELECT p.product_name
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
WHERE o.order_date >= '2024-01-01'
EXCEPT
SELECT p.product_name
FROM products AS p
JOIN order_items AS oi ON oi.product_id = p.product_id
JOIN orders AS o       ON o.order_id = oi.order_id
WHERE o.order_date < '2024-01-01'
ORDER BY product_name;`,
      explanation:
        'EXCEPT starts from the 2024 list and removes every product that also appears in the 2023 list. What remains was sold in 2024 only.',
      lineNotes: [
        { code: 'EXCEPT', note: 'First result minus second result.' },
        { code: 'ORDER BY product_name', note: 'Sorts the final result.' },
      ],
      whyRows: 'Four products had their first sale in 2024: Aurora Tab 10, Kestrel Tab Mini, Vertex 2TB Portable SSD and Vertex Workbook 16. Swapping the two queries (2023 EXCEPT 2024) returns no rows: every product sold in 2023 also sold in 2024.',
      expect: { rowCount: 4, firstRow: ['Aurora Tab 10'] },
    },
    {
      id: 'ie-lapsed-customers',
      title: 'EXCEPT: customers with no recent order',
      problem: 'Find Spanish customers who have **not** ordered since 1 July 2024 (including those who never ordered).',
      tables: ['customers', 'orders'],
      sql: `SELECT c.customer_id,
       c.first_name || ' ' || c.last_name AS customer_name
FROM customers AS c
WHERE c.country = 'Spain'
EXCEPT
SELECT c.customer_id,
       c.first_name || ' ' || c.last_name
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
WHERE o.order_date >= '2024-07-01'
ORDER BY customer_id;`,
      explanation:
        'Start with all Spanish customers and subtract every customer who has an order on or after 1 July 2024. The second query does not need a country filter: subtracting non-Spanish customers changes nothing.',
      lineNotes: [
        { code: "WHERE c.country = 'Spain'", note: 'The full starting set.' },
        { code: "WHERE o.order_date >= '2024-07-01'", note: 'Customers to remove: anyone with a recent order.' },
      ],
      whyRows: '11 of the 27 Spanish customers placed no order since July 2024. Customer 206 (Joseph Smith) never ordered at all and is included too.',
      expect: { rowCount: 11, firstRow: [12, 'Anthony Williams'] },
    },
  ],
  mistakes: [
    {
      title: 'Selecting extra columns that break the comparison',
      explanation:
        'INTERSECT compares whole rows. Adding `o.order_date` makes every row unique to its year, so nothing is found in both results.',
      wrongSql: `SELECT c.customer_id, o.order_date FROM customers c JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands' AND o.order_date < '2024-01-01'
INTERSECT
SELECT c.customer_id, o.order_date FROM customers c JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands' AND o.order_date >= '2024-01-01';`,
      fixedSql: `SELECT c.customer_id FROM customers c JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands' AND o.order_date < '2024-01-01'
INTERSECT
SELECT c.customer_id FROM customers c JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'Netherlands' AND o.order_date >= '2024-01-01';`,
      runnable: true,
    },
    {
      title: 'Reversing EXCEPT',
      explanation: '`A EXCEPT B` and `B EXCEPT A` answer different questions. Read it as “A, but not B” and check which list must be the starting set.',
    },
  ],
  dialect: [
    {
      title: 'EXCEPT vs MINUS, and the ALL forms',
      postgres: `SELECT customer_id FROM customers
EXCEPT ALL
SELECT customer_id FROM orders;`,
      sqlServer: `SELECT customer_id FROM customers
EXCEPT
SELECT customer_id FROM orders;
-- EXCEPT ALL / INTERSECT ALL are not supported`,
      note: 'SQL Server supports INTERSECT and EXCEPT, but not the ALL variants. Oracle calls EXCEPT `MINUS`. NOT EXISTS (Module 3) is a portable alternative.',
    },
  ],
  recap: {
    concepts: [
      'INTERSECT = rows in both results; EXCEPT = rows in the first but not the second.',
      'Rows are compared on all selected columns.',
      'INTERSECT has higher precedence than UNION and EXCEPT.',
    ],
    syntax: ['SELECT id FROM a INTERSECT SELECT id FROM b', 'SELECT id FROM a EXCEPT SELECT id FROM b'],
    takeaways: [
      'Select only the identifying columns you want to compare.',
      'EXCEPT is not symmetric: decide which set is the starting set.',
      'Use parentheses when you combine several set operators.',
    ],
  },
  references: ['pgCombining', 'pgUnion', 'msExceptIntersect'],
  related: ['union-union-all', 'exists'],
}
