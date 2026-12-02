import type { Lesson } from '../../types'

export const stringFunctions: Lesson = {
  id: 'string-functions',
  moduleId: 'supporting',
  number: '5.4',
  title: 'String functions and pattern matching',
  summary: 'Combine, cut, clean and search text: ||, UPPER/LOWER, SUBSTRING, SPLIT_PART, LENGTH, LIKE and ILIKE.',
  topics: ['String functions'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: 'Text columns often need cleaning or reshaping before they are useful: full names from first and last names, email domains, brand names from product names, case-insensitive searches. PostgreSQL provides many string functions; a handful covers most needs.',
    },
  ],
  concepts: [
    {
      id: 'functions',
      title: 'Essential string functions',
      blocks: [
        {
          type: 'table',
          headers: ['Function', 'Example', 'Result'],
          rows: [
            ['`a || b`', "`'Lisa' || ' ' || 'Hill'`", 'Lisa Hill'],
            ['`UPPER`, `LOWER`, `INITCAP`', "`UPPER('hill')`", 'HILL'],
            ['`LENGTH`', "`LENGTH('Orbit')`", '5'],
            ['`SUBSTRING(s FROM start FOR n)`, `LEFT`, `RIGHT`', "`LEFT('Kestrel', 3)`", 'Kes'],
            ['`POSITION(sub IN s)`', "`POSITION('@' IN 'a@b.com')`", '2'],
            ['`SPLIT_PART(s, delim, n)`', "`SPLIT_PART('a@example.com', '@', 2)`", 'example.com'],
            ['`REPLACE(s, from, to)`', "`REPLACE('USB-C Hub', '-', ' ')`", 'USB C Hub'],
            ['`TRIM(s)`', "`TRIM('  x ')`", 'x'],
          ],
        },
      ],
    },
    {
      id: 'patterns',
      title: 'LIKE, ILIKE and wildcards',
      blocks: [
        {
          type: 'p',
          text: '`LIKE` matches a pattern: `%` means “any number of characters”, `_` means “exactly one character”. LIKE is case-sensitive in PostgreSQL; `ILIKE` ignores case. Patterns match anywhere you put the `%`: `\'% Pro%\'` matches “ Pro” followed by anything, including “Protector”.',
        },
        {
          type: 'callout',
          tone: 'tip',
          text: 'To include a single quote in a string literal, double it: `\'O\'\'Brien\'`.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT first_name || ' ' || last_name       AS full_name,
       UPPER(last_name)                      AS upper_last,
       SPLIT_PART(email, '@', 2)             AS domain,
       LEFT(first_name, 1) || '.'            AS initial
FROM customers
WHERE last_name ILIKE 'o''b%';`,
    parts: [
      { part: '||', meaning: 'Concatenation. NULL in any part makes the whole result NULL (use CONCAT to skip NULLs).' },
      { part: "SPLIT_PART(email, '@', 2)", meaning: 'The second piece after splitting on @.' },
      { part: "ILIKE 'o''b%'", meaning: 'Case-insensitive pattern; the quote inside the literal is doubled.' },
    ],
  },
  examples: [
    {
      id: 'sfn-email-domains',
      title: 'Customers per email domain',
      problem: 'IT wants to know which email domains our customers use.',
      tables: ['customers'],
      sql: `SELECT SPLIT_PART(email, '@', 2) AS email_domain,
       COUNT(*) AS customers
FROM customers
GROUP BY 1
ORDER BY 1;`,
      explanation: 'SPLIT_PART cuts each email at “@” and returns the second part, the domain. Grouping by that computed value counts customers per domain.',
      lineNotes: [{ code: "SPLIT_PART(email, '@', 2)", note: 'Text after the @ sign.' }],
      whyRows: 'The data uses three reserved example domains, so there are 3 rows.',
      expect: { rowCount: 3, firstRow: ['example.com', 111] },
    },
    {
      id: 'sfn-like-trap',
      title: 'LIKE matches more than you think',
      problem: 'Marketing asks for all “Pro” models.',
      tables: ['products'],
      sql: `SELECT product_name,
       unit_price
FROM products
WHERE product_name LIKE '% Pro%'
ORDER BY product_name;`,
      explanation: 'The pattern finds “ Pro” followed by anything. That includes the intended Pro models but also “Screen Protector Pack”, because “Protector” starts with “Pro”.',
      lineNotes: [{ code: "LIKE '% Pro%'", note: 'A space, then Pro, then any characters.' }],
      whyRows: 'Five products match: four real Pro models and the Screen Protector Pack. A stricter condition, `product_name LIKE \'% Pro\' OR product_name LIKE \'% Pro %\'`, would exclude it.',
      expect: { rowCount: 5, firstRow: ['Aurora Tab 12 Pro', '999.99'] },
    },
    {
      id: 'sfn-brands',
      title: 'Extracting a brand from the product name',
      problem: 'Most product names start with the brand. How many products does each brand have (brands with at least 5 products)?',
      tables: ['products'],
      sql: `SELECT SPLIT_PART(product_name, ' ', 1) AS brand,
       COUNT(*) AS products
FROM products
GROUP BY 1
HAVING COUNT(*) >= 5
ORDER BY products DESC, brand;`,
      explanation: 'The first word of the name is taken as the brand. Generic products like “USB-C Cable 2m” produce “brands” such as “USB-C”, which HAVING filters out because they are rare.',
      lineNotes: [{ code: "SPLIT_PART(product_name, ' ', 1)", note: 'The first word.' }],
      whyRows: 'Eight brands have at least 5 products; Lumen and Orbit have the most (13 each).',
      expect: { rowCount: 8, firstRow: ['Lumen', 13] },
    },
  ],
  mistakes: [
    {
      title: 'Case-sensitive comparisons',
      explanation: "`WHERE last_name = 'o''brien'` finds nothing because the stored value is “O'Brien”. Compare with ILIKE, or LOWER both sides.",
      wrongSql: `SELECT COUNT(*) FROM customers WHERE last_name = 'o''brien';`,
      fixedSql: `SELECT COUNT(*) FROM customers WHERE LOWER(last_name) = 'o''brien';`,
      runnable: true,
    },
    {
      title: 'Concatenating NULL',
      explanation: "`first_name || ' ' || NULL` is NULL. Use `CONCAT(...)` or `CONCAT_WS(' ', ...)`, which ignore NULL arguments, when parts may be missing.",
      wrongSql: `SELECT 'Customer: ' || NULL AS label;`,
      fixedSql: `SELECT CONCAT('Customer: ', NULL) AS label;`,
      runnable: true,
    },
    {
      title: 'Forgetting to escape quotes',
      explanation: "`'O'Brien'` ends the string after “O” and causes a syntax error. Write `'O''Brien'`.",
    },
  ],
  dialect: [
    {
      title: 'Concatenation, length and splitting',
      postgres: `SELECT first_name || ' ' || last_name,
       LENGTH(last_name),
       SPLIT_PART(email, '@', 2)
FROM customers;`,
      sqlServer: `SELECT first_name + ' ' + last_name,
       LEN(last_name),
       SUBSTRING(email, CHARINDEX('@', email) + 1, 100)
FROM customers;`,
      note: 'SQL Server uses `+` (or CONCAT) to join strings, `LEN` instead of LENGTH (LEN ignores trailing spaces), and `CHARINDEX` instead of POSITION. It has no SPLIT_PART; combine SUBSTRING and CHARINDEX. ILIKE does not exist: case sensitivity depends on the column collation.',
    },
  ],
  recap: {
    concepts: ['|| joins strings; NULL parts make the result NULL.', 'SPLIT_PART, SUBSTRING, LEFT and POSITION cut text.', 'LIKE is case-sensitive; ILIKE is not.'],
    syntax: ["SPLIT_PART(s, '@', 2)", 'UPPER(s), LOWER(s), INITCAP(s)', "s LIKE 'A%'", "s ILIKE '%pro%'"],
    takeaways: ['Check what a LIKE pattern really matches.', 'Double single quotes inside string literals.', 'Use CONCAT when parts may be NULL.'],
  },
  references: ['pgString', 'pgPattern', 'msStringFunctions'],
  related: ['null-handling', 'arithmetic-sorting'],
}
