import { useEffect, useRef, useState } from 'react'
import { MODES } from '../engine/claudeSim'
import type { ClaudeSim } from '../engine/claudeSim'

const STYLE = { you: 'bg-[#2c2822] rounded-lg px-3 py-1.5', claude: '', tool: 'text-[#a9c7d1]', note: 'text-[#bcd79f]' }
export function SessionView({ sim, onChange }: { sim: ClaudeSim; onChange: () => void }) {
  const [text, setText] = useState('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight })
  const act = (f: () => void) => { f(); onChange() }
  return <section className="term" aria-label="Practice Claude Code session">
    <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-[#38332b] bg-[#24211c] px-4 py-2 font-sans text-[13px] text-[#c9bfae]"><span>{sim.running ? 'Practice session in ~/my-site' : 'Terminal in ~/my-site'}</span><span>Simulation with scripted replies</span></div>
    <div ref={box} className="h-72 space-y-2.5 overflow-y-auto px-4 py-3" role="log" aria-live="polite" tabIndex={0}>
      {!sim.entries.length && <p className="text-[#bcd79f]">Type a request in your own words, or /help to see commands.</p>}
      {sim.entries.map((e, i) => <div key={i} className={`break-words whitespace-pre-wrap ${STYLE[e.who]}`}>{e.who === 'you' ? '> ' : e.who === 'tool' ? '● ' : ''}{e.text}</div>)}
      {sim.hint && <p className="text-[#c9bfae]">/ commands   @ files   ! shell   Shift+Tab modes   Esc stop</p>}
      {sim.ask && <div className="rounded-xl border border-[#f0a27e] p-3"><p className="font-semibold">{sim.ask.title}</p>
        <div className="my-2 rounded-lg bg-[#100f0d] px-3 py-2">{sim.ask.body.map((l) => <div key={l} style={{ color: l.startsWith('-') ? '#ff9d94' : l.startsWith('+') ? '#bcd79f' : undefined }}>{l}</div>)}</div>
        <div className="flex flex-col items-start gap-1.5">{sim.ask.options.map((o, i) => <button key={o} className="min-h-9 rounded-lg px-2.5 py-1 hover:bg-[#3a342b]" onClick={() => act(() => sim.answer(i))}>{i + 1}. {o}</button>)}</div></div>}
    </div>
    <form className="flex items-center gap-2 border-t border-[#38332b] px-4 py-2.5" onSubmit={(e) => { e.preventDefault(); if (sim.ask) return; act(() => sim.send(text)); setText('') }}>
      <span className="text-[#f0a27e]" aria-hidden>{sim.running ? '>' : '$'}</span>
      <input id="session-input" className="min-w-0 flex-1" aria-label={sim.running ? 'Message to the practice session' : 'Terminal command'} placeholder={sim.ask ? 'Answer the question above first' : ''} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false}
        onKeyDown={(e) => { if (e.key === 'Tab' && e.shiftKey && sim.running && !sim.ask) { e.preventDefault(); act(() => sim.cycle()) } if (e.key === 'Escape') { if (sim.ask) act(() => sim.interrupt()); else e.currentTarget.blur() } if (sim.ask && /^[1-3]$/.test(e.key) && Number(e.key) <= sim.ask.options.length) { e.preventDefault(); act(() => sim.answer(Number(e.key) - 1)) } }} />
      <button className="rounded-lg bg-[#3a342b] px-3 py-1 font-sans text-sm">Send</button>
    </form>
    {sim.running && <button type="button" className="block w-full border-t border-[#38332b] px-4 py-2 text-left font-sans text-[13px] text-[#c9bfae] hover:bg-[#24211c] disabled:opacity-60" disabled={!!sim.ask} onClick={() => act(() => sim.cycle())}><b className="text-[#f0c36a]">{MODES[sim.mode].label} mode</b>: {MODES[sim.mode].note}. Press here, or Shift+Tab while typing, to switch.</button>}
  </section>
}
