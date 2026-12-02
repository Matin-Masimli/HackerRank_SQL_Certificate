# Implementation checklist

Status as of 2026-12-02. ✅ done and verified · ⚠️ done with a known limitation

## Phase 1 — Research and planning
- ✅ Repository inspected (empty folder; new Vite + React + TypeScript project)
- ✅ HackerRank pages checked: 35 min / 2 questions; stated topics; Skills Directory list; no dialect stated
- ✅ PGlite docs checked (IndexedDB `idb://`, `exec`/`query`, Vite `optimizeDeps.exclude`, worker format)
- ✅ Official reference links verified (HTTP 200) for every URL in `src/content/references.ts`
- ✅ Lesson grouping agreed: 56 topics → 34 lessons

## Phase 2 — Database and execution engine
- ✅ `database/schema.sql` (PK, FK, UNIQUE, NOT NULL, CHECK)
- ✅ Deterministic generator `scripts/generate-seed.mjs` → `database/seed.sql` (byte-identical runs)
- ✅ Exact counts: 350 / 24 / 8 / 12 / 100 / 900 / 2,200 / 850 / 120
- ✅ Teaching edge cases asserted in `tests/seed.test.ts`
- ✅ `database/README.md` (tables, relationships, setup, ER sketch)
- ✅ Web Worker with practice (IndexedDB) + reference (memory) databases
- ✅ First-visit seeding, seed-version marker, restore original data
- ✅ 15 s timeout → worker restart (verified with a 4-billion-row cross join)
- ✅ Isolated execution (BEGIN…ROLLBACK; clone for transaction scripts)
- ✅ Per-statement summaries (fixed PGlite's cumulative `affectedRows`; regression test)

## Phase 3 — Core application
- ✅ Layout: sidebar, top bar (logo, Ctrl+K search, theme switch, progress ring, profile), mobile drawer
- ✅ Routes for all pages, lazy loaded; 404 page
- ✅ Dashboard with recommendations (next lesson, weak topic, practice gap, mock exam)
- ✅ Lesson system with TOC scroll-spy, completion, related lessons, prev/next
- ✅ Database Explorer: live catalog, columns/keys/checks/indexes, preview, relationships, ER diagram, downloads
- ✅ SQL Playground: CodeMirror 6, autocomplete, run selection, samples, persistence warning, reset

## Phase 4 — Educational content
- ✅ 6 modules, 34 lessons, all with intro, concepts, syntax, examples, mistakes, summary, references
- ✅ 101 live examples and 95 common-mistake cards; every example checked against real output (row count, first row) by tests
- ✅ SQL Server notes where relevant (TOP, ISNULL, DATEADD/DATEDIFF, GETDATE, +, LEN, IIF, …)
- ✅ Scope badges: certification topic / Skills Directory / supporting

## Phase 5 — Practice and assessment
- ✅ 102 exercises (34 easy, 34 medium, 34 hard; one of each per lesson)
- ✅ Result-set grading (multiset, order when required, NULL-aware, numeric tolerance, column names)
- ✅ Feedback types: correct, SQL error, no result, structure, missing/unexpected rows, order
- ✅ Every reference solution and every listed wrong answer verified by tests
- ✅ Progressive hints, guarded solution reveal, explanation and pitfalls
- ✅ Mock exam: 4 sets × 2 questions, timer, per-question submit, auto-submit, review, history
- ✅ Progress store (localStorage), analytics, export/reset

## Phase 6 — Design refinement and testing
- ✅ Dark and light themes, design tokens, focus states, reduced motion
- ✅ No horizontal overflow at 375 px on all pages (checked programmatically)
- ✅ Browser checks: lesson examples, wrong→correct exercise flow, timeout recovery,
  IndexedDB persistence across reload, restore data, mock exam auto-submit after reload,
  search palette, fresh browser session (no storage)
- ✅ `npm run typecheck`, `npm run build`, `npm test` pass
- ✅ Production build verified with `vite preview` (worker + WASM assets load, examples run)
- ⚠️ Grading of view/index/transaction exercises checks the final result only (see README)
- ⚠️ Multi-tab use: each tab has its own engine instance
