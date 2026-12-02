import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { pgParsers } from '../../src/db/pgOptions'
import { seedDatabase } from '../../src/db/seedDatabase'

const root = join(__dirname, '..', '..')
export const schemaSql = readFileSync(join(root, 'database', 'schema.sql'), 'utf8')
export const seedSql = readFileSync(join(root, 'database', 'seed.sql'), 'utf8')

/** Creates a fresh in-memory PGlite database loaded with querylab_db. */
export async function createSeededDb(): Promise<PGlite> {
  const db = await PGlite.create({ parsers: pgParsers })
  await seedDatabase(db, schemaSql, seedSql)
  return db
}
