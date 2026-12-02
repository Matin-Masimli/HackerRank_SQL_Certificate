import type { RefKey } from './references'

export type Difficulty = 'easy' | 'medium' | 'hard'

/**
 * certification     = one of the three topics HackerRank states for the test
 *                     (complex joins, unions, sub-queries)
 * skills-directory  = listed in HackerRank's SQL Intermediate Skills Directory,
 *                     but not in the test's stated topics
 * supporting        = general SQL knowledge that the other modules rely on
 */
export type Scope = 'certification' | 'skills-directory' | 'supporting'

/** Rich-text blocks. Inline text supports `code`, **bold** and [label](url). */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'callout'; tone: 'info' | 'tip' | 'warning'; title?: string; text: string }
  | { type: 'code'; sql: string; caption?: string }
  | { type: 'table'; headers: string[]; rows: string[][]; caption?: string }

export interface ModuleInfo {
  id: string
  number: number
  title: string
  scope: Scope
  description: string
  /** Why this module matters for the certification, in one or two sentences. */
  scopeNote: string
}

export interface ConceptSection {
  id: string
  title: string
  blocks: Block[]
}

export interface Example {
  id: string
  title: string
  /** The practical problem, in business language. */
  problem: string
  tables: string[]
  sql: string
  /** How the query works, in plain words. */
  explanation: string
  /** Notes on the important parts of the query. */
  lineNotes: { code: string; note: string }[]
  /** Why the result contains exactly these rows. */
  whyRows: string
  /** Checked by the test-suite against the real database. */
  expect: { rowCount: number; firstRow?: unknown[] }
}

export interface Mistake {
  title: string
  explanation: string
  wrongSql?: string
  fixedSql?: string
  /** Run both queries live so the learner sees the real difference. */
  runnable?: boolean
}

export interface DialectNote {
  title: string
  postgres: string
  sqlServer: string
  note: string
}

export interface Lesson {
  id: string
  moduleId: string
  /** Display number, e.g. "1.3" */
  number: string
  title: string
  /** One sentence shown in lists. */
  summary: string
  /** Topic names from the curriculum covered by this lesson (searchable). */
  topics: string[]
  minutes: number
  intro: Block[]
  concepts: ConceptSection[]
  syntax: { sql: string; parts: { part: string; meaning: string }[]; notes?: Block[] }
  examples: Example[]
  mistakes: Mistake[]
  dialect?: DialectNote[]
  recap: { concepts: string[]; syntax: string[]; takeaways: string[] }
  references: RefKey[]
  related?: string[]
}

export interface Exercise {
  id: string
  lessonId: string
  title: string
  difficulty: Difficulty
  /** The SQL topic practised. */
  topic: string
  /** Business context: who needs this and why. */
  context: string
  /** What to return. */
  statement: string
  tables: string[]
  expectedColumns: string[]
  orderMatters: boolean
  /** Human readable ordering rule, shown when orderMatters is true. */
  orderNote?: string
  checkColumnNames?: boolean
  hints: string[]
  solution: string
  /** Why the solution works. */
  explanation: string
  /** Why common alternative approaches fail. */
  pitfalls: string[]
  /** Checked by the test-suite. */
  expectedRowCount: number
  /** Plausible wrong answers; the test-suite proves the grader rejects them. */
  wrongAnswers: { sql: string; why: string }[]
  starter?: string
}

export interface MockQuestion {
  id: string
  title: string
  difficulty: Difficulty
  topic: string
  context: string
  statement: string
  tables: string[]
  expectedColumns: string[]
  orderMatters: boolean
  orderNote?: string
  solution: string
  explanation: string
  pitfalls: string[]
  expectedRowCount: number
  wrongAnswers: { sql: string; why: string }[]
}

export interface MockExamSet {
  id: string
  title: string
  description: string
  questions: [MockQuestion, MockQuestion]
}
