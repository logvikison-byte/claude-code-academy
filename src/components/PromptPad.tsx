import { Check, Minus, X } from 'lucide-react'
import { CRITERIA } from '../engine/prompt'
import type { PromptResult } from '../engine/prompt'
export function Marks({ result }: { result: PromptResult }) {
  return <ul className="grid gap-2 sm:grid-cols-2" aria-label="Prompt feedback">{result.marks.map((m) => { const c = CRITERIA.find((x) => x.id === m.id)!; return <li key={m.id} className={`rounded-xl p-3 ${m.score === 1 ? 'bg-goodwash' : m.score ? 'bg-wash' : 'bg-badwash'}`}><b className="flex items-center gap-1.5">{m.score === 1 ? <Check size={17} /> : m.score ? <Minus size={17} /> : <X size={17} />}{c.name}<span className="sr-only">: {m.score === 1 ? 'yes' : m.score ? 'partly' : 'missing'}</span></b><p className="text-[15px]">{m.score === 1 ? <>Found: {m.evidence.map((e) => `"${e.trim()}"`).join(', ')}</> : m.tip}</p></li> })}</ul>
}
export const Checklist = () => <ul className="space-y-1.5 text-[15px]">{CRITERIA.map((c) => <li key={c.id}><b>{c.name}.</b> <span className="text-soft">{c.ask}</span></li>)}</ul>
