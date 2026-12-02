import type { Lesson } from '../../types'
import { unionLesson } from './01-union'
import { setOperationRules } from './02-rules'
import { intersectExcept } from './03-intersect-except'

export const setOperationsLessons: Lesson[] = [unionLesson, setOperationRules, intersectExcept]
