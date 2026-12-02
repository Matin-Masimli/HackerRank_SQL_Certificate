import { MODULES } from './modules'
import type { Exercise, Lesson, ModuleInfo } from './types'
import { joinsLessons } from './lessons/joins'
import { setOperationsLessons } from './lessons/set-operations'
import { subqueriesLessons } from './lessons/subqueries'
import { aggregationLessons } from './lessons/aggregation'
import { supportingLessons } from './lessons/supporting'
import { advancedLessons } from './lessons/advanced'
import { joinsExercises } from './exercises/joins'
import { setOperationsExercises } from './exercises/set-operations'
import { subqueriesExercises } from './exercises/subqueries'
import { aggregationExercises } from './exercises/aggregation'
import { supportingExercises } from './exercises/supporting'
import { advancedExercises } from './exercises/advanced'

/** All lessons in learning-path order. */
export const LESSONS: Lesson[] = [
  ...joinsLessons,
  ...setOperationsLessons,
  ...subqueriesLessons,
  ...aggregationLessons,
  ...supportingLessons,
  ...advancedLessons,
]

export const EXERCISES: Exercise[] = [
  ...joinsExercises,
  ...setOperationsExercises,
  ...subqueriesExercises,
  ...aggregationExercises,
  ...supportingExercises,
  ...advancedExercises,
]

export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]))
export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]))
export const MODULE_BY_ID: Record<string, ModuleInfo> = Object.fromEntries(MODULES.map((m) => [m.id, m]))

export function lessonsOfModule(moduleId: string): Lesson[] {
  return LESSONS.filter((l) => l.moduleId === moduleId)
}

export function exercisesOfLesson(lessonId: string): Exercise[] {
  const order = { easy: 0, medium: 1, hard: 2 }
  return EXERCISES.filter((e) => e.lessonId === lessonId).sort((a, b) => order[a.difficulty] - order[b.difficulty])
}

export function exercisesOfModule(moduleId: string): Exercise[] {
  const ids = new Set(lessonsOfModule(moduleId).map((l) => l.id))
  return EXERCISES.filter((e) => ids.has(e.lessonId))
}

export function neighbours(lessonId: string): { prev?: Lesson; next?: Lesson } {
  const i = LESSONS.findIndex((l) => l.id === lessonId)
  return { prev: i > 0 ? LESSONS[i - 1] : undefined, next: i >= 0 && i < LESSONS.length - 1 ? LESSONS[i + 1] : undefined }
}
