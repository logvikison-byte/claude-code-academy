import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Check, Circle, ExternalLink, Lightbulb, Star } from 'lucide-react'
import { go } from '../router'

export const useTick = () => { const [, set] = useState(0); return () => set((n) => n + 1) }
export const Stars = ({ n, size = 18 }: { n: number; size?: number }) => <span className="inline-flex gap-0.5" role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((i) => <Star key={i} size={size} className={i <= n ? 'text-gold' : 'text-line'} fill="currentColor" strokeWidth={0} />)}</span>
export const Bar = ({ value, label, color = 'var(--clay)' }: { value: number; label: string; color?: string }) => <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-sunk"><motion.div className="h-full rounded-full" style={{ background: color }} initial={false} animate={{ width: `${Math.min(1, value) * 100}%` }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} /></div>
export const Head = ({ title, children, back }: { title: string; children?: ReactNode; back?: { to: string; label: string } }) => (
  <header className="mb-7">
    {back && <button className="btn quiet small -ml-3 mb-2" onClick={() => go(back.to)}><ArrowLeft size={16} />{back.label}</button>}
    <h1 tabIndex={-1} data-page-title className="outline-none">{title}</h1>
    {children && <div className="mt-2 max-w-[62ch] text-soft">{children}</div>}
  </header>)
export const Doc = ({ label, url }: { label: string; url: string }) => <a className="link inline-flex items-center gap-1" href={url} target="_blank" rel="noreferrer">{label}<ExternalLink size={13} aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
export const Sim = ({ children }: { children: ReactNode }) => <span className="chip" title="Nothing here reaches your computer or the internet">{children}</span>

export function Goals({ goals, at }: { goals: { text: string }[]; at: number }) {
  return <ol className="space-y-2" aria-label="Goals">{goals.map((g, i) => <li key={g.text} className={`flex items-start gap-2.5 ${i > at ? 'text-soft' : ''} ${i === at ? 'font-semibold' : ''}`}>
    <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${i < at ? 'bg-good text-card' : i === at ? 'text-clay' : 'text-line'}`}>{i < at ? <Check size={14} strokeWidth={3} /> : <Circle size={18} strokeWidth={2.5} />}</span>
    <span>{g.text}{i < at && <span className="sr-only"> (done)</span>}</span></li>)}</ol>
}
export function Hints({ hints, used, onUse }: { hints: string[]; used: number; onUse: () => void }) {
  return <div className="space-y-2" aria-live="polite">
    {hints.slice(0, used).map((h, i) => <p key={h} className="flex gap-2 rounded-xl bg-sunk px-3 py-2 text-[15px]"><Lightbulb size={17} className="mt-1 shrink-0 text-gold" /><span>{i === 2 && <b>Solution: </b>}{h}</span></p>)}
    {used < hints.length && <button className="btn quiet small -ml-2" onClick={onUse}><Lightbulb size={16} />{used === 0 ? 'Give me a clue' : used === 1 ? 'A bigger clue' : 'Show me the solution'}</button>}
  </div>
}
export function Confetti() {
  const bits = useRef(Array.from({ length: 34 }, (_, i) => ({ x: (i * 37) % 100, d: (i % 7) * .07, r: (i * 71) % 360, c: ['#b4532f', '#a87112', '#5b7f4a', '#3f6f86', '#8a5a78'][i % 5] }))).current
  return <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden" aria-hidden>{bits.map((b, i) => <motion.i key={i} className="absolute block h-3 w-2 rounded-[2px]" style={{ left: `${b.x}%`, background: b.c }} initial={{ y: -30, rotate: b.r }} animate={{ y: '105vh', rotate: b.r + 420 }} transition={{ duration: 2.4 + (i % 5) * .3, delay: b.d, ease: 'easeIn' }} />)}</div>
}
export function Win({ title, stars, gain, children, actions }: { title: string; stars: number; gain: number; children: ReactNode; actions: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return <section className="card mx-auto max-w-2xl p-7 text-center sm:p-10"><Confetti />
    <div className="flex justify-center gap-2">{[1, 2, 3].map((i) => <motion.span key={i} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: .15 * i, type: 'spring', stiffness: 260, damping: 14 }}><Star size={i === 2 ? 60 : 46} className={i <= stars ? 'text-gold' : 'text-line'} fill="currentColor" strokeWidth={0} /></motion.span>)}</div>
    <h2 ref={ref} tabIndex={-1} className="mt-4 text-3xl outline-none">{title}</h2>
    <p className="mt-1 font-semibold text-clay">{gain ? `+${gain} XP` : 'No new XP: beat your best stars to earn more'}<span className="sr-only">, {stars} of 3 stars</span></p>
    <div className="mx-auto mt-4 max-w-[56ch] text-left">{children}</div>
    <div className="mt-7 flex flex-wrap justify-center gap-3">{actions}</div></section>
}
