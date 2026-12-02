import type { Lesson } from '../../types'

export const selfJoin: Lesson = {
  id: 'self-join',
  moduleId: 'joins',
  number: '1.5',
  title: 'SELF JOIN',
  summary: 'Join a table to itself to follow a hierarchy (employee → manager) or to compare rows of the same table.',
  topics: ['SELF JOIN'],
  minutes: 16,
  intro: [
    {
      type: 'p',
      text: 'A **self join** joins a table to itself. There is no special keyword: you write the same table twice in FROM and give each copy a **different alias**. The aliases let you treat the two copies as two separate tables.',
    },
    {
      type: 'p',
      text: 'Self joins solve two kinds of problems. First, **hierarchies** stored in one table: `employees.manager_id` points to another row of `employees`, so “employee with manager name” needs the table twice. Second, **comparing rows** with other rows of the same table: customers who live in the same city, products cheaper than another product, orders placed on the same day.',
    },
  ],
  concepts: [
    {
      id: 'self-join-roles',
      title: 'Give each copy a role',
      blocks: [
        {
          type: 'p',
          text: 'Name the aliases after the role each copy plays: `e` for the employee, `m` for the manager. Then the join condition reads like a sentence: `ON m.employee_id = e.manager_id` means “the manager is the employee whose id is in my manager_id column”.',
        },
        {
          type: 'callout',
          tone: 'tip',
          text: 'Use LEFT JOIN when the top of the hierarchy must stay in the result. The CEO has `manager_id` = NULL, so an inner self join drops the CEO.',
        },
      ],
    },
    {
      id: 'pairs',
      title: 'Pairs without duplicates',
      blocks: [
        {
          type: 'p',
          text: 'When you compare rows with each other (for example, two customers in the same city), a plain equality condition returns each pair twice (A–B and B–A) and also pairs every row with itself (A–A). Add `a.customer_id < b.customer_id` to keep each pair exactly once.',
        },
      ],
    },
  ],
  syntax: {
    sql: `SELECT e.first_name AS employee,
       m.first_name AS manager
FROM employees AS e
LEFT JOIN employees AS m
  ON m.employee_id = e.manager_id;`,
    parts: [
      { part: 'employees AS e', meaning: 'First copy: plays the role of the employee.' },
      { part: 'employees AS m', meaning: 'Second copy of the same table: plays the role of the manager.' },
      { part: 'ON m.employee_id = e.manager_id', meaning: 'Follows the self-reference from employee to manager.' },
      { part: 'a.id < b.id', meaning: 'When pairing rows: keeps each pair once and never pairs a row with itself.' },
    ],
  },
  examples: [
    {
      id: 'sj-managers',
      title: 'Employees with their manager’s name',
      problem: 'Create a reporting-line list for the Executive department and the department heads, including the CEO, who reports to nobody.',
      tables: ['employees'],
      sql: `SELECT e.employee_id,
       e.first_name || ' ' || e.last_name AS employee,
       m.first_name || ' ' || m.last_name AS manager
FROM employees AS e
LEFT JOIN employees AS m
  ON m.employee_id = e.manager_id
WHERE e.employee_id <= 5 OR e.department_id = 1
ORDER BY e.employee_id;`,
      explanation:
        'For each employee row (`e`), the join finds the row whose `employee_id` equals `e.manager_id` and takes the name from that second copy (`m`). LEFT JOIN keeps the CEO, whose manager_id is NULL.',
      lineNotes: [
        { code: 'FROM employees AS e', note: 'The employee we are describing.' },
        { code: 'LEFT JOIN employees AS m', note: 'The same table again, as the manager.' },
        { code: 'ON m.employee_id = e.manager_id', note: 'The manager row is the one whose id is stored in `e.manager_id`.' },
      ],
      whyRows:
        'Employees 1–5 are the CEO and the four directors, and employee 23 (Samuel Price) also works in the Executive department: 6 rows. Eleanor Vance (1) has no manager, so her manager column is NULL; all others report to her.',
      expect: { rowCount: 6, firstRow: [1, 'Eleanor Vance', null] },
    },
    {
      id: 'sj-three-levels',
      title: 'Two steps up the hierarchy',
      problem: 'For everyone in Sales, show their manager and their manager’s manager (the “skip-level” manager).',
      tables: ['employees'],
      sql: `SELECT e.first_name || ' ' || e.last_name AS employee,
       m.first_name || ' ' || m.last_name AS manager,
       s.first_name || ' ' || s.last_name AS skip_level_manager
FROM employees AS e
JOIN employees AS m ON m.employee_id = e.manager_id
JOIN employees AS s ON s.employee_id = m.manager_id
WHERE e.department_id = 2
ORDER BY e.employee_id;`,
      explanation:
        'The table appears three times. The second join starts from the manager copy (`m.manager_id`) to reach the manager’s manager (`s`). Each extra level of the hierarchy needs one more copy of the table.',
      lineNotes: [
        { code: 'JOIN employees AS m ON m.employee_id = e.manager_id', note: 'Step 1: employee → manager.' },
        { code: 'JOIN employees AS s ON s.employee_id = m.manager_id', note: 'Step 2: manager → manager’s manager.' },
        { code: 'WHERE e.department_id = 2', note: 'Sales employees only.' },
      ],
      whyRows:
        'Sales has 11 employees. Marcus Reid (the VP of Sales) reports directly to the CEO, whose manager is NULL, so the second inner join finds no row and drops him. The other 10 have two levels above them, giving 10 rows.',
      expect: { rowCount: 10, firstRow: ['Daniel Hughes', 'Marcus Reid', 'Eleanor Vance'] },
    },
    {
      id: 'sj-same-city',
      title: 'Pairs of customers in the same city',
      problem: 'A local event in Mumbai is planned for customers who could share transport. List every pair of customers who live in Mumbai, each pair once.',
      tables: ['customers'],
      sql: `SELECT a.customer_id AS customer_a,
       a.first_name || ' ' || a.last_name AS name_a,
       b.customer_id AS customer_b,
       b.first_name || ' ' || b.last_name AS name_b
FROM customers AS a
JOIN customers AS b
  ON a.city = b.city
 AND a.customer_id < b.customer_id
WHERE a.city = 'Mumbai'
ORDER BY customer_a, customer_b;`,
      explanation:
        'Both copies must have the same city. The extra condition `a.customer_id < b.customer_id` removes self-pairs (A–A) and keeps only one direction of each pair (A–B, not B–A).',
      lineNotes: [
        { code: 'ON a.city = b.city', note: 'Same city.' },
        { code: 'AND a.customer_id < b.customer_id', note: 'Each pair once, no customer paired with themself.' },
      ],
      whyRows:
        'Four customers live in Mumbai. The number of distinct pairs of 4 people is 4 × 3 / 2 = 6, so the result has 6 rows. Without the `<` condition you would get 16 rows (4 × 4).',
      expect: { rowCount: 6, firstRow: [113, "Patricia O'Brien", 186, 'Pierre White'] },
    },
  ],
  mistakes: [
    {
      title: 'Using the same alias twice',
      explanation: 'Each copy of the table needs its own alias. `FROM employees e JOIN employees e` fails because PostgreSQL cannot tell the copies apart.',
      wrongSql: `SELECT e.first_name
FROM employees e
JOIN employees e ON e.employee_id = e.manager_id;`,
      fixedSql: `SELECT e.first_name, m.first_name AS manager
FROM employees e
JOIN employees m ON m.employee_id = e.manager_id;`,
      runnable: true,
    },
    {
      title: 'Reversing the direction of the hierarchy',
      explanation:
        '`ON m.manager_id = e.employee_id` finds the people who report to `e` (subordinates), not `e`’s manager. Read the condition aloud: the manager is the row whose **employee_id** equals my **manager_id**.',
      wrongSql: `SELECT e.first_name AS employee, m.first_name AS "manager?"
FROM employees e
JOIN employees m ON m.manager_id = e.employee_id
WHERE e.employee_id = 16;`,
      fixedSql: `SELECT e.first_name AS employee, m.first_name AS manager
FROM employees e
JOIN employees m ON m.employee_id = e.manager_id
WHERE e.employee_id = 16;`,
      runnable: true,
    },
    {
      title: 'Counting every pair twice',
      explanation: 'Pairing rows with `a.city = b.city` alone also returns A–A and both A–B and B–A. Use `a.id < b.id` (or `<>` if you really want both directions).',
    },
  ],
  recap: {
    concepts: [
      'A self join uses the same table twice with two different aliases.',
      'Hierarchies are followed with `ON m.id = e.manager_id`; each level needs one more copy.',
      '`a.id < b.id` returns each pair of rows once.',
    ],
    syntax: ['FROM employees e LEFT JOIN employees m ON m.employee_id = e.manager_id', 'ON a.city = b.city AND a.customer_id < b.customer_id'],
    takeaways: [
      'Name aliases after their role (employee, manager) to avoid reversing the join.',
      'Use LEFT JOIN when the top of the hierarchy must appear.',
      'Remove self-pairs and mirrored pairs with a `<` condition.',
    ],
  },
  references: ['pgJoinedTables', 'msFrom'],
  related: ['join-fundamentals', 'multi-table-joins'],
}
