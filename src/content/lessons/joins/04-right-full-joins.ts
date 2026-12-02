import type { Lesson } from '../../types'

export const rightFullJoins: Lesson = {
  id: 'right-full-joins',
  moduleId: 'joins',
  number: '1.4',
  title: 'RIGHT JOIN and FULL OUTER JOIN',
  summary: 'Keep all rows of the right table, or of both tables, and use FULL OUTER JOIN to find mismatches on either side.',
  topics: ['RIGHT JOIN', 'FULL OUTER JOIN'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: '`RIGHT JOIN` is the mirror image of LEFT JOIN: it keeps **every row of the right table** (the one after the keyword) and fills missing left-side values with NULL. `A RIGHT JOIN B` gives the same rows as `B LEFT JOIN A`.',
    },
    {
      type: 'p',
      text: '`FULL OUTER JOIN` (or `FULL JOIN`) keeps **every row of both tables**. Matching pairs are combined; rows without a partner on either side appear once, padded with NULL on the other side. It is the right tool for comparing two lists and finding what is missing on each side: data audits, reconciliations and migrations.',
    },
  ],
  concepts: [
    {
      id: 'right-vs-left',
      title: 'RIGHT JOIN is LEFT JOIN with the tables swapped',
      blocks: [
        {
          type: 'p',
          text: 'Many teams prefer to write every outer join as a LEFT JOIN, so the table whose rows are kept is always first. That makes queries easier to read. Still, you must be able to read RIGHT JOIN in other people’s SQL and in test questions.',
        },
        {
          type: 'code',
          caption: 'These two queries return the same rows',
          sql: `SELECT d.department_name, e.last_name
FROM employees e RIGHT JOIN departments d ON d.department_id = e.department_id;

SELECT d.department_name, e.last_name
FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id;`,
        },
      ],
    },
    {
      id: 'full-outer-join',
      title: 'FULL OUTER JOIN: unmatched rows from both sides',
      blocks: [
        {
          type: 'p',
          text: 'In querylab_db, two departments have no employees, and one contractor (Arjun Mehta) has no department. A LEFT JOIN from departments shows the empty departments but not the contractor. A LEFT JOIN from employees shows the contractor but not the empty departments. Only a FULL OUTER JOIN shows both kinds of mismatch in one result.',
        },
        {
          type: 'table',
          headers: ['Join', 'Matched pairs', 'Unmatched left rows', 'Unmatched right rows'],
          rows: [
            ['INNER', 'yes', 'no', 'no'],
            ['LEFT', 'yes', 'yes', 'no'],
            ['RIGHT', 'yes', 'no', 'yes'],
            ['FULL OUTER', 'yes', 'yes', 'yes'],
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT a.col, b.col
FROM table_a AS a
RIGHT JOIN table_b AS b ON b.key = a.key;   -- all rows of b

SELECT a.col, b.col
FROM table_a AS a
FULL OUTER JOIN table_b AS b ON b.key = a.key;  -- all rows of a and b`,
    parts: [
      { part: 'RIGHT [OUTER] JOIN', meaning: 'Keep all rows of the right table.' },
      { part: 'FULL [OUTER] JOIN', meaning: 'Keep all rows of both tables.' },
      { part: 'WHERE a.key IS NULL OR b.key IS NULL', meaning: 'After a FULL JOIN: keep only the mismatches.' },
    ],
  },
  examples: [
    {
      id: 'rf-right-departments',
      title: 'RIGHT JOIN: every department, with or without staff',
      problem: 'Show the employees of Finance, Research & Development and Legal, and still list a department when nobody works there.',
      tables: ['employees', 'departments'],
      sql: `SELECT d.department_name,
       e.first_name,
       e.last_name
FROM employees AS e
RIGHT JOIN departments AS d
  ON d.department_id = e.department_id
WHERE d.department_id IN (6, 7, 8)
ORDER BY d.department_id, e.employee_id;`,
      explanation:
        'Departments is the right table, so all three requested departments are kept. Finance matches two employees. Research & Development and Legal match nobody, so they appear once with NULL names.',
      lineNotes: [
        { code: 'FROM employees AS e', note: 'Left table.' },
        { code: 'RIGHT JOIN departments AS d', note: 'Right table: all its rows are kept.' },
        { code: 'WHERE d.department_id IN (6, 7, 8)', note: 'Filtering on the kept (right) table is safe.' },
      ],
      whyRows: 'Finance has 2 employees and the other two departments have none: 2 + 1 + 1 = 4 rows.',
      expect: { rowCount: 4, firstRow: ['Finance', 'Grace', 'Okafor'] },
    },
    {
      id: 'rf-full-mismatches',
      title: 'FULL OUTER JOIN: mismatches on both sides',
      problem: 'An HR audit asks: which departments have no employees, and which employees have no department?',
      tables: ['employees', 'departments'],
      sql: `SELECT d.department_name,
       e.first_name,
       e.last_name
FROM employees AS e
FULL OUTER JOIN departments AS d
  ON d.department_id = e.department_id
WHERE e.employee_id IS NULL
   OR d.department_id IS NULL
ORDER BY d.department_name, e.last_name;`,
      explanation:
        'The FULL OUTER JOIN first produces all matched pairs plus the unmatched rows from both sides. The WHERE clause then keeps only rows where one side is missing: either no employee or no department.',
      lineNotes: [
        { code: 'FULL OUTER JOIN', note: 'Keeps unmatched employees and unmatched departments.' },
        { code: 'WHERE e.employee_id IS NULL', note: 'A department with nobody in it.' },
        { code: 'OR d.department_id IS NULL', note: 'An employee without a department.' },
      ],
      whyRows:
        'Two departments (Legal, Research & Development) have no employees, and one employee (Arjun Mehta, a contractor) has no department, so the result has 3 rows. In PostgreSQL, NULLs sort last in ascending order, so Arjun’s row (department_name NULL) is at the bottom.',
      expect: { rowCount: 3, firstRow: ['Legal', null, null] },
    },
    {
      id: 'rf-full-catalogue',
      title: 'Catalogue audit: categories and products that do not fit',
      problem: 'Before a website relaunch, find empty categories and products without a category.',
      tables: ['categories', 'products'],
      sql: `SELECT c.category_name,
       p.product_name
FROM categories AS c
FULL JOIN products AS p
  ON p.category_id = c.category_id
WHERE c.category_id IS NULL
   OR p.product_id IS NULL;`,
      explanation: '`FULL JOIN` is short for `FULL OUTER JOIN`. As before, the WHERE clause keeps only the rows that have no partner.',
      lineNotes: [
        { code: 'FULL JOIN products AS p', note: 'Same as FULL OUTER JOIN.' },
        { code: 'c.category_id IS NULL', note: 'Products with no category (category_id is NULL in products).' },
        { code: 'p.product_id IS NULL', note: 'Categories that no product uses.' },
      ],
      whyRows:
        'Gift Cards has no products (1 row) and two products, Refurbished Phone Bundle and Mystery Tech Box, have no category (2 rows). Total: 3 rows. No ORDER BY is given, so the order of these rows is not guaranteed.',
      expect: { rowCount: 3 },
    },
  ],
  mistakes: [
    {
      title: 'Filtering the “optional” side in WHERE',
      explanation:
        'After an outer join, a WHERE condition on a column of the side that may be NULL removes the NULL rows. `WHERE d.department_name <> \'Sales\'` is unknown when department_name is NULL, so the contractor disappears and the FULL JOIN behaves like a narrower join.',
      wrongSql: `SELECT d.department_name, e.last_name
FROM employees e
FULL JOIN departments d ON d.department_id = e.department_id
WHERE d.department_name <> 'Sales';`,
      fixedSql: `SELECT d.department_name, e.last_name
FROM employees e
FULL JOIN departments d ON d.department_id = e.department_id
WHERE d.department_name <> 'Sales' OR d.department_name IS NULL;`,
      runnable: true,
    },
    {
      title: 'Mixing up which table is kept',
      explanation:
        'In `employees RIGHT JOIN departments`, the kept table is departments (on the right). If you mean “all employees”, you need `employees LEFT JOIN departments`. When in doubt, rewrite the query as a LEFT JOIN with the kept table first.',
    },
  ],
  dialect: [
    {
      title: 'FULL OUTER JOIN support',
      postgres: `SELECT * FROM a FULL OUTER JOIN b ON b.id = a.id;`,
      sqlServer: `SELECT * FROM a FULL OUTER JOIN b ON b.id = a.id;`,
      note: 'PostgreSQL and SQL Server both support RIGHT and FULL OUTER JOIN with the same syntax. (MySQL, another common engine, has no FULL OUTER JOIN; people emulate it with a LEFT JOIN UNION a RIGHT JOIN.)',
    },
  ],
  recap: {
    concepts: [
      'RIGHT JOIN keeps all rows of the right table; it equals a LEFT JOIN with the tables swapped.',
      'FULL OUTER JOIN keeps all rows of both tables.',
      'FULL JOIN + `WHERE a.key IS NULL OR b.key IS NULL` lists the mismatches on both sides.',
    ],
    syntax: ['FROM a RIGHT JOIN b ON ...', 'FROM a FULL OUTER JOIN b ON ...', 'WHERE a.pk IS NULL OR b.pk IS NULL'],
    takeaways: [
      'Prefer LEFT JOIN in your own queries, but be fluent in reading RIGHT JOIN.',
      'Use FULL OUTER JOIN to compare two sets and find what is missing on either side.',
      'WHERE conditions on the NULL-padded side can undo an outer join.',
    ],
  },
  references: ['pgJoinedTables', 'msFrom', 'msJoins'],
  related: ['left-join', 'on-vs-where'],
}
