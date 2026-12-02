/** Seeding logic shared by the browser worker and the Node test-suite. */

export const SEED_VERSION = 'querylab-seed-v1'

export interface ExecCapable {
  exec(sql: string): Promise<unknown>
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>
}

/** Creates all tables and loads the deterministic dataset. */
export async function seedDatabase(db: ExecCapable, schemaSql: string, seedSql: string): Promise<void> {
  await db.exec(schemaSql)
  await db.exec(seedSql)
  await db.exec(`ANALYZE; COMMENT ON SCHEMA public IS '${SEED_VERSION}';`)
}

/** Reads the seed marker; returns null when the database was never seeded. */
export async function readSeedVersion(db: ExecCapable): Promise<string | null> {
  const res = await db.query<{ v: string | null }>(
    "SELECT obj_description('public'::regnamespace, 'pg_namespace') AS v",
  )
  return res.rows[0]?.v ?? null
}

/**
 * Restores the original dataset: drops every user schema (including objects
 * the learner created, such as views, indexes and extra tables) and reloads.
 */
export async function resetDatabase(db: ExecCapable, schemaSql: string, seedSql: string): Promise<void> {
  const res = await db.query<{ nspname: string }>(
    `SELECT nspname FROM pg_namespace
     WHERE nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
       AND nspname NOT LIKE 'pg\\_%'`,
  )
  // Leave any open transaction the learner may have started.
  try {
    await db.exec('ROLLBACK')
  } catch {
    /* no transaction open */
  }
  for (const { nspname } of res.rows) {
    await db.exec(`DROP SCHEMA IF EXISTS "${nspname.replace(/"/g, '""')}" CASCADE`)
  }
  await db.exec('CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO public; SET search_path TO public;')
  await seedDatabase(db, schemaSql, seedSql)
}
