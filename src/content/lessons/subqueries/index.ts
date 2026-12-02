import type { Lesson } from '../../types'
import { understandingSubqueries } from './01-understanding'
import { subqueriesWhere } from './02-where'
import { subqueriesSelectFrom } from './03-select-from'
import { inNotIn } from './04-in-not-in'
import { existsLesson } from './05-exists'
import { anyAll } from './06-any-all'
import { correlatedSubqueries } from './07-correlated'
import { nestedAggregateSubqueries } from './08-nested-aggregates'
import { joinVsSubquery } from './09-join-vs-subquery'

export const subqueriesLessons: Lesson[] = [
  understandingSubqueries,
  subqueriesWhere,
  subqueriesSelectFrom,
  inNotIn,
  existsLesson,
  anyAll,
  correlatedSubqueries,
  nestedAggregateSubqueries,
  joinVsSubquery,
]
