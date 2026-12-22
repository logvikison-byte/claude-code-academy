/** Progress rules: XP, levels, streaks and spaced review. Pure functions, no UI. */
export interface ExerciseRecord { right: number; wrong: number; box: number; due: string; concept: string }
export interface Activity { stars: number; xp: number; plays: number; best: number; firstAt: string }
export interface Day { xp: number; seconds: number; lessons: number; reviews: number; missions: number; prompts: number }
export interface JournalEntry { at: string; exercise: string; ask: string; lesson: string; explain: string; fixed: boolean }
export interface Progress {
  v: 1
  name: string
  avatar: { color: number; eyes: number; hat: string }
  xp: number
  activities: Record<string, Activity>
  exercises: Record<string, ExerciseRecord>
  achievements: Record<string, string>
  days: Record<string, Day>
  quests: Record<string, string[]>
  journal: JournalEntry[]
  drafts: Record<string, string>
  settings: { theme: 'auto' | 'light' | 'dark'; sound: boolean; openWorld: boolean; calm: boolean }
  welcomed: boolean
}

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); return today(new Date(y, m - 1, d + n)) }

export const fresh = (): Progress => ({
  v: 1, name: '', avatar: { color: 0, eyes: 0, hat: 'none' }, xp: 0, activities: {}, exercises: {}, achievements: {}, days: {}, quests: {}, journal: [], drafts: {},
  settings: { theme: 'auto', sound: true, openWorld: false, calm: false }, welcomed: false,
})

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
/** Accepts saved data from this version; fills gaps and rejects anything that is not a save. */
export function load(raw: unknown): Progress | null {
  if (!isObj(raw) || raw.v !== 1) return null
  const f = fresh()
  const pick = <K extends keyof Progress>(k: K) => (isObj(f[k]) ? (isObj(raw[k]) ? { ...(f[k] as object), ...(raw[k] as object) } : f[k]) : typeof raw[k] === typeof f[k] ? raw[k] : f[k]) as Progress[K]
  return { v: 1, name: pick('name').slice(0, 40), avatar: pick('avatar'), xp: Math.max(0, Number(pick('xp')) || 0), activities: pick('activities'), exercises: pick('exercises'), achievements: pick('achievements'), days: pick('days'), quests: pick('quests'), journal: Array.isArray(raw.journal) ? raw.journal as JournalEntry[] : [], drafts: pick('drafts'), settings: pick('settings'), welcomed: raw.welcomed === true }
}

/* Level n starts at 50·n·(n−1) XP: 0, 100, 300, 600, 1000… */
export const levelStart = (n: number) => 50 * n * (n - 1)
export const levelOf = (xp: number) => Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2)
const TITLES = ['Newcomer', 'Wayfinder', 'Apprentice', 'Builder', 'Pathmaker', 'Craftsperson', 'Navigator', 'Architect', 'Mentor']
export const titleOf = (level: number) => TITLES[Math.min(level, TITLES.length) - 1]

export const blankDay = (): Day => ({ xp: 0, seconds: 0, lessons: 0, reviews: 0, missions: 0, prompts: 0 })
export function bumpDay(p: Progress, patch: Partial<Day>): void {
  const d = { ...blankDay(), ...p.days[today()] }
  for (const [k, v] of Object.entries(patch)) d[k as keyof Day] += v as number
  p.days[today()] = d
}

/** Pays only for improvement: replaying at the same level earns nothing, beating your stars pays the difference. */
export function finish(p: Progress, id: string, stars: number, base: number, kind: 'lessons' | 'missions' | 'prompts', best = 0): number {
  const old = p.activities[id]
  const worth = Math.round(base * [0, 0.6, 0.8, 1][stars])
  const gain = Math.max(0, worth - (old?.xp ?? 0))
  p.activities[id] = { stars: Math.max(stars, old?.stars ?? 0), xp: Math.max(worth, old?.xp ?? 0), plays: (old?.plays ?? 0) + 1, best: Math.max(best, old?.best ?? 0), firstAt: old?.firstAt ?? today() }
  p.xp += gain
  bumpDay(p, { xp: gain, [kind]: 1 })
  return gain
}

/* Spaced review: a right answer moves a card up a box, a wrong one sends it back to the start. */
export const GAPS = [0, 1, 3, 7, 14, 30]
export function recordAnswer(p: Progress, id: string, concept: string, right: boolean): void {
  const r = p.exercises[id] ?? { right: 0, wrong: 0, box: 0, due: today(), concept }
  // Extra practice on the same day cannot push a card further into the future.
  const early = right && r.right > 0 && r.due > today()
  const box = right ? (early ? r.box : Math.min(r.box + 1, GAPS.length - 1)) : 0
  p.exercises[id] = { concept, right: r.right + (right ? 1 : 0), wrong: r.wrong + (right ? 0 : 1), box, due: early ? r.due : addDays(today(), GAPS[box]) }
}
export const dueCards = (p: Progress) => Object.entries(p.exercises).filter(([, r]) => r.due <= today()).sort((a, b) => a[1].box - b[1].box || b[1].wrong - a[1].wrong).map(([id]) => id)

export function streak(p: Progress): number {
  const active = (d: string) => { const x = p.days[d]; return !!x && (x.xp > 0 || x.lessons + x.reviews + x.missions + x.prompts > 0) }
  let d = today()
  if (!active(d)) d = addDays(d, -1)
  let n = 0
  while (active(d)) { n++; d = addDays(d, -1) }
  return n
}

export function weakConcepts(p: Progress) {
  const by: Record<string, { right: number; wrong: number }> = {}
  for (const r of Object.values(p.exercises)) { const c = (by[r.concept] ??= { right: 0, wrong: 0 }); c.right += r.right; c.wrong += r.wrong }
  return Object.entries(by).filter(([, c]) => c.wrong > 0).map(([concept, c]) => ({ concept, ...c, rate: c.right / (c.right + c.wrong) })).filter((c) => c.rate < 0.8).sort((a, b) => a.rate - b.rate)
}

export interface Quest { id: string; text: string; need: number; of: keyof Day; xp: number }
export const allQuests: Quest[] = [
  { id: 'lesson', text: 'Finish a lesson', need: 1, of: 'lessons', xp: 15 },
  { id: 'xp', text: 'Earn 40 XP', need: 40, of: 'xp', xp: 15 },
  { id: 'mission', text: 'Complete a terminal or GitHub mission', need: 1, of: 'missions', xp: 15 },
  { id: 'review', text: 'Answer 3 review cards correctly', need: 3, of: 'reviews', xp: 15 },
  { id: 'prompt', text: 'Win a prompt battle', need: 1, of: 'prompts', xp: 15 },
]
/** Three quests per day, the same all day. Only offers ones the learner can actually do right now. */
export function questsFor(day: string, can: (q: Quest) => boolean): Quest[] {
  const seed = [...day].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0
  const list = allQuests.filter(can)
  return list.map((q, i) => ({ q, k: (seed >>> (i * 3)) % 97 + i / 10 })).sort((a, b) => a.k - b.k).slice(0, 3).map((x) => x.q)
}
