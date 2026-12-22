import type { Sandbox } from '../engine/sandbox'
import type { ClaudeSim } from '../engine/claudeSim'

interface Base { id: string; concept: string; ask: string; hints: [string, string, string]; explain: string }
export interface Goal<T> { text: string; check: (x: T) => boolean }
export type Exercise = Base & (
  | { type: 'choice'; options: { text: string; right?: boolean; why: string }[] }
  | { type: 'match'; pairs: [string, string][] }
  | { type: 'order'; items: string[] }
  | { type: 'sort'; buckets: string[]; items: { text: string; in: number }[] }
  | { type: 'fill'; template: string; blanks: { accept: string[]; label: string }[] }
  | { type: 'terminal'; setup: (s: Sandbox) => void; goals: Goal<Sandbox>[] }
  | { type: 'session'; setup?: (s: ClaudeSim) => void; goals: Goal<ClaudeSim>[] }
)
export type VisualId = 'chat-vs-code' | 'loop' | 'reach' | 'paths' | 'terminal' | 'install' | 'interface' | 'context' | 'modes' | 'cycle' | 'project-map' | 'error-parts' | 'green-loop'
export interface Lesson {
  id: string; title: string; minutes: number; intro: string
  cards: { title: string; body: string[]; visual?: VisualId; terms?: string[] }[]
  exercises: Exercise[]
  docs: { label: string; url: string }[]
  recap: string
}
export interface Mission {
  id: string; title: string; story: string; learn: string
  setup: (s: Sandbox) => void
  goals: (Goal<Sandbox> & { hints: [string, string, string] })[]
  explain: string; xp: number; skill: string; docs?: { label: string; url: string }
}
