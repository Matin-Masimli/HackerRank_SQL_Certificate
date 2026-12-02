import { progress } from '../progress/store'

/** Puts SQL into the playground editor. Navigate to /playground afterwards. */
export function loadIntoPlayground(sql: string) {
  progress.setPlaygroundSql(sql.trim() + '\n')
}
