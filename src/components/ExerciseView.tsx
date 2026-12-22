import { useMemo, useRef, useState } from 'react'
import { Reorder } from 'motion/react'
import { ArrowDown, ArrowUp, Check, GripVertical, X } from 'lucide-react'
import type { Exercise } from '../content/types'
import { check, shuffle } from '../engine/answers'
import type { Answer } from '../engine/answers'
import { Sandbox } from '../engine/sandbox'
import { ClaudeSim } from '../engine/claudeSim'
import { sfx } from '../store'
import { Goals, Hints, useTick } from './ui'
import { TerminalView } from './TerminalView'
import { SessionView } from './SessionView'

export interface Outcome { mistakes: number; hints: number }
export function ExerciseView({ ex, seed = '', onDone, next = 'Continue' }: { ex: Exercise; seed?: string; onDone: (o: Outcome) => void; next?: string }) {
  const [answer, setAnswer] = useState<Answer>(() => (ex.type === 'order' ? shuffle(ex.items.length, ex.id + seed) : ex.type === 'fill' ? ex.blanks.map(() => '') : null))
  const [mistakes, setMistakes] = useState(0), [hints, setHints] = useState(0), [won, setWon] = useState(false), [wrong, setWrong] = useState<number[] | null>(null), [at, setAt] = useState(0)
  const live = useRef<{ box?: Sandbox; sim?: ClaudeSim }>({}), tick = useTick()
  if (ex.type === 'terminal' && !live.current.box) { live.current.box = new Sandbox(); ex.setup(live.current.box) }
  if (ex.type === 'session' && !live.current.sim) { live.current.sim = new ClaudeSim(); ex.setup?.(live.current.sim) }

  const set = (a: Answer) => { if (!won) { setAnswer(a); setWrong(null) } }
  const submit = () => {
    const r = check(ex, answer)
    if (r.right) { setWon(true); setWrong(null); sfx('good') } else { setWrong(r.wrong); setMistakes((m) => m + 1); sfx('bad') }
  }
  const advance = () => {
    let i = at
    if (ex.type === 'terminal') while (i < ex.goals.length && ex.goals[i].check(live.current.box!)) i++
    if (ex.type === 'session') while (i < ex.goals.length && ex.goals[i].check(live.current.sim!)) i++
    if (i !== at) { setAt(i); sfx('good') }
    if ((ex.type === 'terminal' || ex.type === 'session') && i === ex.goals.length) setWon(true)
    tick()
  }
  const isLive = ex.type === 'terminal' || ex.type === 'session'
  const ready = ex.type === 'choice' ? !!(answer as number[] | null)?.length : ex.type === 'match' ? Object.keys(answer ?? {}).length === ex.pairs.length : ex.type === 'sort' ? Object.keys(answer ?? {}).length === ex.items.length : ex.type === 'fill' ? (answer as string[]).every((s) => s.trim()) : true

  return <div>
    <h2 className="mb-5">{ex.ask}</h2>
    {ex.type === 'choice' && <Choice ex={ex} seed={seed} a={answer as number[] | null} set={set} won={won} wrong={wrong} />}
    {ex.type === 'order' && <Order ex={ex} a={answer as number[]} set={set} won={won} wrong={wrong} />}
    {ex.type === 'match' && <Match ex={ex} seed={seed} a={(answer ?? {}) as Record<number, number>} set={set} won={won} wrong={wrong} />}
    {ex.type === 'sort' && <Sort ex={ex} seed={seed} a={(answer ?? {}) as Record<number, number>} set={set} won={won} wrong={wrong} />}
    {ex.type === 'fill' && <Fill ex={ex} a={answer as string[]} set={set} won={won} wrong={wrong} submit={submit} />}
    {isLive && <div className="grid gap-5 lg:grid-cols-[1fr_260px]"><div>{ex.type === 'terminal' ? <TerminalView box={live.current.box!} onChange={advance} height={260} /> : <SessionView sim={live.current.sim!} onChange={advance} />}</div><Goals goals={ex.goals} at={at} /></div>}

    <div className="mt-6 space-y-4" aria-live="polite">
      {wrong && ex.type !== 'choice' && <p className="rounded-xl bg-badwash px-4 py-3">Not yet. {ex.type === 'order' ? 'The marked steps are out of place.' : `${wrong.length === 1 ? 'One' : wrong.length} still ${wrong.length === 1 ? 'needs' : 'need'} another look.`} Change it and check again.</p>}
      {won && <p className="rounded-xl bg-goodwash px-4 py-3"><b>That's right.</b> {ex.explain}</p>}
      {!won && (mistakes > 0 || hints > 0 || isLive || ex.type !== 'choice') && <Hints hints={ex.hints} used={hints} onUse={() => setHints((h) => h + 1)} />}
      {won ? <button className="btn main" autoFocus onClick={() => onDone({ mistakes, hints })}>{next}</button> : !isLive && <button className="btn main" disabled={!ready} onClick={submit}>Check answer</button>}
    </div></div>
}
type Part<T extends Exercise['type'], A> = { ex: Extract<Exercise, { type: T }>; a: A; set: (a: Answer) => void; won: boolean; wrong: number[] | null; seed?: string }

function Choice({ ex, a, set, won, wrong, seed }: Part<'choice', number[] | null>) {
  const order = useMemo(() => shuffle(ex.options.length, ex.id + seed), [ex, seed])
  return <div className="space-y-2.5" role="group" aria-label="Answers">{order.map((i) => { const on = a?.[0] === i, mark = on && won ? 'good' : on && wrong ? 'bad' : undefined
    return <div key={i}><button className="choice" aria-pressed={on} data-on={on} data-mark={mark} disabled={won} onClick={() => set([i])}>{ex.options[i].text}</button>{mark && <p className="px-4 pt-2 text-[15px] text-soft" role="status">{ex.options[i].why}</p>}</div> })}</div>
}
function Order({ ex, a, set, won, wrong }: Part<'order', number[]>) {
  const move = (i: number, d: number) => { const b = [...a]; [b[i], b[i + d]] = [b[i + d], b[i]]; set(b) }
  return <><p className="mb-3 text-soft">Drag the steps, or use the arrows. First step at the top.</p><Reorder.Group axis="y" values={a} onReorder={(v) => set(v as number[])} className="space-y-2">{a.map((v, i) => <Reorder.Item key={v} value={v} dragListener={!won} className="choice flex items-center gap-2 !py-2" data-mark={won ? 'good' : wrong?.includes(i) ? 'bad' : undefined}>
    <GripVertical size={18} className="shrink-0 cursor-grab text-soft" aria-hidden /><span className="flex-1">{ex.items[v]}</span>
    {!won && <><button className="btn quiet small !px-2" aria-label={`Move "${ex.items[v]}" up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={17} /></button><button className="btn quiet small !px-2" aria-label={`Move "${ex.items[v]}" down`} disabled={i === a.length - 1} onClick={() => move(i, 1)}><ArrowDown size={17} /></button></>}</Reorder.Item>)}</Reorder.Group></>
}
function Match({ ex, a, set, won, wrong, seed }: Part<'match', Record<number, number>>) {
  const right = useMemo(() => shuffle(ex.pairs.length, ex.id + seed), [ex, seed])
  const firstFree = (m: Record<number, number>) => { const i = ex.pairs.findIndex((_, k) => m[k] === undefined); return i < 0 ? null : i }
  const [sel, setSel] = useState<number | null>(0)
  const pick = (r: number) => { if (sel === null) return; const m = { ...a }; for (const k of Object.keys(m)) if (m[+k] === r) delete m[+k]; m[sel] = r; set(m); setSel(firstFree(m)) }
  return <><p className="mb-3 text-soft">Choose on the left, then its partner on the right.</p><div className="grid gap-4 md:grid-cols-2"><div className="space-y-2" role="group" aria-label="Items">{ex.pairs.map(([l], i) => <button key={l} className="choice" disabled={won} aria-pressed={sel === i} data-on={sel === i && !won} data-mark={won ? 'good' : wrong?.includes(i) ? 'bad' : undefined} onClick={() => setSel(i)}><b>{l}</b><span className="block min-h-6 text-[15px] text-soft">{a[i] !== undefined ? ex.pairs[a[i]][1] : '…'}</span></button>)}</div>
    {!won && <div className="space-y-2" role="group" aria-label="Partners">{right.map((r) => { const used = Object.values(a).includes(r); return <button key={r} className={`choice ${used ? 'opacity-50' : ''}`} onClick={() => pick(r)}>{ex.pairs[r][1]}</button> })}</div>}</div></>
}
function Sort({ ex, a, set, won, wrong, seed }: Part<'sort', Record<number, number>>) {
  const order = useMemo(() => shuffle(ex.items.length, ex.id + seed), [ex, seed]), [sel, setSel] = useState<number | null>(null)
  const drop = (b: number, i = sel) => { if (i === null || won) return; set({ ...a, [i]: b }); setSel(null) }
  const item = (i: number) => <button key={i} draggable={!won} onDragStart={(e) => { e.dataTransfer.setData('text/plain', String(i)); setSel(i) }} onDragEnd={() => setSel(null)} className="choice !w-auto max-w-full !py-2" disabled={won} aria-pressed={sel === i} data-on={sel === i} data-mark={won ? 'good' : wrong?.includes(i) ? 'bad' : undefined} onClick={(e) => { e.stopPropagation(); setSel(sel === i ? null : i) }}>{ex.items[i].text}</button>
  const loose = order.filter((i) => a[i] === undefined)
  return <><p className="mb-3 text-soft">Drag each one into place, or press it and then press a box.</p>{loose.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{loose.map(item)}</div>}
    <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">{ex.buckets.map((b, bi) => <div key={b} className={`min-h-32 rounded-2xl border-2 border-dashed p-3 ${sel !== null ? 'border-clay bg-wash' : 'bg-sunk'}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const i = Number(e.dataTransfer.getData('text/plain')); if (Number.isInteger(i) && ex.items[i]) drop(bi, i) }}>
      <button className="mb-2 min-h-9 w-full font-semibold" disabled={sel === null || won} onClick={() => drop(bi)}>{b}{sel !== null && <span className="font-normal text-clay"> · put it here</span>}</button><div className="flex flex-wrap gap-2">{order.filter((i) => a[i] === bi).map(item)}</div></div>)}</div></>
}
function Fill({ ex, a, set, won, wrong, submit }: Part<'fill', string[]> & { submit: () => void }) {
  return <form className="term flex flex-wrap items-center gap-y-2 px-4 py-4 text-base" onSubmit={(e) => { e.preventDefault(); if (!won) submit() }}>{ex.template.split('___').map((t, i) => <span key={i} className="contents"><span className="whitespace-pre">{t}</span>{i < ex.blanks.length && <span className="inline-flex items-center"><input id={`blank-${ex.id}-${i}`} className="mx-1 w-32 border-b-2 px-1" style={{ borderColor: won ? '#bcd79f' : wrong?.includes(i) ? '#ff9d94' : '#f0a27e' }} aria-label={ex.blanks[i].label} placeholder={ex.blanks[i].label} value={a[i]} readOnly={won} autoCapitalize="off" autoComplete="off" spellCheck={false} onChange={(e) => set(a.map((x, k) => (k === i ? e.target.value : x)))} />{won ? <Check size={16} color="#bcd79f" /> : wrong?.includes(i) ? <X size={16} color="#ff9d94" /> : null}</span>}</span>)}<button className="sr-only">Check</button></form>
}
