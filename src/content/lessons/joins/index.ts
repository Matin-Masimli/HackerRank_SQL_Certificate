import type { Lesson } from '../../types'
import { joinFundamentals } from './01-join-fundamentals'
import { innerJoin } from './02-inner-join'
import { leftJoin } from './03-left-join'
import { rightFullJoins } from './04-right-full-joins'
import { selfJoin } from './05-self-join'
import { crossJoin } from './06-cross-join'
import { multiTableJoins } from './07-multi-table-joins'
import { onVsWhere } from './08-on-vs-where'
import { joinsAggregation } from './09-joins-aggregation'
import { choosingJoins } from './10-choosing-joins'

export const joinsLessons: Lesson[] = [
  joinFundamentals,
  innerJoin,
  leftJoin,
  rightFullJoins,
  selfJoin,
  crossJoin,
  multiTableJoins,
  onVsWhere,
  joinsAggregation,
  choosingJoins,
]
