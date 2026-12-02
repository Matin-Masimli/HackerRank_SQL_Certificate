# QueryLab — Interactive SQL Intermediate learning platform

QueryLab teaches intermediate SQL and prepares you for the **HackerRank SQL (Intermediate)**
certification. A real **PostgreSQL 18** database runs inside your browser (PGlite, WebAssembly):
every lesson example, exercise and mock-exam answer is executed for real. No server, no account,
no AI API.

## Features

- **34 lessons in 6 modules** covering all 56 curriculum topics. Each lesson has an introduction,
  annotated syntax, 2–3 live examples (problem, tables, SQL, real output, explanation, line notes,
  “why these rows”), common mistakes with runnable wrong/correct versions, SQL Server notes where
  relevant, a summary and official references.
- **102 original exercises** (easy / medium / hard). Answers are graded by **comparing result
  sets**, not SQL text: duplicates respected, order enforced only when the task requires it,
  NULL-aware, numeric tolerance. Feedback explains errors, wrong structure, missing and unexpected
  rows. Progressive hints and a solution with explanation and pitfalls.
- **Mock exam**: 4 original two-question sets (medium + hard), 35-minute countdown that survives
  reloads, per-question submit, auto-submit at 0:00, detailed review.
- **SQL Playground**: CodeMirror 6 editor (highlighting, line numbers, schema autocomplete,
  Ctrl/Cmd+Enter), run selection, real results with NULL markers, readable errors with tips,
  sample queries. The practice database is saved in IndexedDB; one click restores it.
- **Database Explorer**: live schema from the PostgreSQL catalog, columns, types, keys, checks,
  indexes, data preview, relationships and an interactive ER diagram; download `schema.sql` and
  `seed.sql`.
- **Progress tracking** in local storage: completed lessons, attempts and accuracy per topic,
  recent lessons, mock-exam history and a dashboard that recommends what to study next.
- Dark-first design with light and system themes, Ctrl+K search, responsive layouts, keyboard and
  screen-reader support, reduced-motion support.

## Certification scope (checked 2026-12-02)

| Source | Says |
| --- | --- |
| [Certification page](https://www.hackerrank.com/skills-verification/sql_intermediate) | 35-minute assessment, 2 questions |
| [Help center](https://help.hackerrank.com/articles/2563639100) | SQL (Intermediate): complex joins, unions, and sub-queries |
| [Skills Directory](https://www.hackerrank.com/skills-directory/sql_intermediate) | Subqueries, grouping & aggregation, indexes, views, transactions |

Modules 1–3 are the stated test topics; modules 4 and 6 come from the Skills Directory; module 5 is
supporting knowledge. The app labels each module accordingly. None of the official pages states the
SQL dialect used in the test; QueryLab uses PostgreSQL and shows SQL Server differences where they
matter. Practice and mock questions are original, not copies of HackerRank questions.

## Getting started

Requirements: **Node.js 20.19+ or 22.12+** (developed with Node 24) and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

The first visit creates the practice database in the browser (a few seconds). Use a recent
Chromium, Firefox or Safari.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check only |
| `npm test` | Run the test suite (Vitest + real PGlite in Node) |
| `npm run seed` | Regenerate `database/seed.sql` (deterministic) |
| `npm run sql -- "<query>"` | Run SQL against a fresh copy of the database in Node |

`dist/` is a static site. Any static host works if it serves `index.html` for unknown paths
(SPA fallback), because the app uses browser-history routes.

## Tests

`npm test` runs 290+ checks against a real PostgreSQL (PGlite) in Node:

- `tests/seed.test.ts`: row counts and every teaching edge case of the dataset, internal
  consistency (dates, payment totals), and database reset.
- `tests/engine.test.ts`: the result comparator, SQL text helpers, the runner (isolation,
  per-statement row counts, readable errors) and grading by result.
- `tests/content.test.ts`: curriculum structure; **every lesson example** runs and matches its
  documented row count / first row; **every exercise and mock question**: the reference solution
  runs, returns the documented rows and columns, is accepted by the grader, and every listed
  wrong answer is rejected.
- `tests/report.test.ts` (skipped by default): prints real outputs for authoring.
  `REPORT=out.txt FILTER=joins npx vitest run tests/report.test.ts`

## Project structure

```
database/            schema.sql, seed.sql (generated), README.md
scripts/             generate-seed.mjs (deterministic data), sql.mjs (dev helper)
src/
  db/                worker.ts (2 PGlite instances in a Web Worker), client.ts (RPC, timeouts),
                     seedDatabase.ts, introspection.ts, pgOptions.ts, protocol.ts
  engine/            runner.ts (run / isolated run / grading), compare.ts, normalize.ts,
                     sqlText.ts, errorTips.ts, types.ts
  content/           lessons/<module>/*.ts, exercises/<module>.ts, mockExams.ts, modules.ts,
                     references.ts, tableDocs.ts, curriculum.ts, types.ts
  progress/          store.ts (progress), settings.ts, analytics.ts (stats + recommendations)
  components/        layout, ui, sql (editor, result table, split pane, schema panel),
                     lesson, practice, er
  pages/             Dashboard, LearningPath, Lessons, LessonPage, Practice, ExercisePage,
                     Playground, Explorer, MockExam, ProgressPage, SettingsPage
tests/               seed, engine and content tests
docs/                implementation-checklist.md
```

## How execution works

- A Web Worker hosts two PGlite databases: the **practice** database (IndexedDB
  `idb://querylab_db`, used by the Playground and Explorer) and a clean in-memory
  **reference** database (used by lessons, exercises and the mock exam).
- Code on the reference database runs inside `BEGIN … ROLLBACK`. Scripts that control
  transactions themselves run on a throw-away clone, so nothing can change the reference data.
- Each request has a 15-second limit. A runaway query (for example an accidental cross join)
  terminates the worker, which restarts automatically; the practice database is safe in IndexedDB.
- Grading runs the reference solution and the learner’s SQL on the clean database and compares
  the result sets.

## Known limitations

- The database lives in one browser profile. Two tabs each start their own engine; changes made in
  the Playground of one tab are seen by the other only after a reload.
- If IndexedDB is unavailable (some private-browsing modes), the practice database falls back to
  memory and is lost when the tab closes; the app says so.
- Grading checks the final result set. For view, index and transaction exercises it cannot prove
  that a specific statement was used, only that the final query returns the expected rows.
- The first load downloads the PostgreSQL WebAssembly build (~3.5 MB compressed).
- Execution plans (EXPLAIN) depend on PostgreSQL’s planner and statistics; lessons use
  `COSTS OFF` and tests pin the shown plans for this dataset and PGlite 0.5.17.

## Sources

Lessons cite official documentation only: PostgreSQL (`postgresql.org/docs/current`),
Microsoft Learn (T-SQL), HackerRank certification pages and PGlite. Every lesson has a
references section with direct links.
