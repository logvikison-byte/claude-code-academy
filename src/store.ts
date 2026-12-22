import { useSyncExternalStore } from 'react'
import * as P from './engine/progress'
import type { Progress } from './engine/progress'
import { ACHIEVEMENTS, LESSON_IDS, regionById, regionState, stopOpen } from './content/world'
import { play } from './sound'

const KEY = 'claude-code-academy'
export interface Toast { id: number; kind: 'xp' | 'level' | 'badge' | 'quest' | 'info'; title: string; text?: string }

let state: Progress = P.fresh()
let toasts: Toast[] = []
export let canSave = true
try {
  const raw = localStorage.getItem(KEY)
  if (raw) {
    let parsed: Progress | null = null
    try { parsed = P.load(JSON.parse(raw)) } catch { /* handled below */ }
    if (parsed) state = parsed
    else localStorage.setItem(KEY + '-unreadable', raw) // never throw away a save we cannot read
  }
  localStorage.setItem(KEY + '-check', '1')
  localStorage.removeItem(KEY + '-check')
} catch { canSave = false }

const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { canSave = false } }
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { const p = P.load(JSON.parse(e.newValue)); if (p) { state = p; emit() } } catch { /* ignore */ } } })

let n = 0
export function toast(kind: Toast['kind'], title: string, text?: string) {
  const id = ++n
  toasts = [...toasts.slice(-3), { id, kind, title, text }]
  emit()
  setTimeout(() => dismiss(id), kind === 'xp' ? 2600 : 5200)
}
export function dismiss(id: number) { toasts = toasts.filter((t) => t.id !== id); emit() }

export function todaysQuests(p: Progress): P.Quest[] {
  return (p.quests['plan:' + P.today()] ?? []).map((id) => P.allQuests.find((q) => q.id === id)!).filter(Boolean)
}
function plan(p: Progress) {
  const key = 'plan:' + P.today()
  if (p.quests[key]) return
  const left = (id: string) => { const r = regionById(id)!; return regionState(p, r) !== 'locked' && r.stops.some((s) => !p.activities[s.id]) }
  const village = regionById('village')!
  p.quests[key] = P.questsFor(P.today(), (q) => q.id === 'lesson' ? LESSON_IDS.some((l) => !p.activities[l]) : q.id === 'mission' ? left('terminal') || left('builder') || left('fortress') : q.id === 'prompt' ? left('arena') : q.id === 'review' ? P.dueCards(p).length >= 3 : village.stops.some((s, i) => stopOpen(p, village, i) && !p.activities[s.id]) || left('terminal') || left('builder') || left('fortress') || left('arena')).map((q) => q.id)
}

/** The single way to change progress. Pays quests and badges, saves, then tells the screen. */
export function change(fn: (p: Progress) => void) {
  const p = structuredClone(state)
  const before = P.levelOf(p.xp)
  plan(p)
  fn(p)
  const day = P.today(), done = (p.quests[day] ??= [])
  for (const q of (p.quests['plan:' + day] ?? []).map((id) => P.allQuests.find((x) => x.id === id)!).filter(Boolean)) {
    if (done.includes(q.id) || (p.days[day]?.[q.of] ?? 0) < q.need) continue
    done.push(q.id); p.xp += q.xp; P.bumpDay(p, { xp: q.xp })
    toast('quest', 'Daily quest complete', `${q.text} · +${q.xp} XP`)
  }
  const s = P.streak(p)
  for (const a of ACHIEVEMENTS) if (!p.achievements[a.id] && a.got(p, s)) { p.achievements[a.id] = day; toast('badge', a.name, a.hat ? `${a.how}. New hat unlocked!` : a.how); if (p.settings.sound) play('badge') }
  state = p
  const after = P.levelOf(p.xp)
  if (after > before) { toast('level', `Level ${after}: ${P.titleOf(after)}`, 'You levelled up.'); if (p.settings.sound) play('level') }
  save(); emit()
}
export function complete(id: string, stars: number, base: number, kind: 'lessons' | 'missions' | 'prompts', best = 0): number {
  let gain = 0
  change((p) => {
    const old = p.activities[id]
    if (old && stars > old.stars) p.quests.improved = [...new Set([...(p.quests.improved ?? []), id])]
    gain = P.finish(p, id, stars, base, kind, best)
  })
  if (gain) toast('xp', `+${gain} XP`)
  return gain
}
export function replaceSave(raw: string): boolean { try { const p = P.load(JSON.parse(raw)); if (!p) return false; state = p; save(); emit(); return true } catch { return false } }
export const exportSave = () => JSON.stringify(state)
export function reset() { const s = state.settings; state = { ...P.fresh(), settings: s }; save(); emit() }
export const sfx = (name: Parameters<typeof play>[0]) => { if (state.settings.sound) play(name) }
export const getProgress = () => state
export const useProgress = () => useSyncExternalStore(sub, () => state)
export const useToasts = () => useSyncExternalStore(sub, () => toasts)
