import type { Lesson } from './types'
import { LESSONS } from './village'
import { BUILDER_LESSONS } from './builder'

/** Every lesson in the game, wherever it lives. */
export const ALL_LESSONS: Lesson[] = [...LESSONS, ...BUILDER_LESSONS]
export const lessonById = (id: string) => ALL_LESSONS.find((l) => l.id === id)
export const EXERCISES = Object.fromEntries(ALL_LESSONS.flatMap((l) => l.exercises.map((e) => [e.id, { ex: e, lesson: l }])))
