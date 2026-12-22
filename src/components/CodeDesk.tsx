import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, FileCode2, Play, Search, X } from 'lucide-react'
import { lineDiff } from '../engine/sandbox'
import { pageFor, SANDBOX } from '../engine/runner'
import type { Run } from '../engine/runner'

const lines = (t: string) => t.replace(/\n$/, '').split('\n')
export interface Mark { file: string; line: number; tone: 'good' | 'bad' | 'info' }
const TONE = { good: 'bg-[#33492a]', bad: 'bg-[#5a2b2a]', info: 'bg-[#43352a]' }

/** Files on the left, code on the right. With onLine, every line can be pressed as evidence. */
export function CodeDesk({ files, open, setOpen, onLine, marks = [], search }: { files: Record<string, string>; open: string; setOpen: (f: string) => void; onLine?: (file: string, line: number, text: string) => void; marks?: Mark[]; search?: boolean }) {
  const [q, setQ] = useState(''), names = Object.keys(files), top = useRef<HTMLOListElement>(null)
  const hits = useMemo(() => (q.trim().length < 2 ? [] : names.flatMap((f) => lines(files[f]).map((text, i) => ({ f, i: i + 1, text })).filter((x) => x.text.toLowerCase().includes(q.trim().toLowerCase())))), [q, files])
  const [flash, setFlash] = useState(0)
  useEffect(() => { if (flash) top.current?.children[flash - 1]?.scrollIntoView({ block: 'nearest' }) }, [flash, open])
  const show = (f: string, i = 0) => { setOpen(f); setFlash(i) }
  return <div>
    {search && <div className="mb-3"><label className="relative block"><span className="sr-only">Search all files</span><Search size={17} className="absolute top-3.5 left-3 text-soft" /><input id="code-search" className="field !pl-9" placeholder="Search all files" value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" autoComplete="off" spellCheck={false} /></label>
      {q.trim().length >= 2 && <ul className="mt-2 max-h-44 overflow-y-auto rounded-xl border bg-card" aria-label="Search results">{hits.map((h) => <li key={h.f + h.i}><button className="flex w-full gap-3 px-3 py-1.5 text-sm hover:bg-sunk" onClick={() => show(h.f, h.i)}><span className="shrink-0 text-soft">{h.f}:{h.i}</span><code className="truncate">{h.text.trim()}</code></button></li>)}{!hits.length && <li className="px-3 py-2 text-sm text-soft">No line contains that.</li>}</ul>}</div>}
    <div className={names.length > 5 ? 'grid gap-3 md:grid-cols-[210px_1fr]' : 'space-y-3'}><div role="group" aria-label="Files" className={`flex flex-wrap gap-1.5 ${names.length > 5 ? 'content-start md:flex-col md:flex-nowrap' : ''}`}>{names.map((f) => { const cut = f.lastIndexOf('/') + 1; return <button key={f} aria-pressed={open === f} onClick={() => show(f)} className={`flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm ${open === f ? 'bg-clay font-semibold text-clayink' : 'bg-sunk hover:bg-wash'}`}><FileCode2 size={15} className="shrink-0" /><span><span className={open === f ? '' : 'text-soft'}>{f.slice(0, cut)}</span>{f.slice(cut)}</span></button> })}</div>
      <ol ref={top} className="term max-h-[430px] min-h-40 overflow-auto py-3 !text-[13px]" aria-label={open} tabIndex={onLine ? undefined : 0}>{lines(files[open]).map((t, i) => { const m = marks.find((x) => x.file === open && x.line === i + 1), row = <><span className="inline-block w-9 shrink-0 pr-3 text-right text-[#a89f8e] select-none" aria-hidden>{i + 1}</span><span className="whitespace-pre">{t || ' '}</span></>
        return <li key={i} className={`w-max min-w-full ${m ? TONE[m.tone] : flash === i + 1 ? TONE.info : ''}`}>{onLine && t.trim() ? <button className="flex w-full min-w-full py-px pr-4 hover:bg-[#3a342b] focus-visible:-outline-offset-2" aria-label={`Line ${i + 1}: ${t.trim()}`} onClick={() => onLine(open, i + 1, t)}>{row}</button> : <span className="flex py-px pr-4">{row}</span>}</li> })}</ol></div></div>
}

