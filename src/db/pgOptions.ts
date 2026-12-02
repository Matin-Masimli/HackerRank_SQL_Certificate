/**
 * Shared PGlite settings used by the browser worker and by the Node tests.
 *
 * Dates, timestamps and NUMERIC values are kept as the exact text that
 * PostgreSQL prints (like psql does). This avoids timezone shifts on DATE
 * values and floating-point noise on money values. BIGINT (for example the
 * result of COUNT(*)) is converted to a JavaScript number.
 */
const asText = (value: string) => value

export const PG_TYPE = {
  BOOL: 16,
  INT8: 20,
  INT2: 21,
  INT4: 23,
  TEXT: 25,
  FLOAT4: 700,
  FLOAT8: 701,
  VARCHAR: 1043,
  DATE: 1082,
  TIME: 1083,
  TIMESTAMP: 1114,
  TIMESTAMPTZ: 1184,
  INTERVAL: 1186,
  NUMERIC: 1700,
} as const

export const pgParsers: Record<number, (value: string, typeId?: number) => unknown> = {
  [PG_TYPE.DATE]: asText,
  [PG_TYPE.TIME]: asText,
  [PG_TYPE.TIMESTAMP]: asText,
  [PG_TYPE.TIMESTAMPTZ]: asText,
  [PG_TYPE.NUMERIC]: asText,
  [PG_TYPE.INT8]: (value: string) => {
    const n = Number(value)
    return Number.isSafeInteger(n) ? n : value
  },
}

/** Human readable names for the type ids we show in result headers. */
export const PG_TYPE_NAMES: Record<number, string> = {
  16: 'boolean', 20: 'bigint', 21: 'smallint', 23: 'integer', 25: 'text', 700: 'real', 701: 'double',
  1043: 'varchar', 1042: 'char', 1082: 'date', 1083: 'time', 1114: 'timestamp', 1184: 'timestamptz',
  1186: 'interval', 1700: 'numeric', 19: 'name', 26: 'oid', 114: 'json', 3802: 'jsonb', 2950: 'uuid', 18: 'char',
}
