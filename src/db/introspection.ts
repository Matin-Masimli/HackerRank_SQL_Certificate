/** Reads real schema information from PostgreSQL's catalogs. */

export interface ColumnInfo {
  name: string
  dataType: string
  nullable: boolean
  defaultValue: string | null
  isPrimaryKey: boolean
  isUnique: boolean
  references: { table: string; column: string } | null
  checks: string[]
}

export interface TableInfo {
  name: string
  kind: 'table' | 'view'
  rowCount: number
  columns: ColumnInfo[]
  indexes: { name: string; definition: string }[]
  viewDefinition: string | null
}

export interface RelationshipInfo {
  constraint: string
  fromTable: string
  fromColumn: string
  toTable: string
  toColumn: string
}

export interface SchemaInfo {
  tables: TableInfo[]
  relationships: RelationshipInfo[]
}

interface Queryable {
  query<T>(sql: string, params?: unknown[], options?: { rowMode?: 'array' | 'object' }): Promise<{ rows: T[]; fields: { name: string }[] }>
}

const quoteIdent = (name: string) => '"' + name.replace(/"/g, '""') + '"'

export async function readSchema(db: Queryable): Promise<SchemaInfo> {
  const rels = await db.query<{ name: string; kind: string; view_def: string | null }>(`
    SELECT c.relname AS name, c.relkind AS kind,
           CASE WHEN c.relkind IN ('v','m') THEN pg_get_viewdef(c.oid, true) END AS view_def
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'v', 'm', 'p')
    ORDER BY c.relname`)

  const cols = await db.query<{ table_name: string; column_name: string; data_type: string; is_nullable: string; column_default: string | null; ordinal_position: number }>(`
    SELECT c.relname AS table_name, a.attname AS column_name,
           format_type(a.atttypid, a.atttypmod) AS data_type,
           CASE WHEN a.attnotnull THEN 'NO' ELSE 'YES' END AS is_nullable,
           pg_get_expr(d.adbin, d.adrelid) AS column_default,
           a.attnum AS ordinal_position
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
    WHERE n.nspname = 'public' AND a.attnum > 0 AND NOT a.attisdropped AND c.relkind IN ('r','v','m','p')
    ORDER BY c.relname, a.attnum`)

  const cons = await db.query<{ conname: string; contype: string; table_name: string; columns: string[] | string; ref_table: string | null; ref_columns: string[] | string | null; def: string }>(`
    SELECT con.conname, con.contype, cl.relname AS table_name,
           ARRAY(SELECT a.attname FROM unnest(con.conkey) WITH ORDINALITY k(attnum, ord)
                 JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum ORDER BY k.ord) AS columns,
           fcl.relname AS ref_table,
           CASE WHEN con.contype = 'f' THEN ARRAY(SELECT a.attname FROM unnest(con.confkey) WITH ORDINALITY k(attnum, ord)
                 JOIN pg_attribute a ON a.attrelid = con.confrelid AND a.attnum = k.attnum ORDER BY k.ord) END AS ref_columns,
           pg_get_constraintdef(con.oid) AS def
    FROM pg_constraint con
    JOIN pg_class cl ON cl.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = cl.relnamespace
    LEFT JOIN pg_class fcl ON fcl.oid = con.confrelid
    WHERE n.nspname = 'public'
    ORDER BY cl.relname, con.conname`)

  const idx = await db.query<{ tablename: string; indexname: string; indexdef: string }>(`
    SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname`)

  const arr = (v: string[] | string | null): string[] => {
    if (!v) return []
    if (Array.isArray(v)) return v
    return v.replace(/^{|}$/g, '').split(',').filter(Boolean)
  }

  const relationships: RelationshipInfo[] = []
  const tables: TableInfo[] = []
  for (const rel of rels.rows) {
    const kind: TableInfo['kind'] = rel.kind === 'r' || rel.kind === 'p' ? 'table' : 'view'
    const tableCons = cons.rows.filter((c) => c.table_name === rel.name)
    const pkCols = new Set(tableCons.filter((c) => c.contype === 'p').flatMap((c) => arr(c.columns)))
    const uniqueCols = new Set(tableCons.filter((c) => c.contype === 'u' && arr(c.columns).length === 1).flatMap((c) => arr(c.columns)))
    const fks = tableCons.filter((c) => c.contype === 'f')
    for (const fk of fks) {
      const from = arr(fk.columns)
      const to = arr(fk.ref_columns)
      from.forEach((col, i) =>
        relationships.push({ constraint: fk.conname, fromTable: rel.name, fromColumn: col, toTable: fk.ref_table ?? '', toColumn: to[i] ?? '' }),
      )
    }
    const checks = tableCons.filter((c) => c.contype === 'c')
    let rowCount = 0
    try {
      const r = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM ${quoteIdent(rel.name)}`)
      rowCount = Number(r.rows[0]?.n ?? 0)
    } catch {
      rowCount = -1
    }
    tables.push({
      name: rel.name,
      kind,
      rowCount,
      viewDefinition: rel.view_def ? rel.view_def.trim() : null,
      indexes: idx.rows.filter((i) => i.tablename === rel.name).map((i) => ({ name: i.indexname, definition: i.indexdef })),
      columns: cols.rows
        .filter((c) => c.table_name === rel.name)
        .map((c) => {
          const fk = fks.find((f) => arr(f.columns).length === 1 && arr(f.columns)[0] === c.column_name)
          return {
            name: c.column_name,
            dataType: c.data_type,
            nullable: c.is_nullable === 'YES',
            defaultValue: c.column_default,
            isPrimaryKey: pkCols.has(c.column_name),
            isUnique: uniqueCols.has(c.column_name),
            references: fk ? { table: fk.ref_table ?? '', column: arr(fk.ref_columns)[0] ?? '' } : null,
            checks: checks.filter((ch) => arr(ch.columns).includes(c.column_name)).map((ch) => ch.def),
          }
        }),
    })
  }
  return { tables, relationships }
}

export async function previewTable(db: Queryable, table: string, limit = 50): Promise<{ columns: string[]; rows: unknown[][] }> {
  const res = await db.query<unknown[]>(
    `SELECT * FROM ${quoteIdent(table)} LIMIT ${Math.max(1, Math.min(500, Math.floor(limit)))}`,
    [],
    { rowMode: 'array' },
  )
  return { columns: res.fields.map((f) => f.name), rows: res.rows }
}
