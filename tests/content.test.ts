import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createSeededDb } from './helpers/db'
import { EXERCISES, LESSONS } from '../src/content/curriculum'
import { MOCK_EXAMS } from '../src/content/mockExams'
import { MODULES } from '../src/content/modules'
import { REFERENCES } from '../src/content/references'
import { compareResults } from '../src/engine/compare'
import { normalizeCell } from '../src/engine/normalize'
import { evaluateSubmission, runIsolated, type PgLike } from '../src/engine/runner'
import type { ResultSet } from '../src/engine/types'

let db: PGlite
let pg: PgLike
beforeAll(async () => {
  db = await createSeededDb()
  pg = db as unknown as PgLike
})
afterAll(async () => db.close())

const run = async (sql: string) => {
  const out = await runIsolated(pg, sql, { maxRows: 100000 })
  if (!out.ok) throw new Error(out.error.message + '\n' + sql)
  if (!out.result) throw new Error('no result set\n' + sql)
  return out.result
}

describe('curriculum structure', () => {
  it('covers every module with lessons', () => {
    for (const m of MODULES) expect(LESSONS.filter((l) => l.moduleId === m.id).length, m.id).toBeGreaterThan(0)
  })
  it('has unique ids', () => {
    const ids = [...LESSONS.map((l) => l.id), ...EXERCISES.map((e) => e.id)]
    expect(new Set(ids).size).toBe(ids.length)
    const exampleIds = LESSONS.flatMap((l) => l.examples.map((e) => e.id))
    expect(new Set(exampleIds).size).toBe(exampleIds.length)
  })
  it('gives every lesson the full teaching structure', () => {
    for (const l of LESSONS) {
      expect(l.intro.length, l.id).toBeGreaterThan(0)
      expect(l.examples.length, `${l.id} examples`).toBeGreaterThanOrEqual(2)
      expect(l.mistakes.length, `${l.id} mistakes`).toBeGreaterThanOrEqual(1)
      expect(l.recap.takeaways.length, `${l.id} takeaways`).toBeGreaterThanOrEqual(3)
      expect(l.recap.takeaways.length, `${l.id} takeaways`).toBeLessThanOrEqual(5)
      expect(l.references.length, `${l.id} references`).toBeGreaterThan(0)
      for (const r of l.references) expect(REFERENCES[r], `${l.id} ref ${r}`).toBeDefined()
      const ex = EXERCISES.filter((e) => e.lessonId === l.id)
      expect(ex.length, `${l.id} exercises`).toBeGreaterThanOrEqual(3)
      expect(new Set(ex.map((e) => e.difficulty)).size, `${l.id} difficulty spread`).toBe(3)
      for (const rel of l.related ?? []) expect(LESSONS.some((x) => x.id === rel), `${l.id} related ${rel}`).toBe(true)
    }
    expect(EXERCISES.length).toBeGreaterThanOrEqual(45)
    for (const e of EXERCISES) {
      expect(LESSONS.some((l) => l.id === e.lessonId), e.id).toBe(true)
      expect(e.hints.length, `${e.id} hints`).toBeGreaterThanOrEqual(2)
      expect(e.wrongAnswers.length, `${e.id} wrong answers`).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('lesson examples produce the documented output', () => {
  for (const lesson of LESSONS) {
    for (const ex of lesson.examples) {
      it(`${lesson.number} ${ex.id}`, async () => {
        const r = await run(ex.sql)
        expect(r.rowCount, 'row count').toBe(ex.expect.rowCount)
        expect(r.rowCount, 'examples should stay readable').toBeLessThanOrEqual(40)
        if (ex.expect.firstRow) {
          expect(r.rows[0].map((v) => normalizeCell(v))).toEqual(ex.expect.firstRow.map((v) => normalizeCell(v)))
        }
      })
    }
    for (const m of lesson.mistakes) {
      if (m.runnable && m.fixedSql) {
        it(`${lesson.number} mistake "${m.title}" corrected query runs`, async () => {
          await run(m.fixedSql!)
        })
      }
    }
  }
})

async function checkTask(task: {
  id: string
  solution: string
  expectedRowCount: number
  expectedColumns: string[]
  orderMatters: boolean
  checkColumnNames?: boolean
  wrongAnswers: { sql: string; why: string }[]
}) {
  const expected = await run(task.solution)
  expect(expected.rowCount, `${task.id} row count`).toBe(task.expectedRowCount)
  expect(expected.rowCount, `${task.id} must return rows`).toBeGreaterThan(0)
  expect(expected.columns.map((c) => c.name), `${task.id} columns`).toEqual(task.expectedColumns)
  if (task.orderMatters) expect(/order\s+by/i.test(task.solution), `${task.id} needs ORDER BY`).toBe(true)
  // the same rows in another order are accepted unless order matters
  const reversed: ResultSet = { ...expected, rows: [...expected.rows].reverse() }
  if (!task.orderMatters) expect(compareResults(expected, reversed).status).toBe('correct')
  // the grader accepts the reference itself and rejects every known wrong answer
  const self = await evaluateSubmission(pg, task.solution, task.solution, { orderMatters: task.orderMatters, checkColumnNames: task.checkColumnNames ?? true }, expected)
  expect(self.verdict.status).toBe('correct')
  for (const w of task.wrongAnswers) {
    const v = await evaluateSubmission(pg, w.sql, task.solution, { orderMatters: task.orderMatters, checkColumnNames: task.checkColumnNames ?? true }, expected)
    expect(v.verdict.status, `${task.id} wrong answer should fail: ${w.why}`).not.toBe('correct')
  }
}

describe('exercise reference solutions and grading', () => {
  for (const e of EXERCISES) it(e.id, () => checkTask(e))
})

describe('mock exam questions', () => {
  it('has sets of exactly two questions', () => {
    expect(MOCK_EXAMS.length).toBeGreaterThanOrEqual(3)
    for (const s of MOCK_EXAMS) expect(s.questions).toHaveLength(2)
  })
  for (const s of MOCK_EXAMS) for (const q of s.questions) it(`${s.id}/${q.id}`, () => checkTask(q))
})
