import type { Lesson } from '../../types'
import { groupByMultiple } from './01-group-by-multiple'
import { havingLesson } from './02-having'
import { aggregatesWithJoins } from './03-aggregates-with-joins'
import { groupingBusinessProblems } from './04-business-problems'

export const aggregationLessons: Lesson[] = [groupByMultiple, havingLesson, aggregatesWithJoins, groupingBusinessProblems]
