import type { Lesson } from '../../types'

export const transactionsLesson: Lesson = {
  id: 'transactions',
  moduleId: 'advanced',
  number: '6.3',
  title: 'Transactions: BEGIN, COMMIT and ROLLBACK',
  summary: 'Group several changes so that they all succeed together or none of them happens, and undo work with ROLLBACK and savepoints.',
  topics: ['Understanding Transactions', 'BEGIN, COMMIT and ROLLBACK'],
  minutes: 18,
  intro: [
    {
      type: 'p',
      text: 'A **transaction** is a group of statements that the database treats as one unit: either **all** of them take effect, or **none** of them does. The classic example is moving stock or money: subtract from one place, add to another. If the system fails between the two updates, you must not end up with only half of the change.',
    },
    {
      type: 'p',
      text: '`BEGIN` starts a transaction. `COMMIT` makes all its changes permanent and visible to others. `ROLLBACK` cancels everything since BEGIN. Without BEGIN, PostgreSQL runs each statement in its own small transaction that commits automatically (“autocommit”).',
    },
    {
      type: 'callout',
      tone: 'info',
      title: 'Scope',
      text: 'Transactions are listed in HackerRank’s Intermediate Skills Directory but are not among the three stated test topics.',
    },
  ],
  concepts: [
    {
      id: 'acid',
      title: 'What transactions guarantee (ACID)',
      blocks: [
        {
          type: 'list',
          items: [
            '**Atomicity:** all or nothing.',
            '**Consistency:** constraints (keys, CHECKs) hold when the transaction ends.',
            '**Isolation:** other sessions do not see uncommitted changes.',
            '**Durability:** committed changes survive a crash.',
          ],
        },
      ],
    },
    {
      id: 'errors-savepoints',
      title: 'Errors and savepoints',
      blocks: [
        {
          type: 'p',
          text: 'If a statement fails inside a transaction, PostgreSQL marks the whole transaction as **aborted**: every following statement fails with “current transaction is aborted” until you run ROLLBACK. A **savepoint** is a bookmark inside a transaction: `ROLLBACK TO SAVEPOINT name` undoes only the work after the bookmark and keeps the transaction usable.',
        },
      ],
    },
    {
      id: 'in-querylab',
      title: 'Transactions in QueryLab',
      blocks: [
        {
          type: 'p',
          text: 'Lesson examples and exercises that contain BEGIN/COMMIT run on a throw-away copy of the database, so even COMMIT never changes anything permanent. In the **Playground** they act on your saved practice database: an open transaction is shown as “Transaction open” until you COMMIT or ROLLBACK.',
        },
      ],
    },
  ],
  syntax: {
    sql: `BEGIN;
  UPDATE ...;
  INSERT ...;
  SAVEPOINT step_1;
  DELETE ...;
  ROLLBACK TO SAVEPOINT step_1;   -- undo only the DELETE
COMMIT;                           -- or ROLLBACK to undo everything`,
    parts: [
      { part: 'BEGIN', meaning: 'Starts a transaction block. `START TRANSACTION` is the same.' },
      { part: 'COMMIT', meaning: 'Makes all changes permanent.' },
      { part: 'ROLLBACK', meaning: 'Cancels all changes since BEGIN.' },
      { part: 'SAVEPOINT / ROLLBACK TO SAVEPOINT', meaning: 'Partial undo inside a transaction.' },
    ],
  },
  examples: [
    {
      id: 'tx-rollback',
      title: 'ROLLBACK undoes everything',
      problem: 'Try a 10% price increase on Audio products, look at it, then cancel it and check the prices again.',
      tables: ['products'],
      sql: `BEGIN;
UPDATE products
SET unit_price = unit_price * 1.10
WHERE category_id = 4;
ROLLBACK;

SELECT product_name, unit_price
FROM products
WHERE category_id = 4
  AND unit_price > 250
ORDER BY unit_price DESC;`,
      explanation: 'The UPDATE changes 10 rows inside the transaction, but ROLLBACK cancels it. The final SELECT runs after the rollback and sees the original prices.',
      lineNotes: [
        { code: 'BEGIN;', note: 'Start a transaction.' },
        { code: 'UPDATE ... * 1.10', note: 'Changes 10 rows, but only inside the transaction.' },
        { code: 'ROLLBACK;', note: 'All changes since BEGIN are discarded.' },
      ],
      whyRows: 'With the original prices, three Audio products cost more than 250 (329.99, 299.99 and 279.99). After a committed 10% increase there would have been four (249.99 × 1.10 = 274.99 crosses the limit).',
      expect: { rowCount: 3, firstRow: ['Lumen Studio Monitors', '329.99'] },
    },
    {
      id: 'tx-commit',
      title: 'COMMIT: a stock transfer as one unit',
      problem: 'Move 5 units of stock from Nimbus Buds (27) to Nimbus Buds Pro (28) in one transaction.',
      tables: ['products'],
      sql: `BEGIN;
UPDATE products SET stock_quantity = stock_quantity - 5 WHERE product_id = 27;
UPDATE products SET stock_quantity = stock_quantity + 5 WHERE product_id = 28;
COMMIT;

SELECT product_id, product_name, stock_quantity
FROM products
WHERE product_id IN (27, 28)
ORDER BY product_id;`,
      explanation: 'Both updates belong to one transaction. If the second one failed, neither would be applied. After COMMIT both changes are permanent (here, on the temporary copy).',
      lineNotes: [
        { code: 'stock_quantity - 5 ... product_id = 27', note: 'Take 5 units from one product …' },
        { code: 'stock_quantity + 5 ... product_id = 28', note: '… and give them to the other.' },
        { code: 'COMMIT;', note: 'Both changes become permanent together.' },
      ],
      whyRows: 'Two rows. Nimbus Buds went from 328 to 323 units and Nimbus Buds Pro from 339 to 344: the total stock is unchanged.',
      expect: { rowCount: 2, firstRow: [27, 'Nimbus Buds', 323] },
    },
    {
      id: 'tx-savepoint',
      title: 'SAVEPOINT: undo only part of the work',
      problem: 'Add two new categories, change your mind about the second one, and keep the first.',
      tables: ['categories'],
      sql: `BEGIN;
INSERT INTO categories (category_id, category_name) VALUES (13, 'Wearables');
SAVEPOINT after_wearables;
INSERT INTO categories (category_id, category_name) VALUES (14, 'Drones');
ROLLBACK TO SAVEPOINT after_wearables;
COMMIT;

SELECT category_id, category_name
FROM categories
WHERE category_id >= 11
ORDER BY category_id;`,
      explanation: 'ROLLBACK TO SAVEPOINT undoes only the Drones insert. The transaction continues, and COMMIT keeps Wearables.',
      lineNotes: [
        { code: 'SAVEPOINT after_wearables;', note: 'A bookmark after the first insert.' },
        { code: 'ROLLBACK TO SAVEPOINT after_wearables;', note: 'Undo back to the bookmark only.' },
      ],
      whyRows: 'Categories 11 and 12 already existed; Wearables (13) was committed and Drones (14) was rolled back: 3 rows.',
      expect: { rowCount: 3, firstRow: [11, 'Office Supplies'] },
    },
  ],
  mistakes: [
    {
      title: 'Continuing after an error inside a transaction',
      explanation:
        'After a failed statement (here a duplicate category name), the transaction is aborted. You must ROLLBACK (or roll back to a savepoint) before doing anything else. In one batch, PostgreSQL stops at the first error.',
      wrongSql: `BEGIN;
INSERT INTO categories (category_id, category_name) VALUES (13, 'Audio');
SELECT COUNT(*) FROM categories;
COMMIT;`,
      fixedSql: `BEGIN;
INSERT INTO categories (category_id, category_name) VALUES (13, 'Smart Watches');
SELECT COUNT(*) AS categories FROM categories;
COMMIT;`,
      runnable: true,
    },
    {
      title: 'Forgetting COMMIT',
      explanation: 'Changes in an open transaction are invisible to other sessions and are lost if the session ends. In the Playground, the “Transaction open” badge reminds you to finish with COMMIT or ROLLBACK.',
    },
    {
      title: 'Very long transactions',
      explanation: 'Keeping a transaction open for a long time holds locks and blocks other users. Keep transactions short: begin, do the related changes, commit.',
    },
  ],
  dialect: [
    {
      title: 'BEGIN TRANSACTION and SAVE TRANSACTION',
      postgres: `BEGIN;
SAVEPOINT s1;
ROLLBACK TO SAVEPOINT s1;
COMMIT;`,
      sqlServer: `BEGIN TRANSACTION;
SAVE TRANSACTION s1;
ROLLBACK TRANSACTION s1;
COMMIT TRANSACTION;`,
      note: 'SQL Server uses `BEGIN TRANSACTION` (or `BEGIN TRAN`), `SAVE TRANSACTION name` for savepoints and `ROLLBACK TRANSACTION name` to return to one. In SQL Server a runtime error does not always abort the whole transaction; `SET XACT_ABORT ON` makes the behaviour closer to PostgreSQL.',
    },
  ],
  recap: {
    concepts: ['A transaction is all-or-nothing.', 'COMMIT makes changes permanent; ROLLBACK discards them.', 'Savepoints allow a partial rollback; an error aborts the transaction.'],
    syntax: ['BEGIN; ... COMMIT;', 'BEGIN; ... ROLLBACK;', 'SAVEPOINT s; ... ROLLBACK TO SAVEPOINT s;'],
    takeaways: ['Wrap related changes in one transaction.', 'After an error inside a transaction, roll back before continuing.', 'Keep transactions short.'],
  },
  references: ['pgTransactions', 'pgBegin', 'pgRollback', 'msTransactions'],
  related: ['views', 'indexes'],
}
