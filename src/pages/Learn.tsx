import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { EXERCISES, lessonById } from '../content/lessons'
import { GLOSSARY } from '../content/glossary'
import { placeOf, stopOpen } from '../content/world'
import { bumpDay, dueCards, recordAnswer } from '../engine/progress'
import { starsFor } from '../engine/answers'
import { change, complete, getProgress, toast, useProgress } from '../store'
import { go } from '../router'
import { ExerciseView } from '../components/ExerciseView'
import type { Outcome } from '../components/ExerciseView'
import { Visual } from '../components/Visuals'
import { Bar, Doc, Head, Win } from '../components/ui'
import { NotFound } from './Core'

export function Terms({ list }: { list: string[] }) {
  const [open, set] = useState<string | null>(null), t = GLOSSARY.find((g) => g.term === open)
  return <div className="mt-4"><div className="flex flex-wrap items-center gap-2"><span className="text-sm text-soft">New words:</span>{list.map((x) => <button key={x} className={`btn small ${open === x ? 'main' : ''}`} aria-expanded={open === x} onClick={() => set(open === x ? null : x)}>{x}</button>)}</div>{t && <p className="mt-2 rounded-xl bg-sunk px-4 py-3" role="status"><b>{t.term}:</b> {t.plain} {t.like && <span className="text-soft">{t.like}</span>}</p>}</div>
}
/** Saves one answer. Hints and retries count as "not yet", so the question comes back sooner. */
const saveAnswer = (id: string, o: Outcome, extra?: (p: Parameters<Parameters<typeof change>[0]>[0], clean: boolean) => void) => change((p) => {
  const { ex, lesson } = EXERCISES[id], clean = o.mistakes === 0 && o.hints < 3
  recordAnswer(p, id, ex.concept, clean)
  if (!clean) p.journal = [{ at: new Date().toISOString(), exercise: id, ask: ex.ask, lesson: lesson.id, explain: ex.explain, fixed: false }, ...p.journal.filter((j) => j.exercise !== id)].slice(0, 60)
  else p.journal = p.journal.map((j) => (j.exercise === id ? { ...j, fixed: true } : j))
  extra?.(p, clean)
})

type Step = { t: 'card'; i: number } | { t: 'ex'; id: string; again: boolean }
export function LessonPage({ id }: { id: string }) {
  const lesson = lessonById(id), place = placeOf(id)
  const [steps, setSteps] = useState<Step[]>(() => lesson ? [...lesson.cards.map((_, i): Step => ({ t: 'card', i })), ...lesson.exercises.map((e): Step => ({ t: 'ex', id: e.id, again: false }))] : [])
  const [at, setAt] = useState(0), [won, setWon] = useState<{ stars: number; gain: number } | null>(null), slips = useRef(0), top = useRef<HTMLDivElement>(null), p = useProgress()
  useEffect(() => { if (at || won) { document.querySelector('main')?.scrollTo(0, 0); top.current?.focus({ preventScroll: true }) } }, [at, won])
  if (!lesson || !place) return <NotFound />
  if (!stopOpen(getProgress(), place.region, place.i)) return <div className="page"><Head title={lesson.title} back={{ to: 'region-' + place.region.id, label: place.region.name }}>This lesson opens when you finish the one before it.</Head><button className="btn main" onClick={() => go(place.region.stops[place.i - 1].route)}>Go to the previous stop</button></div>
  const done = (s: Step & { t: 'ex' }) => (o: Outcome) => {
    saveAnswer(s.id, o)
    slips.current += s.again ? 0 : o.mistakes + o.hints
    const more = !s.again && (o.mistakes > 0 || o.hints >= 3)
    if (more) setSteps((x) => [...x, { ...s, again: true }])
    if (at + 1 >= steps.length && !more) { const stars = slips.current <= 1 ? 3 : slips.current <= 4 ? 2 : 1; setWon({ stars, gain: complete(id, stars, 30, 'lessons') }) } else setAt(at + 1)
  }
  const next = place.region.stops[place.i + 1], step = steps[at]
  if (won) return <div className="page"><Win title="Lesson complete" stars={won.stars} gain={won.gain} actions={<><button className="btn main" onClick={() => go(next?.route ?? 'region-' + place.region.id)}>{next ? `Next: ${next.title}` : 'Back to the map'}</button><button className="btn" onClick={() => go('region-' + place.region.id)}>See the map</button></>}>
    <p className="rounded-xl bg-wash px-4 py-3 text-lg">{lesson.recap}</p><label className="mt-5 block font-semibold" htmlFor="reflect">In your own words, what will you remember? <span className="font-normal text-soft">(optional, saved in My progress)</span><textarea id="reflect" className="field mt-2 font-normal" rows={2} defaultValue={p.drafts['note-' + id] ?? ''} onBlur={(e) => { const v = e.target.value.slice(0, 500); if (v !== (getProgress().drafts['note-' + id] ?? '')) change((x) => { x.drafts['note-' + id] = v }) }} /></label><p className="mt-4 text-[15px] text-soft">Official docs: {lesson.docs.map((d, i) => <span key={d.url + d.label}>{i > 0 && ', '}<Doc {...d} /></span>)}</p></Win></div>
  const card = step.t === 'card' ? lesson.cards[step.i] : null
  return <div className="page !max-w-4xl"><div className="mb-7 flex items-center gap-4"><button className="btn quiet small !px-2" aria-label="Leave lesson" onClick={() => go('region-' + place.region.id)}><X size={20} /></button><div className="flex-1"><Bar label="Lesson progress" value={(at + .15) / steps.length} /></div><span className="text-sm text-soft">{at + 1} of {steps.length}</span></div>
    <div ref={top} tabIndex={-1} className="outline-none"><AnimatePresence mode="wait"><motion.div key={at} initial={{ opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: .18 }}>
      {card ? <>{at === 0 && <p className="mb-4 text-lg text-soft"><b className="text-ink">{lesson.title}.</b> {lesson.intro}</p>}<h1 className="!text-4xl">{card.title}</h1><div className="mt-4 max-w-[65ch] space-y-3 text-lg">{card.body.map((b) => <p key={b}>{b}</p>)}</div>{card.visual && <Visual id={card.visual} />}{card.terms && <Terms list={card.terms} />}<div className="mt-8 flex gap-3">{at > 0 && <button className="btn" onClick={() => setAt(at - 1)}>Back</button>}<button className="btn main" onClick={() => setAt(at + 1)}>{steps[at + 1]?.t === 'ex' ? 'Try it' : 'Next'}</button></div></>
        : step.t === 'ex' && <>{step.again && <p className="mb-3 inline-block rounded-full bg-wash px-3 py-1 text-sm font-semibold">Second look: now try it without help</p>}<ExerciseView key={step.id + step.again} ex={EXERCISES[step.id].ex} seed={step.again ? 'again' : ''} onDone={done(step)} /></>}</motion.div></AnimatePresence></div></div>
}

