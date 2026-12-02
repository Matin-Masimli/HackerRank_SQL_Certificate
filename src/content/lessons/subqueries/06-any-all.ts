import type { Lesson } from '../../types'

export const anyAll: Lesson = {
  id: 'any-all',
  moduleId: 'subqueries',
  number: '3.6',
  title: 'ANY and ALL',
  summary: 'Compare a value with every value of a subquery: greater than any of them, or greater than all of them.',
  topics: ['ANY and ALL'],
  minutes: 14,
  intro: [
    {
      type: 'p',
      text: '`ANY` and `ALL` combine a comparison operator (`=`, `<>`, `<`, `>`, `<=`, `>=`) with a multiple-row subquery. `x > ANY (subquery)` is true when x is greater than **at least one** returned value. `x > ALL (subquery)` is true when x is greater than **every** returned value. `SOME` is another name for ANY.',
    },
    {
      type: 'p',
      text: 'They are handy for questions like “products more expensive than every tablet” or “sales staff who earn more than someone in Marketing”. The same results can usually be written with MAX or MIN, which many people find easier to read.',
    },
  ],
  concepts: [
    {
      id: 'equivalents',
      title: 'ANY and ALL as MIN and MAX',
      blocks: [
        {
          type: 'table',
          headers: ['Expression', 'Same as (when the list has no NULLs and is not empty)'],
          rows: [
            ['x > ALL (list)', 'x > MAX(list)'],
            ['x > ANY (list)', 'x > MIN(list)'],
            ['x < ALL (list)', 'x < MIN(list)'],
            ['x < ANY (list)', 'x < MAX(list)'],
            ['x = ANY (list)', 'x IN (list)'],
            ['x <> ALL (list)', 'x NOT IN (list)'],
          ],
        },
      ],
    },
    {
      id: 'edge-cases',
      title: 'Edge cases: empty lists and NULLs',
      blocks: [
        {
          type: 'list',
          items: [
            '**Empty subquery:** `x > ALL (empty)` is **true** for every row (there is nothing to be smaller than), while `x > ANY (empty)` is false. The MAX version behaves differently: `x > (SELECT MAX(...))` over no rows compares with NULL and returns nothing.',
            '**NULL in the list:** ALL can no longer be true (like NOT IN), and ANY can no longer be false. Filter NULLs out when the column is nullable.',
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `WHERE value > ALL (SELECT col FROM t WHERE ...)
WHERE value > ANY (SELECT col FROM t WHERE ...)
WHERE value = ANY (SELECT col FROM t WHERE ...)  -- same as IN`,
    parts: [
      { part: 'operator ALL ( ... )', meaning: 'The comparison must hold for every returned value.' },
      { part: 'operator ANY ( ... )', meaning: 'The comparison must hold for at least one returned value. SOME = ANY.' },
    ],
  },
  examples: [
    {
      id: 'aa-above-all-tablets',
      title: '> ALL: more expensive than every tablet',
      problem: 'The premium range is defined as products that cost more than the most expensive tablet. List them.',
      tables: ['products', 'categories'],
      sql: `SELECT p.product_name,
       p.unit_price
FROM products AS p
WHERE p.unit_price > ALL (SELECT p2.unit_price
                          FROM products AS p2
                          JOIN categories AS c ON c.category_id = p2.category_id
                          WHERE c.category_name = 'Tablets')
ORDER BY p.unit_price DESC;`,
      explanation:
        'The subquery returns the 8 tablet prices. A product passes only if its price is greater than **each** of them, which means greater than the highest tablet price (999.99).',
      lineNotes: [
        { code: '> ALL ( ... )', note: 'Greater than every value in the list.' },
        { code: 'p2 / c', note: 'Separate aliases for the inner query.' },
      ],
      whyRows: 'Eight products cost more than 999.99, the price of the Aurora Tab 12 Pro: five laptops, two phones and the Aurora 27in Studio Display.',
      expect: { rowCount: 8, firstRow: ['Kestrel Studio 16', '2199.99'] },
    },
    {
      id: 'aa-any-salary',
      title: '> ANY: earning more than someone in Marketing',
      problem: 'Which Sales employees earn more than at least one Marketing employee?',
      tables: ['employees'],
      sql: `SELECT e.first_name,
       e.last_name,
       e.salary
FROM employees AS e
WHERE e.department_id = 2
  AND e.salary > ANY (SELECT salary
                      FROM employees
                      WHERE department_id = 3)
ORDER BY e.salary DESC;`,
      explanation:
        'Marketing salaries are 142,000, 71,000 and 62,000. “More than any of them” means more than the smallest one, 62,000.',
      lineNotes: [{ code: '> ANY ( ... )', note: 'Greater than at least one value: here, greater than 62,000.' }],
      whyRows: 'Seven Sales employees earn more than 62,000. The four lowest-paid reps (Lucas, Noah, Emma and Hannah) do not.',
      expect: { rowCount: 7, firstRow: ['Marcus', 'Reid', '168000.00'] },
    },
    {
      id: 'aa-office-cheaper',
      title: '< ANY: office supplies cheaper than some accessory',
      problem: 'Which office supplies cost less than at least one accessory?',
      tables: ['products'],
      sql: `SELECT p.product_name,
       p.unit_price
FROM products AS p
WHERE p.category_id = 11
  AND p.unit_price < ANY (SELECT unit_price
                          FROM products
                          WHERE category_id = 6)
ORDER BY p.unit_price;`,
      explanation: '“Less than any accessory price” means less than the **most expensive** accessory (69.99).',
      lineNotes: [{ code: '< ANY ( ... )', note: 'Equivalent to `< (SELECT MAX(unit_price) ...)`.' }],
      whyRows: 'Seven of the nine office products cost less than 69.99; the laser printer and the paper shredder do not.',
      expect: { rowCount: 7, firstRow: ['Quill Notebook A5', '5.99'] },
    },
  ],
  mistakes: [
    {
      title: 'ALL over an empty subquery is always true',
      explanation:
        'Gift Cards has no products, so the subquery is empty and `> ALL` is true for every product: the query returns all 100 products. If an empty list is possible, use `> (SELECT MAX(...))` or add an EXISTS check.',
      wrongSql: `SELECT COUNT(*) AS products_found
FROM products p
WHERE p.unit_price > ALL (SELECT unit_price FROM products WHERE category_id = 12);`,
      fixedSql: `SELECT COUNT(*) AS products_found
FROM products p
WHERE p.unit_price > (SELECT MAX(unit_price) FROM products WHERE category_id = 12);`,
      runnable: true,
    },
    {
      title: 'Mixing up ANY and ALL',
      explanation:
        'Read them aloud: “greater than **all** of them” (bigger than the biggest) vs “greater than **any** one of them” (bigger than the smallest). Swapping them changes the result completely.',
    },
  ],
  dialect: [
    {
      title: 'ANY with arrays (PostgreSQL only)',
      postgres: `SELECT * FROM orders
WHERE order_status = ANY (ARRAY['pending', 'processing']);`,
      sqlServer: `SELECT * FROM orders
WHERE order_status IN ('pending', 'processing');`,
      note: 'PostgreSQL also accepts an array on the right of ANY/ALL. SQL Server supports ANY/SOME/ALL only with subqueries; use IN for literal lists.',
    },
  ],
  recap: {
    concepts: [
      '`> ALL` means greater than every value; `> ANY` means greater than at least one.',
      '`= ANY` is IN; `<> ALL` is NOT IN.',
      'ALL over an empty list is true; NULLs in the list break ALL.',
    ],
    syntax: ['WHERE x > ALL (SELECT ...)', 'WHERE x < ANY (SELECT ...)'],
    takeaways: [
      'Translate ANY/ALL to MIN/MAX in your head to check the logic.',
      'Beware of empty subqueries with ALL.',
      'Prefer MAX/MIN versions when you want an empty list to return nothing.',
    ],
  },
  references: ['pgSubquery', 'msSubqueries'],
  related: ['subqueries-where', 'in-not-in'],
}
