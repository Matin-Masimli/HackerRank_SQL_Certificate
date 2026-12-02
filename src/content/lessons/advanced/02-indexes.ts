import type { Lesson } from '../../types'

export const indexesLesson: Lesson = {
  id: 'indexes',
  moduleId: 'advanced',
  number: '6.2',
  title: 'Indexes: purpose and creation',
  summary: 'Understand what an index is, when it helps, how to create one, and how to check with EXPLAIN whether PostgreSQL uses it.',
  topics: ['Understanding Indexes and their purpose', 'Creating basic indexes'],
  minutes: 18,
  intro: [
    {
      type: 'p',
      text: 'An **index** is an extra data structure that lets the database find rows by a column’s value without reading the whole table, like the index at the back of a book. Without an index on `orders.customer_id`, finding the orders of customer 69 means checking all 900 orders (a **sequential scan**). With an index, PostgreSQL jumps straight to the matching rows.',
    },
    {
      type: 'p',
      text: 'Indexes speed up WHERE filters, joins and ORDER BY on the indexed columns. They cost disk space and make INSERT, UPDATE and DELETE a little slower, because every index must be updated too. So you index the columns that queries search on often, not every column.',
    },
    {
      type: 'callout',
      tone: 'info',
      title: 'Scope',
      text: 'Indexes are listed in HackerRank’s Intermediate Skills Directory but are not one of the three stated certification topics.',
    },
  ],
  concepts: [
    {
      id: 'automatic-indexes',
      title: 'Indexes you already have',
      blocks: [
        {
          type: 'p',
          text: 'PostgreSQL automatically creates a unique index for every PRIMARY KEY and UNIQUE constraint. It does **not** create indexes for foreign keys. In querylab_db, `orders.customer_id` and `order_items.product_id` have no index yet, although they are used in almost every join.',
        },
      ],
    },
    {
      id: 'kinds',
      title: 'Common kinds of index',
      blocks: [
        {
          type: 'table',
          headers: ['Kind', 'Example', 'Use'],
          rows: [
            ['Single column', '`CREATE INDEX ON orders (customer_id)`', 'Filters and joins on one column.'],
            ['Composite', '`CREATE INDEX ON orders (customer_id, order_date)`', 'Filters on the first column, or on both. Column order matters.'],
            ['Unique', '`CREATE UNIQUE INDEX ON customers (LOWER(email))`', 'Enforces uniqueness (here: case-insensitively).'],
            ['Expression', '`... ON customers (LOWER(email))`', 'Queries that filter on the same expression.'],
            ['Partial', "`... ON payments (order_id) WHERE payment_status <> 'completed'`", 'Index only a small, frequently searched subset.'],
          ],
        },
      ],
    },
    {
      id: 'explain',
      title: 'EXPLAIN: does the query use the index?',
      blocks: [
        {
          type: 'p',
          text: '`EXPLAIN` shows the plan PostgreSQL chooses, without running the query. `Seq Scan` means the whole table is read; `Index Scan` or `Bitmap Index Scan` means an index is used. On small tables a sequential scan can be cheaper, so PostgreSQL may ignore an index; that is normal. Statistics from `ANALYZE` help the planner decide.',
        },
      ],
    },
  ],
  syntax: {
    sql: `CREATE [UNIQUE] INDEX index_name
ON table_name (column1 [, column2 ...]);

CREATE INDEX index_name ON table_name (expression)
WHERE condition;          -- partial index

DROP INDEX index_name;

EXPLAIN SELECT ... ;      -- show the plan`,
    parts: [
      { part: 'index_name', meaning: 'Choose a descriptive name, e.g. idx_orders_customer_id.' },
      { part: '(column1, column2)', meaning: 'Composite index; useful when queries filter on column1 (and optionally column2).' },
      { part: 'UNIQUE', meaning: 'Also enforces that no two rows have the same value.' },
      { part: 'WHERE condition', meaning: 'Partial index: only rows matching the condition are indexed.' },
    ],
  },
  examples: [
    {
      id: 'ix-list-indexes',
      title: 'Listing the indexes of a table',
      problem: 'Which indexes exist on orders right now?',
      tables: ['orders'],
      sql: `SELECT indexname,
       indexdef
FROM pg_indexes
WHERE tablename = 'orders'
ORDER BY indexname;`,
      explanation: 'The system view `pg_indexes` lists every index with its CREATE statement. Only the primary key index exists on orders.',
      lineNotes: [{ code: 'FROM pg_indexes', note: 'A catalog view provided by PostgreSQL.' }],
      whyRows: 'One row: `orders_pkey`, created automatically for the primary key. The foreign keys customer_id and sales_rep_id are not indexed.',
      expect: { rowCount: 1, firstRow: ['orders_pkey', 'CREATE UNIQUE INDEX orders_pkey ON public.orders USING btree (order_id)'] },
    },
    {
      id: 'ix-explain-before',
      title: 'EXPLAIN without an index',
      problem: 'How does PostgreSQL find the orders of customer 69 today?',
      tables: ['orders'],
      sql: `EXPLAIN (COSTS OFF)
SELECT *
FROM orders
WHERE customer_id = 69;`,
      explanation: '`COSTS OFF` hides the cost estimates so the plan is easy to read. With no index on customer_id, the only option is to read every row and test the filter.',
      lineNotes: [{ code: 'EXPLAIN (COSTS OFF)', note: 'Shows the plan only; the query is not executed.' }],
      whyRows: 'A two-line plan: a `Seq Scan on orders` with the filter `customer_id = 69`.',
      expect: { rowCount: 2, firstRow: ['Seq Scan on orders'] },
    },
    {
      id: 'ix-explain-after',
      title: 'Create an index, then EXPLAIN again',
      problem: 'Add an index on orders.customer_id and check that the plan changes.',
      tables: ['orders'],
      sql: `CREATE INDEX idx_orders_customer_id ON orders (customer_id);
ANALYZE orders;

EXPLAIN (COSTS OFF)
SELECT *
FROM orders
WHERE customer_id = 69;`,
      explanation: 'After the index exists (and statistics are refreshed with ANALYZE), PostgreSQL looks up the matching row locations in the index first (Bitmap Index Scan) and then fetches only those rows from the table (Bitmap Heap Scan).',
      lineNotes: [
        { code: 'CREATE INDEX idx_orders_customer_id ON orders (customer_id)', note: 'A B-tree index on the foreign key.' },
        { code: 'ANALYZE orders', note: 'Refreshes statistics used by the planner.' },
        { code: 'Bitmap Index Scan on idx_orders_customer_id', note: 'The plan now uses the index.' },
      ],
      whyRows: 'A four-line plan that mentions idx_orders_customer_id. In this lesson the index is created on a temporary copy and disappears after the run.',
      expect: { rowCount: 4, firstRow: ['Bitmap Heap Scan on orders'] },
    },
  ],
  mistakes: [
    {
      title: 'Indexing every column',
      explanation: 'Each index slows down writes and uses space. Index columns that are frequently filtered, joined or sorted on, especially foreign keys of large tables.',
    },
    {
      title: 'Wrong column order in a composite index',
      explanation: 'An index on (order_date, customer_id) helps “orders of customer 69” much less than an index on (customer_id, order_date). Put the column you filter by equality first.',
    },
    {
      title: 'Expecting an index to be used for every query',
      explanation:
        'Wrapping the column in a function (`WHERE LOWER(email) = ...`) cannot use a plain index on email. Either create an expression index on `LOWER(email)` or compare the column directly. On tiny tables PostgreSQL may still prefer a sequential scan.',
    },
    {
      title: 'Duplicate index names',
      explanation: 'Index names must be unique within a schema. Creating the same name twice fails with “relation already exists”.',
      wrongSql: `CREATE INDEX idx_orders_customer_id ON orders (customer_id);
CREATE INDEX idx_orders_customer_id ON orders (customer_id);`,
      fixedSql: `CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders (customer_id);
SELECT indexname FROM pg_indexes WHERE tablename = 'orders' ORDER BY indexname;`,
      runnable: true,
    },
  ],
  dialect: [
    {
      title: 'Clustered and non-clustered indexes in SQL Server',
      postgres: `CREATE INDEX idx_orders_customer_id ON orders (customer_id);`,
      sqlServer: `CREATE NONCLUSTERED INDEX idx_orders_customer_id
ON orders (customer_id)
INCLUDE (order_date);`,
      note: 'In SQL Server the primary key is by default a **clustered** index (the table is stored in key order); other indexes are non-clustered and can INCLUDE extra columns. PostgreSQL tables are not clustered by default; it also supports `INCLUDE` since version 11. Execution plans are shown with “Display Estimated Execution Plan” or `SET SHOWPLAN_TEXT ON`.',
    },
  ],
  recap: {
    concepts: ['An index lets PostgreSQL find rows without scanning the whole table.', 'Primary keys and UNIQUE constraints are indexed automatically; foreign keys are not.', 'EXPLAIN shows whether a query uses an index.'],
    syntax: ['CREATE INDEX idx_name ON t (col)', 'CREATE UNIQUE INDEX ... ON t (LOWER(col))', 'EXPLAIN (COSTS OFF) SELECT ...'],
    takeaways: ['Index frequently filtered and joined columns, especially foreign keys.', 'Indexes speed up reads but slow down writes.', 'Check plans with EXPLAIN instead of guessing.'],
  },
  references: ['pgIndexes', 'pgCreateIndex', 'pgExplain', 'msCreateIndex'],
  related: ['views', 'transactions'],
}
