import type { Exercise } from '../content/types'
export type Answer = number[] | Record<number, number> | string[] | null

const norm = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
/** Returns which parts are wrong, so feedback can point at them. */
export function check(ex: Exercise, a: Answer): { right: boolean; wrong: number[] } {
  let wrong: number[] = []
  if (ex.type === 'choice') { const pick = (a as number[] | null)?.[0]; wrong = pick !== undefined && ex.options[pick]?.right ? [] : [pick ?? -1] }
  if (ex.type === 'order') wrong = ex.items.map((_, i) => i).filter((i) => ex.items[(a as number[])?.[i]] !== ex.items[i])
  if (ex.type === 'match') wrong = ex.pairs.map((_, i) => i).filter((i) => (a as Record<number, number>)?.[i] !== i)
  if (ex.type === 'sort') wrong = ex.items.map((_, i) => i).filter((i) => (a as Record<number, number>)?.[i] !== ex.items[i].in)
  if (ex.type === 'fill') wrong = ex.blanks.map((_, i) => i).filter((i) => !ex.blanks[i].accept.some((x) => norm(x) === norm((a as string[])?.[i] ?? '')))
  return { right: wrong.length === 0, wrong }
}
/** Stable shuffle that never hands back the solved order. */
export function shuffle(n: number, seed: string): number[] {
  let h = [...seed].reduce((x, c) => Math.imul(x ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]] }
  return n > 1 && a.every((x, i) => x === i) ? [...a.slice(1), a[0]] : a
}
export const starsFor = (mistakes: number, hints: number, revealed: boolean) => (revealed ? 1 : mistakes + hints === 0 ? 3 : mistakes + hints <= 2 ? 2 : 1)
