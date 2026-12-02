/**
 * Authoring helper (skipped unless REPORT is set): prints the real output of
 * every example, mistake and exercise solution so lesson text can be checked.
 *   REPORT=out.txt FILTER=joins npx vitest run tests/report.test.ts
 */
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { createSeededDb } from './helpers/db'
import { EXERCISES, LESSONS } from '../src/content/curriculum'
import { MOCK_EXAMS } from '../src/content/mockExams'
import { runIsolated, type PgLike } from '../src/engine/runner'

const target = process.env.REPORT
const filter = process.env.FILTER ?? ''

it.skipIf(!target)('writes the content report', async () => {
  const db = await createSeededDb()
  const pg = db as unknown as PgLike
  const lines: string[] = []
  const show = async (label: string, sql: string, max = 25) => {
    const out = await runIsolated(pg, sql, { maxRows: 100000 })
    lines.push(`=== ${label}`)
    if (!out.ok) return void lines.push(`ERROR: ${out.error.message}`)
    if (!out.result) return void lines.push('(no rows)')
    const r = out.result
    lines.push(r.columns.map((c) => c.name).join(' | '))
    for (const row of r.rows.slice(0, max)) lines.push(row.map((v) => (v === null ? 'NULL' : String(v))).join(' | '))
    lines.push(`(${r.rowCount} rows)`)
  }
  for (const l of LESSONS.filter((x) => x.moduleId.includes(filter) || x.id.includes(filter))) {
    for (const e of l.examples) await show(`${l.number} example ${e.id}`, e.sql)
    for (const m of l.mistakes) {
      if (m.wrongSql) await show(`${l.number} mistake wrong: ${m.title}`, m.wrongSql, 8)
      if (m.fixedSql) await show(`${l.number} mistake fixed: ${m.title}`, m.fixedSql, 8)
    }
    for (const x of EXERCISES.filter((e) => e.lessonId === l.id)) {
      await show(`${l.number} exercise ${x.id}`, x.solution, 12)
      for (const w of x.wrongAnswers) await show(`   wrong (${x.id}): ${w.why}`, w.sql, 3)
    }
  }
  if (!filter || filter === 'mock') for (const s of MOCK_EXAMS) for (const q of s.questions) await show(`mock ${s.id}/${q.id}`, q.solution, 12)
  writeFileSync(target!, lines.join('\n'))
  await db.close()
})
