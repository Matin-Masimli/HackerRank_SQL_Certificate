import type { Lesson } from '../../types'

export const correlatedSubqueries: Lesson = {
  id: 'correlated-subqueries',
  moduleId: 'subqueries',
  number: '3.7',
  title: 'Correlated subqueries',
  summary: 'Compare each row with its own group: above its category average, the latest order of its customer, the top earner of its department.',
  topics: ['Correlated subqueries', 'Non-correlated subqueries'],
  minutes: 20,
  intro: [
    {
      type: 'p',
      text: 'A **correlated subquery** uses a value from the current row of the outer query. Think of it as a small question asked **once per outer row**: “what is the average price **in this product’s category**?”, “what is the latest order date **of this customer**?”.',
    },
    {
      type: 'p',
      text: 'This makes per-group comparisons easy, without GROUP BY in the outer query. Typical questions: rows above their group’s average, the maximum row in each group, rows that have a related row with special conditions (EXISTS).',
    },
  ],
  concepts: [
    {
      id: 'evaluation',
      title: 'How it is evaluated',
      blocks: [
        {
          type: 'list',
          ordered: true,
          items: [
            'PostgreSQL takes one row of the outer query, for example the product “Helix Fold” in category 2.',
            'It runs the subquery with the outer values filled in: `WHERE p2.category_id = 2`, giving the category average.',
            'It evaluates the outer condition for that row, then moves to the next row.',
          ],
        },
        {
          type: 'p',
          text: 'This is the **logical** model. The planner may turn the query into a join or cache results, but the result is always the same as this row-by-row evaluation.',
        },
      ],
    },
    {
      id: 'correlated-vs-not',
      title: 'Correlated vs non-correlated',
      blocks: [
        {
          type: 'table',
          headers: ['Non-correlated', 'Correlated'],
          rows: [
            ['Does not mention the outer query', 'Mentions an outer column (`p.category_id`)'],
            ['Can be run on its own', 'Cannot be run alone'],
            ['One result for the whole query', 'Conceptually one result per outer row'],
            ['“above the overall average”', '“above the average **of its own category**”'],
          ],
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT o.*
FROM table_x AS o
WHERE o.value > (SELECT AVG(i.value)
                 FROM table_x AS i
                 WHERE i.group_col = o.group_col);`,
    parts: [
      { part: 'table_x AS o / table_x AS i', meaning: 'Often the same table with two aliases: outer row and inner rows.' },
      { part: 'i.group_col = o.group_col', meaning: 'The correlation: restricts the inner query to the outer row’s group.' },
      { part: 'AVG / MAX / COUNT', meaning: 'The per-group value the outer row is compared with.' },
    ],
  },
  examples: [
    {
      id: 'cs-above-category-avg',
      title: 'Products priced above their category average',
      problem: 'For smartphones and monitors, which products are more expensive than the average of their own category?',
      tables: ['products'],
      sql: `SELECT p.product_name,
       p.category_id,
       p.unit_price,
       (SELECT ROUND(AVG(p2.unit_price), 2)
        FROM products AS p2
        WHERE p2.category_id = p.category_id) AS category_avg
FROM products AS p
WHERE p.category_id IN (2, 5)
  AND p.unit_price > (SELECT AVG(p2.unit_price)
                      FROM products AS p2
                      WHERE p2.category_id = p.category_id)
ORDER BY p.category_id, p.unit_price DESC;`,
      explanation:
        'Both subqueries are correlated on `p.category_id`. For each product they compute the average of that product’s category: one subquery to filter, one to display the value.',
      lineNotes: [
        { code: 'WHERE p2.category_id = p.category_id', note: 'Same category as the current outer product.' },
        { code: 'p.unit_price > (SELECT AVG ...)', note: 'Compare with the category average, not the overall one.' },
      ],
      whyRows:
        'The smartphone average is 786.66 and four phones are above it; the monitor average is 433.74 and three monitors are above it: 7 rows.',
      expect: { rowCount: 7, firstRow: ['Helix Fold', 2, '1599.99', '786.66'] },
    },
    {
      id: 'cs-department-top',
      title: 'Employees who earn more than their department average',
      problem: 'HR wants to see who is paid above the average of their own department.',
      tables: ['employees'],
      sql: `SELECT e.first_name || ' ' || e.last_name AS employee,
       e.department_id,
       e.salary
FROM employees AS e
WHERE e.salary > (SELECT AVG(e2.salary)
                  FROM employees AS e2
                  WHERE e2.department_id = e.department_id)
ORDER BY e.department_id, e.salary DESC;`,
      explanation:
        'For each employee, the subquery computes the average salary of their department. The contractor has a NULL department: `e2.department_id = NULL` matches nobody, the average is NULL, and the comparison is not true, so he is not returned.',
      lineNotes: [{ code: 'e2.department_id = e.department_id', note: 'Average of the same department only.' }],
      whyRows:
        'Eight employees earn more than their department average: in Sales three people (the VP and the two managers), and in every other staffed department the head of the department.',
      expect: { rowCount: 8, firstRow: ['Eleanor Vance', 1, '215000.00'] },
    },
    {
      id: 'cs-max-per-group',
      title: 'The most expensive product in each category',
      problem: 'Show the most expensive product of every category.',
      tables: ['products'],
      sql: `SELECT p.category_id,
       p.product_name,
       p.unit_price
FROM products AS p
WHERE p.unit_price = (SELECT MAX(p2.unit_price)
                      FROM products AS p2
                      WHERE p2.category_id = p.category_id)
ORDER BY p.category_id;`,
      explanation:
        'A product is kept when its price equals the maximum price of its own category. This “row with the group maximum” pattern is a classic intermediate test question. If two products shared the top price, both would be returned.',
      lineNotes: [{ code: 'p.unit_price = (SELECT MAX(...) ... )', note: 'Keep the row(s) that hold the maximum of the group.' }],
      whyRows:
        '11 categories have products, so 11 rows. Gift Cards has no products, and the two products without a category are excluded because `p2.category_id = NULL` never matches.',
      expect: { rowCount: 11, firstRow: [1, 'Kestrel Studio 16', '2199.99'] },
    },
  ],
  mistakes: [
    {
      title: 'Forgetting the correlation condition',
      explanation:
        'Without `WHERE p2.category_id = p.category_id`, the subquery computes the overall maximum and returns only the single most expensive product.',
      wrongSql: `SELECT p.category_id, p.product_name, p.unit_price
FROM products p
WHERE p.unit_price = (SELECT MAX(p2.unit_price) FROM products p2);`,
      fixedSql: `SELECT p.category_id, p.product_name, p.unit_price
FROM products p
WHERE p.unit_price = (SELECT MAX(p2.unit_price) FROM products p2
                      WHERE p2.category_id = p.category_id);`,
      runnable: true,
    },
    {
      title: 'Using the same alias inside and outside',
      explanation:
        'In `FROM products p WHERE ... (SELECT AVG(unit_price) FROM products WHERE category_id = category_id)`, both `category_id` refer to the **inner** table, so the condition is always true and the subquery becomes the overall average. Give the inner table its own alias and qualify both sides.',
      wrongSql: `SELECT COUNT(*) AS products_found
FROM products p
WHERE unit_price > (SELECT AVG(unit_price) FROM products WHERE category_id = category_id);`,
      fixedSql: `SELECT COUNT(*) AS products_found
FROM products p
WHERE p.unit_price > (SELECT AVG(p2.unit_price) FROM products p2 WHERE p2.category_id = p.category_id);`,
      runnable: true,
    },
    {
      title: 'Performance on very large tables',
      explanation:
        'A correlated subquery may run once per outer row. On large tables, a join with a pre-aggregated derived table (GROUP BY category) or a window function can be faster. On querylab_db the difference is not noticeable.',
    },
  ],
  recap: {
    concepts: [
      'A correlated subquery refers to columns of the current outer row.',
      'It is conceptually evaluated once per outer row.',
      'It is ideal for “compared with its own group” questions.',
    ],
    syntax: ['WHERE x > (SELECT AVG(i.x) FROM t i WHERE i.g = o.g)', 'WHERE x = (SELECT MAX(i.x) FROM t i WHERE i.g = o.g)'],
    takeaways: [
      'Always use separate aliases for the inner and outer copies.',
      'Check the correlation condition first when results look wrong.',
      'Rows with a NULL group value never match an equality correlation.',
    ],
  },
  references: ['pgSubquery', 'pgScalarSubquery', 'msSubqueries'],
  related: ['understanding-subqueries', 'exists', 'nested-aggregate-subqueries'],
}
