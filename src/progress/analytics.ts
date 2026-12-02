import { EXERCISES, LESSONS, LESSON_BY_ID, exercisesOfLesson, lessonsOfModule } from '../content/curriculum'
import { MODULES } from '../content/modules'
import type { Exercise, Lesson, ModuleInfo } from '../content/types'
import type { ProgressState } from './store'

export interface ModuleStats {
  module: ModuleInfo
  lessonsDone: number
  lessonsTotal: number
  exercisesSolved: number
  exercisesTotal: number
  attempts: number
  incorrect: number
  completion: number
}

export function moduleStats(p: ProgressState): ModuleStats[] {
  return MODULES.map((module) => {
    const lessons = lessonsOfModule(module.id)
    const exercises = lessons.flatMap((l) => exercisesOfLesson(l.id))
    const lessonsDone = lessons.filter((l) => p.lessons[l.id]?.completedAt).length
    const exercisesSolved = exercises.filter((e) => p.exercises[e.id]?.solved).length
    const attempts = exercises.reduce((n, e) => n + (p.exercises[e.id]?.attempts ?? 0), 0)
    const incorrect = exercises.reduce((n, e) => n + (p.exercises[e.id]?.incorrect ?? 0), 0)
    const total = lessons.length + exercises.length
    return {
      module,
      lessonsDone,
      lessonsTotal: lessons.length,
      exercisesSolved,
      exercisesTotal: exercises.length,
      attempts,
      incorrect,
      completion: total ? (lessonsDone + exercisesSolved) / total : 0,
    }
  })
}

/** Overall curriculum completion: completed lessons + solved exercises over all items. */
export function overallCompletion(p: ProgressState) {
  const lessonsDone = LESSONS.filter((l) => p.lessons[l.id]?.completedAt).length
  const solved = EXERCISES.filter((e) => p.exercises[e.id]?.solved).length
  const attempts = EXERCISES.reduce((n, e) => n + (p.exercises[e.id]?.attempts ?? 0), 0)
  const incorrect = EXERCISES.reduce((n, e) => n + (p.exercises[e.id]?.incorrect ?? 0), 0)
  const total = LESSONS.length + EXERCISES.length
  return {
    lessonsDone,
    lessonsTotal: LESSONS.length,
    solved,
    exercisesTotal: EXERCISES.length,
    attempts,
    incorrect,
    accuracy: attempts ? (attempts - incorrect) / attempts : null,
    completion: total ? (lessonsDone + solved) / total : 0,
  }
}

export interface LessonStats {
  lesson: Lesson
  done: boolean
  solved: number
  total: number
  attempts: number
  incorrect: number
}

export function lessonStats(p: ProgressState, lesson: Lesson): LessonStats {
  const ex = exercisesOfLesson(lesson.id)
  return {
    lesson,
    done: !!p.lessons[lesson.id]?.completedAt,
    solved: ex.filter((e) => p.exercises[e.id]?.solved).length,
    total: ex.length,
    attempts: ex.reduce((n, e) => n + (p.exercises[e.id]?.attempts ?? 0), 0),
    incorrect: ex.reduce((n, e) => n + (p.exercises[e.id]?.incorrect ?? 0), 0),
  }
}

export interface Recommendation {
  kind: 'continue' | 'weak-topic' | 'practice-gap' | 'mock-exam' | 'start'
  title: string
  reason: string
  href: string
  lesson?: Lesson
  exercise?: Exercise
}

/** Decides what the learner should study next, using their real activity. */
export function recommendations(p: ProgressState): Recommendation[] {
  const recs: Recommendation[] = []
  const nextLesson = LESSONS.find((l) => !p.lessons[l.id]?.completedAt)
  const anyActivity = Object.keys(p.lessons).length > 0 || Object.keys(p.exercises).length > 0

  if (nextLesson) {
    recs.push({
      kind: anyActivity ? 'continue' : 'start',
      title: `${nextLesson.number} ${nextLesson.title}`,
      reason: anyActivity ? 'Next lesson you have not completed in the learning path.' : 'Start with the first lesson of the core certification modules.',
      href: `/lessons/${nextLesson.id}`,
      lesson: nextLesson,
    })
  }

  // Weak topic: the lesson whose exercises had the most failed attempts and is not yet mastered.
  const weak = LESSONS.map((l) => lessonStats(p, l))
    .filter((s) => s.incorrect >= 2 && s.solved < s.total)
    .sort((a, b) => b.incorrect - a.incorrect || a.solved / a.total - b.solved / b.total)[0]
  if (weak) {
    const ex = exercisesOfLesson(weak.lesson.id).find((e) => !p.exercises[e.id]?.solved)
    recs.push({
      kind: 'weak-topic',
      title: `Review: ${weak.lesson.title}`,
      reason: `${weak.incorrect} incorrect attempts and ${weak.total - weak.solved} unsolved exercise${weak.total - weak.solved === 1 ? '' : 's'} here. Re-read the common mistakes, then try again.`,
      href: ex ? `/practice/${ex.id}` : `/lessons/${weak.lesson.id}`,
      lesson: weak.lesson,
      exercise: ex,
    })
  }

  // Practice gap: completed lessons with unsolved exercises.
  const gap = LESSONS.filter((l) => p.lessons[l.id]?.completedAt)
    .flatMap((l) => exercisesOfLesson(l.id))
    .find((e) => !p.exercises[e.id]?.solved && e.lessonId !== weak?.lesson.id)
  if (gap) {
    recs.push({
      kind: 'practice-gap',
      title: gap.title,
      reason: `You finished “${LESSON_BY_ID[gap.lessonId]?.title}” but have not solved this ${gap.difficulty} exercise yet.`,
      href: `/practice/${gap.id}`,
      exercise: gap,
    })
  }

  // Mock exam once most core lessons are complete.
  const core = LESSONS.filter((l) => ['joins', 'set-operations', 'subqueries'].includes(l.moduleId))
  const coreDone = core.filter((l) => p.lessons[l.id]?.completedAt).length
  if (core.length && coreDone / core.length >= 0.6 && p.mockExams.length === 0) {
    recs.push({
      kind: 'mock-exam',
      title: 'Take a timed mock exam',
      reason: `You have completed ${coreDone} of ${core.length} core lessons. Test yourself under time pressure.`,
      href: '/mock-exam',
    })
  }
  return recs
}