/** The changed lines, with a little of what surrounds them. Worked out from the real files. */
export function Change({ before, after }: { before: Record<string, string>; after: Record<string, string> }) {
  const changed = Object.keys({ ...before, ...after }).filter((f) => before[f] !== after[f])
  return <div className="space-y-3">{changed.map((f) => { const d = lineDiff(before[f] ?? '', after[f] ?? ''), near = d.map((_, i) => d.slice(Math.max(0, i - 1), i + 2).some((l) => l[0] !== ' '))
    return <div key={f}><b className="font-mono text-sm">{f}</b><pre className="term mt-1 max-h-96 overflow-auto py-2 !text-[13px]" tabIndex={0}>{d.map((l, i) => near[i] ? <div key={i} className={`w-max min-w-full px-3 ${l[0] === '+' ? 'bg-[#2b3a22] text-[#cfe6b8]' : l[0] === '-' ? 'bg-[#472524] text-[#ffc0ba]' : ''}`}>{l[0] !== ' ' && <span className="sr-only">{l[0] === '+' ? 'Added: ' : 'Removed: '}</span>}{l}</div> : near[i - 1] ? <div key={i} className="px-3 text-[#a89f8e]" aria-hidden>…</div> : null)}</pre></div> })}</div>
}

export function Results({ run, busy }: { run: Run | null; busy?: boolean }) {
  if (busy) return <p className="rounded-xl bg-sunk px-4 py-3" role="status">Running the tests…</p>
  if (!run) return null
  const bad = run.results.filter((r) => !r.ok).length
  return <div className="term p-4" role="status" aria-label="Test results"><AnimatePresence><ul className="space-y-2">{run.results.map((r, i) => <motion.li key={r.name} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .05 }}><span className={`flex gap-2 ${r.ok ? 'text-[#bcd79f]' : 'text-[#ff9d94]'}`}>{r.ok ? <Check size={17} className="mt-0.5 shrink-0" aria-label="Passed" /> : <X size={17} className="mt-0.5 shrink-0" aria-label="Failed" />}{r.name}</span>{r.error && <p className="ml-6 break-words">{r.error}{r.file && <span className="block text-[#c9bfae]">at {r.file}:{r.line}</span>}</p>}</motion.li>)}</ul></AnimatePresence>
    {run.logs.length > 0 && <div className="mt-3 border-t border-[#38332b] pt-3"><p className="font-sans text-sm text-[#c9bfae]">Printed while running</p>{run.logs.map((l, i) => <p key={i}>{l}</p>)}</div>}
    <p className="mt-3 border-t border-[#38332b] pt-3 font-semibold">{run.problem && !run.results.length ? run.problem : bad ? `${bad} failed, ${run.results.length - bad} passed` : `${run.results.length} passed`}</p></div>
}
export const RunButton = ({ onRun, busy, again, small }: { onRun: () => void; busy: boolean; again?: boolean; small?: boolean }) => <button className={`btn ${again ? '' : 'main'} ${small ? 'small' : ''}`} disabled={busy} onClick={onRun}><Play size={17} />{again ? 'Run the tests again' : 'Run the tests'}</button>

/** A live copy of a page, sealed off from the rest of the app. */
export const LivePage = ({ html, title, className = 'h-72' }: { html: string; title: string; className?: string }) => { const doc = useMemo(() => pageFor({ html }), [html]); return <iframe key={doc} title={title} sandbox={SANDBOX} srcDoc={doc} className={`w-full rounded-xl border bg-white ${className}`} /> }
