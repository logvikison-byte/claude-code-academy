import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Sandbox } from '../engine/sandbox'

const COLOR = { cmd: '#f0a27e', out: '#efe8da', err: '#ff9d94', tip: '#bcd79f' }
export function TerminalView({ box, onChange, height = 320, label = 'Practice terminal' }: { box: Sandbox; onChange: () => void; height?: number; label?: string }) {
  const [text, setText] = useState(''), [back, setBack] = useState(0)
  const end = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null)
  const lines = box.log.length
  useEffect(() => { if (end.current) end.current.scrollTop = end.current.scrollHeight }, [lines])
  const run = () => { box.run(text); setText(''); setBack(0); onChange() }
  const key = (e: KeyboardEvent) => {
    const past = box.ran.map((r) => r.cmd)
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const n = Math.max(0, Math.min(past.length, back + (e.key === 'ArrowUp' ? 1 : -1))); setBack(n); setText(n ? past[past.length - n] : ''); e.preventDefault() }
    // Tab completes a half-typed word; on an empty line it still moves focus, so keyboard users are never stuck.
    if (e.key === 'Tab' && !e.shiftKey && text) { const t = box.complete(text); if (t !== text) { setText(t); e.preventDefault() } }
    if (e.key === 'l' && e.ctrlKey) { box.log = []; onChange(); e.preventDefault() }
  }
  return <section className="term flex flex-col" aria-label={label} onClick={() => { if (!window.getSelection()?.toString()) input.current?.focus() }}>
    <div className="flex items-center justify-between border-b border-[#38332b] bg-[#24211c] px-4 py-2 font-sans text-[13px] text-[#c9bfae]"><span>{label}</span><span>Simulation: safe to experiment</span></div>
    <div ref={end} className="overflow-y-auto px-4 py-3" style={{ height }} role="log" aria-live="polite" tabIndex={0}>
      {!lines && <p style={{ color: COLOR.tip }}>Type a command and press Enter. Type help if you are stuck.</p>}
      {box.log.map((l, i) => <div key={i} className="break-words whitespace-pre-wrap" style={{ color: COLOR[l.kind] }}>{l.kind === 'tip' ? '→ ' : ''}{l.text || '\u00a0'}</div>)}
    </div>
    <form className="flex items-center gap-2 border-t border-[#38332b] px-4 py-2.5" onSubmit={(e) => { e.preventDefault(); run() }}>
      <label className="shrink-0" style={{ color: COLOR.cmd }} htmlFor="terminal-input">{box.short()}$</label>
      <input id="terminal-input" ref={input} className="min-w-0 flex-1" aria-label="Terminal command" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={key} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
      <button className="rounded-lg bg-[#3a342b] px-3 py-1 font-sans text-sm">Run</button>
    </form></section>
}
