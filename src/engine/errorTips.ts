import type { SqlError } from './types'

/** Plain-English advice for the most common PostgreSQL error codes. */
const TIPS: Record<string, string> = {
  '42P01': 'A table or view with this name does not exist. Check the spelling, or open the schema panel to see the available tables.',
  '42703': 'A column name is not recognised. Check the spelling and make sure you use the right table alias (for example o.order_date, not c.order_date).',
  '42702': 'The column name exists in more than one joined table. Put the table name or alias in front of it, for example c.customer_id.',
  '42803': 'Every column in SELECT must either be inside an aggregate function (COUNT, SUM, ...) or be listed in GROUP BY.',
  '42601': 'PostgreSQL could not understand the SQL near the marked position. Look for a missing comma, a missing keyword or an extra bracket.',
  '21000': 'A subquery used as a single value returned more than one row. Use IN / EXISTS, or make the subquery return one row (for example with an aggregate).',
  '42804': 'Two values have incompatible data types. In UNION, INTERSECT and EXCEPT each column position must have compatible types; you can CAST values if needed.',
  '42883': 'This function or operator does not exist for these data types. Check the function name or CAST the values to the right type.',
  '22012': 'Division by zero. Use NULLIF(divisor, 0) so the result becomes NULL instead of an error.',
  '25P02': 'An earlier statement failed inside a transaction, so PostgreSQL ignores the rest. Run ROLLBACK to end the failed transaction.',
  '23505': 'This change would create a duplicate value in a column that must be unique.',
  '23503': 'This change breaks a foreign key: the referenced row does not exist, or other rows still point to the row you want to delete.',
  '23502': 'A column that does not allow NULL would get a NULL value.',
  '23514': 'The new value breaks a CHECK constraint on the table.',
  '42P07': 'An object with this name already exists. Use a different name, or DROP the old one first.',
  '42809': 'This object has the wrong type for the command, for example using DROP TABLE on a view.',
  '42P10': 'In a SELECT DISTINCT or set operation, ORDER BY can only use columns that appear in the result.',
  '0A000': 'This feature is not supported in this context.',
  'TIMEOUT': 'The query ran for too long and was stopped. A missing join condition (an accidental CROSS JOIN) is the most common cause.',
}

export function errorTip(error: SqlError): string | undefined {
  if (/aggregate functions are not allowed in WHERE/i.test(error.message)) {
    return 'Aggregates cannot be used in WHERE because WHERE filters single rows before grouping. Move the condition to HAVING.'
  }
  if (/each UNION query must have the same number of columns|each (INTERSECT|EXCEPT) query must have the same number of columns/i.test(error.message)) {
    return 'Every SELECT in a set operation must return the same number of columns, in the same order.'
  }
  if (error.code && TIPS[error.code]) return TIPS[error.code]
  return undefined
}