export function ReviewPage() {
  const p = useProgress()
  const [mode, setMode] = useState<'due' | 'extra'>('due')
  const pick = (m: 'due' | 'extra') => (m === 'due' ? dueCards(getProgress()) : Object.entries(getProgress().exercises).sort((a, b) => b[1].wrong - a[1].wrong).map((x) => x[0])).filter((x) => EXERCISES[x]).slice(0, 8)
  const [queue, setQueue] = useState(() => pick('due').map((id) => ({ id, again: false }))), [at, setAt] = useState(0), [clean, setClean] = useState(0)
  const start = (m: 'due' | 'extra') => { setMode(m); setQueue(pick(m).map((id) => ({ id, again: false }))); setAt(0); setClean(0) }
  if (at >= queue.length) return <div className="page"><Head title={queue.length ? 'Review finished' : 'Nothing due right now'}>{queue.length ? `${clean} of ${queue.filter((q) => !q.again).length} right first time. The rest will come back soon.` : Object.keys(p.exercises).length ? 'Come back tomorrow, or practise anyway. Extra practice does not earn XP.' : 'Finish a lesson first. Its questions will return here at the right moment.'}</Head><div className="flex flex-wrap gap-3">{dueCards(p).length > 0 && <button className="btn main" onClick={() => start('due')}>Review {dueCards(p).length} more</button>}<button className="btn" onClick={() => go('home')}>Home</button>{Object.keys(p.exercises).length > 0 && <button className="btn" onClick={() => start('extra')}>Practise anyway</button>}</div></div>
  const q = queue[at], { ex, lesson } = EXERCISES[q.id]
  return <div className="page !max-w-4xl"><Head title="Review">From the lesson "{lesson.title}". Try to remember before you look.</Head><div className="mb-7"><Bar label="Review progress" value={at / queue.length} /></div>
    <ExerciseView key={at} ex={ex} seed={`r${p.exercises[q.id]?.right ?? 0}${q.again}`} next={at + 1 < queue.length ? 'Next' : 'Finish'} onDone={(o) => { const wasDue = mode === 'due' && !q.again; saveAnswer(q.id, o, (x, ok) => { if (ok && wasDue) { x.xp += 3; bumpDay(x, { xp: 3, reviews: 1 }) } }); if (starsFor(o.mistakes, o.hints, false) === 3) { if (!q.again) setClean((c) => c + 1); if (wasDue) toast('xp', '+3 XP') } if ((o.mistakes || o.hints >= 3) && !q.again) setQueue((x) => [...x, { id: q.id, again: true }]); setAt(at + 1) }} /></div>
}
