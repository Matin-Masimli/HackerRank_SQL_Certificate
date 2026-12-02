import { useSyncExternalStore } from 'react'
import { createStore } from '../lib/storage'

export interface LessonProgress {
  completedAt?: string
  lastVisitedAt: string
  visits: number
}

export interface ExerciseProgress {
  solved: boolean
  /** Submissions graded by the checker. */
  attempts: number
  /** Submissions that were wrong or failed with an error. */
  incorrect: number
  solvedAt?: string
  revealedSolution: boolean
  hintsUsed: number
  lastSql?: string
  lastAttemptAt?: string
}

export interface MockAttempt {
  id: string
  setId: string
  startedAt: string
  finishedAt: string
  secondsUsed: number
  results: { questionId: string; correct: boolean; attempts: number; submittedSql: string }[]
  autoSubmitted: boolean
}

export interface ProgressState {
  version: 1
  profileName: string
  lessons: Record<string, LessonProgress>
  exercises: Record<string, ExerciseProgress>
  mockExams: MockAttempt[]
  /** Most recent first. */
  recentLessons: string[]
  playgroundSql?: string
}

const EMPTY: ProgressState = {
  version: 1,
  profileName: 'Learner',
  lessons: {},
  exercises: {},
  mockExams: [],
  recentLessons: [],
}

export const progressStore = createStore<ProgressState>('querylab.progress.v1', EMPTY, (raw) => {
  if (!raw || typeof raw !== 'object' || (raw as ProgressState).version !== 1) return { ...EMPTY }
  return { ...EMPTY, ...(raw as ProgressState) }
})

export function useProgress(): ProgressState {
  return useSyncExternalStore(progressStore.subscribe, progressStore.get)
}

const nowIso = () => new Date().toISOString()
const blankExercise = (): ExerciseProgress => ({ solved: false, attempts: 0, incorrect: 0, revealedSolution: false, hintsUsed: 0 })

export const progress = {
  visitLesson(id: string) {
    progressStore.set((s) => {
      const prev = s.lessons[id]
      return {
        ...s,
        lessons: { ...s.lessons, [id]: { ...prev, lastVisitedAt: nowIso(), visits: (prev?.visits ?? 0) + 1 } },
        recentLessons: [id, ...s.recentLessons.filter((x) => x !== id)].slice(0, 8),
      }
    })
  },
  setLessonComplete(id: string, done: boolean) {
    progressStore.set((s) => {
      const prev = s.lessons[id] ?? { lastVisitedAt: nowIso(), visits: 1 }
      return { ...s, lessons: { ...s.lessons, [id]: { ...prev, completedAt: done ? nowIso() : undefined } } }
    })
  },
  recordAttempt(id: string, correct: boolean, sql: string) {
    progressStore.set((s) => {
      const prev = s.exercises[id] ?? blankExercise()
      const next: ExerciseProgress = {
        ...prev,
        attempts: prev.attempts + 1,
        incorrect: prev.incorrect + (correct ? 0 : 1),
        solved: prev.solved || correct,
        solvedAt: prev.solvedAt ?? (correct ? nowIso() : undefined),
        lastSql: sql,
        lastAttemptAt: nowIso(),
      }
      return { ...s, exercises: { ...s.exercises, [id]: next } }
    })
  },
  saveDraft(id: string, sql: string) {
    progressStore.set((s) => {
      const prev = s.exercises[id] ?? blankExercise()
      return { ...s, exercises: { ...s.exercises, [id]: { ...prev, lastSql: sql } } }
    })
  },
  useHint(id: string, count: number) {
    progressStore.set((s) => {
      const prev = s.exercises[id] ?? blankExercise()
      return { ...s, exercises: { ...s.exercises, [id]: { ...prev, hintsUsed: Math.max(prev.hintsUsed, count) } } }
    })
  },
  revealSolution(id: string) {
    progressStore.set((s) => {
      const prev = s.exercises[id] ?? blankExercise()
      return { ...s, exercises: { ...s.exercises, [id]: { ...prev, revealedSolution: true } } }
    })
  },
  addMockAttempt(attempt: MockAttempt) {
    progressStore.set((s) => ({ ...s, mockExams: [attempt, ...s.mockExams].slice(0, 50) }))
  },
  setProfileName(name: string) {
    progressStore.set((s) => ({ ...s, profileName: name.trim().slice(0, 40) || 'Learner' }))
  },
  setPlaygroundSql(sql: string) {
    progressStore.set((s) => ({ ...s, playgroundSql: sql }))
  },
  resetAll() {
    progressStore.set({ ...EMPTY })
  },
  exportJson(): string {
    return JSON.stringify(progressStore.get(), null, 2)
  },
}
