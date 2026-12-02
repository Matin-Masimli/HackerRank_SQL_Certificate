#!/usr/bin/env node
/**
 * Developer helper: run SQL against a fresh copy of querylab_db in Node.
 *   npm run sql -- "SELECT * FROM departments"
 *   npm run sql -- path/to/file.sql
 */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = process.argv.slice(2).join(' ')
const sql = existsSync(arg) ? readFileSync(arg, 'utf8') : arg
const text = (v) => v
const db = await PGlite.create({ parsers: { 1082: text, 1114: text, 1184: text, 1700: text, 20: Number } })
await db.exec(readFileSync(join(root, 'database', 'schema.sql'), 'utf8'))
await db.exec(readFileSync(join(root, 'database', 'seed.sql'), 'utf8'))
await db.exec('ANALYZE')
for (const stmt of sql.split(/;\s*\n-- next\s*\n/)) {
  try {
    const results = await db.exec(stmt, { rowMode: 'array' })
    const last = results[results.length - 1]
    if (!last.fields.length) { console.log(`OK (${last.affectedRows ?? 0} rows affected)`); continue }
    const cols = last.fields.map((f) => f.name)
    const rows = last.rows.map((r) => r.map((v) => (v === null ? 'NULL' : String(v))))
    const w = cols.map((c, i) => Math.min(40, Math.max(c.length, ...rows.map((r) => r[i].length))))
    console.log(cols.map((c, i) => c.padEnd(w[i])).join(' | '))
    console.log(w.map((n) => '-'.repeat(n)).join('-+-'))
    for (const r of rows.slice(0, 60)) console.log(r.map((v, i) => v.slice(0, 40).padEnd(w[i])).join(' | '))
    console.log(`(${rows.length} rows)\n`)
  } catch (e) {
    console.log('ERROR:', e.message)
  }
}
await db.close()
