import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { RotateCcw, ShieldCheck, ShieldQuestion, ShieldX } from 'lucide-react'
import { CASES } from '../content/detective'
import { BUGS } from '../content/bugs'
import { KITS } from '../content/features'
import { GIT_QUESTS, missionById, TERMINAL_MISSIONS } from '../content/missions'
import { PROMPTS } from '../content/prompts'
import { PATROL } from '../content/patrol'
import type { Card } from '../content/patrol'
import { Sandbox } from '../engine/sandbox'
import { scorePrompt } from '../engine/prompt'
import type { PromptResult } from '../engine/prompt'
import { shuffle, starsFor } from '../engine/answers'
import { nextStop, placeOf, regionById, REGIONS, regionState, stopOpen } from '../content/world'
import { change, complete, getProgress, sfx, useProgress } from '../store'
import { go } from '../router'
import { TerminalView } from '../components/TerminalView'
import { FilePanel, GitFlow, HubPanel } from '../components/GitPanels'
import { Checklist, Marks } from '../components/PromptPad'
import { Bar, Doc, Goals, Head, Hints, Sim, Stars, useTick, Win } from '../components/ui'
import { KIND, NotFound } from './Core'

export function Gate({ id, children }: { id: string; children: ReactNode }) {
  const at = placeOf(id)
  const [open] = useState(() => !!at && stopOpen(getProgress(), at.region, at.i))
  if (!at) return <NotFound />
  if (open) return <>{children}</>
  const locked = regionState(getProgress(), at.region) === 'locked', to = locked ? { text: at.region.needs!.text, route: at.region.needs!.route } : { text: `Finish "${at.region.stops[at.i - 1].title}"`, route: at.region.stops[at.i - 1].route }
  return <div className="page"><Head title={at.stop.title} back={{ to: 'region-' + at.region.id, label: at.region.name }}>{to.text} first, and this opens.</Head><button className="btn main" onClick={() => go(to.route)}>Take me there</button></div>
}
export function After({ id }: { id: string }) { const at = placeOf(id)!, n = at.region.stops[at.i + 1]; return <>{n && <button className="btn main" onClick={() => go(n.route)}>Next: {n.title}</button>}<button className={`btn ${n ? '' : 'main'}`} onClick={() => go('region-' + at.region.id)}>{at.region.name}</button></> }

export function MissionPage({ id }: { id: string }) {
  const m = missionById(id)!, git = m.skill === 'git', tick = useTick()
  const make = () => { const s = new Sandbox(); m.setup(s); return s }
  const box = useRef<Sandbox>(null as unknown as Sandbox); box.current ??= make()
  const [at, setAt] = useState(0), [hint, setHint] = useState(0), [won, setWon] = useState<{ stars: number; gain: number } | null>(null), used = useRef(0), solved = useRef(false)
  const change_ = () => { let i = at; while (i < m.goals.length && m.goals[i].check(box.current)) i++; if (i > at) { setAt(i); setHint(0); sfx('good') } if (i === m.goals.length && !won) { const stars = starsFor(0, used.current, solved.current); setWon({ stars, gain: complete(id, stars, m.xp, 'missions') }) } tick() }
  const restart = () => { box.current = make(); setAt(0); setHint(0); setWon(null); used.current = 0; solved.current = false; tick() }
  const goals = <section className="card"><div className="mb-3 flex items-center justify-between"><h2 className="!text-xl">Goals</h2><button className="btn quiet small" onClick={restart}><RotateCcw size={15} />Restart</button></div><Goals goals={m.goals} at={at} />{!won && <div className="mt-4"><Hints hints={m.goals[at].hints} used={hint} onUse={() => { setHint(hint + 1); used.current++; if (hint === 2) solved.current = true }} /></div>}</section>
  return <div className="page !max-w-7xl"><Head title={m.title} back={{ to: git ? 'region-fortress' : 'region-terminal', label: git ? 'GitHub Fortress' : 'Terminal Kingdom' }}><p>{m.story}</p></Head>
    {won && <div className="mb-8"><Win title="Mission complete" stars={won.stars} gain={won.gain} actions={<><After id={id} /><button className="btn" onClick={restart}>Play again</button></>}><p>{m.explain}</p>{m.docs && <p className="mt-3 text-[15px]">Reference: <Doc {...m.docs} /></p>}</Win></div>}
    {git ? <div className="space-y-5"><GitFlow box={box.current} /><div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]"><div className="space-y-5"><TerminalView box={box.current} onChange={change_} height={270} /><FilePanel box={box.current} onChange={change_} /></div><div className="space-y-5">{goals}<HubPanel box={box.current} onChange={change_} /></div></div></div>
      : <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]"><TerminalView box={box.current} onChange={change_} height={360} />{goals}</div>}</div>
}

function Rows({ region }: { region: string }) {
  const p = useProgress(), r = regionById(region)!, s = regionState(p, r)
  return <>{s === 'locked' && <p className="mb-3 rounded-xl bg-wash px-4 py-3">{r.needs!.text} to unlock these. <button className="link font-semibold text-clay underline" onClick={() => go(r.needs!.route)}>Take me there</button></p>}<ol className="divide-y rounded-2xl border bg-card">{r.stops.map((x, i) => { const open = stopOpen(p, r, i), a = p.activities[x.id]; return <li key={x.id}><button disabled={!open} onClick={() => go(x.route)} className="flex w-full items-center gap-4 px-4 py-3.5 enabled:hover:bg-sunk disabled:text-soft"><span className="flex-1"><b className="block">{x.title}</b><span className="text-[15px] text-soft">{x.note}</span></span>{a ? <Stars n={a.stars} /> : <span className="text-sm font-semibold text-clay">{open ? 'Play' : <span className="text-soft">Locked</span>}</span>}</button></li> })}</ol></>
}
export function TerminalPage() {
  const tick = useTick(), box = useRef<Sandbox>(null as unknown as Sandbox)
  if (!box.current) { box.current = new Sandbox(); box.current.write('~/welcome.txt', 'This is your playground. Make a mess.\n'); box.current.write('~/projects/hello/index.html', '<h1>Hello</h1>\n') }
  return <div className="page"><Head title="Terminal simulator">A pretend computer for practising. It lives in this page, so nothing you type can harm your real one. <Sim>Simulation</Sim></Head><h2 className="mb-3">Free play</h2><TerminalView box={box.current} onChange={tick} height={300} label="Free play terminal" /><p className="mt-2 text-sm text-soft">Free play is always open and earns no XP. It resets when you leave the page.</p><h2 className="mt-10 mb-3">Missions</h2><Rows region="terminal" /></div>
}
export function GithubPage() {
  return <div className="page"><Head title="GitHub academy">Git saves versions on your computer. GitHub shares them online. Practise both here, with no account and no risk. <Sim>Simulation</Sim></Head>
    <ol className="mb-10 grid gap-3 sm:grid-cols-4">{[['Edit', 'Change files in your folder'], ['git add', 'Choose what to save'], ['git commit', 'Save it on your computer'], ['git push', 'Send it to GitHub']].map(([a, b], i) => <motion.li key={a} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .1 }} className="rounded-2xl bg-wash p-4"><b className="font-mono">{a}</b><p className="text-[15px]">{b}</p></motion.li>)}</ol><h2 className="mb-3">Quests</h2><Rows region="fortress" />
    <h2 className="mt-10 mb-3">Four words people mix up</h2><dl className="grid gap-3 sm:grid-cols-2">{[['Learning from a repository', 'Reading it to understand ideas. Always fine for public code.'], ['Cloning', 'Downloading a full copy, with history, to your computer.'], ['Forking', 'Making your own copy on GitHub, usually so you can propose changes back.'], ['Copying code', 'Pasting it into your own project. Only do this if the license allows it, and follow its terms.']].map(([a, b]) => <div key={a} className="card !p-4"><dt className="font-semibold">{a}</dt><dd className="text-soft">{b}</dd></div>)}</dl>
    <p className="mt-6 text-[15px] text-soft">Real GitHub works in two ways with Claude Code: ordinary Git commands in your terminal, or a connection such as the GitHub command-line tool, GitHub Actions or an MCP server. Those need setting up first. <Doc label="GitHub Actions with Claude Code" url="https://code.claude.com/docs/en/github-actions" /></p></div>
}
export function PromptsPage() {
  return <div className="page"><Head title="Prompt arena">Write a request for Claude Code and see how much it leaves to guesswork.</Head><div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]"><div><Rows region="arena" /></div><aside className="card h-fit"><h2 className="mb-3 !text-xl">What gets checked</h2><Checklist /><p className="mt-4 text-sm text-soft">Scoring uses fixed rules that look for these signals. No AI reads your prompt, so an unusual but good prompt can score low.</p></aside></div></div>
}

export const Foe = ({ hp, name }: { hp: number; name: string }) => <div className="text-center"><motion.svg key={hp} viewBox="0 0 160 130" className="mx-auto w-44" initial={{ x: 0 }} animate={hp < 100 ? { x: [0, -9, 8, -5, 0] } : {}} transition={{ duration: .4 }} aria-hidden><ellipse cx="80" cy="120" rx={46} ry="6" fill="#000" opacity=".12" /><path d="M28 78Q16 44 48 38 58 8 88 20 122 12 128 46q22 16 8 40-10 26-40 22-30 12-46-4-20-2-22-26Z" fill="#7d7394" opacity={.35 + hp / 160} /><path d="M100 22q26 0 28 24 22 16 8 40-10 26-40 22 26-20 22-44-2-24-18-42Z" fill="#4d4562" opacity={.2 + hp / 250} />{hp > 0 ? <><circle cx="64" cy="62" r="9" fill="#fff" /><circle cx="100" cy="62" r="9" fill="#fff" /><circle cx="66" cy="64" r="4" fill="#211e1a" /><circle cx="98" cy="64" r="4" fill="#211e1a" /><path d={hp > 40 ? 'M66 88q16-12 32 0' : 'M68 86h28'} stroke="#211e1a" strokeWidth="4" fill="none" strokeLinecap="round" /></> : <path d="M58 58l12 10m0-10-12 10M94 58l12 10m0-10-12 10M70 88q12 8 24 0" stroke="#211e1a" strokeWidth="4" fill="none" strokeLinecap="round" />}</motion.svg><p className="mb-1 font-semibold">{name}</p><Bar label={`${name} strength`} value={hp / 100} color="#7d7394" /></div>
export function PromptBattle({ id }: { id: string }) {
  const c = PROMPTS.find((x) => x.id === id)!, saved = useProgress().drafts[id] ?? ''
  const [text, setText] = useState(saved), [res, setRes] = useState<PromptResult | null>(null), [tries, setTries] = useState(0), [peek, setPeek] = useState(false), [first, setFirst] = useState(''), [won, setWon] = useState<{ stars: number; gain: number } | null>(null)
  const send = () => { const r = scorePrompt(text, c); setRes(r); setTries(tries + 1); if (!first) setFirst(text); sfx(r.total >= 70 && !r.copied ? 'hit' : 'bad'); change((p) => { p.drafts[id] = text.slice(0, 3000) }); if (!r.copied && r.total >= 70) { const stars = peek ? 1 : r.total >= 90 ? 3 : 2; setWon({ stars, gain: complete(id, stars, 40, 'prompts', r.total) }) } }
  const hp = res && !res.copied ? (res.total >= 70 ? 0 : 100 - res.total) : 100
  return <div className="page"><Head title={c.title} back={{ to: 'region-arena', label: 'Prompting Arena' }}>{c.brief}</Head><div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]"><div>
    {won && <div className="mb-6"><Win title={`${c.foe} defeated`} stars={won.stars} gain={won.gain} actions={<><After id={id} /><button className="btn" onClick={() => { setWon(null); setRes(null); setPeek(false); setFirst('') }}>Try for a better score</button></>}><p><b>{res!.total} out of 100.</b> {c.why}</p>{first !== text && <><p className="mt-4 text-sm font-semibold">Your first try</p><p className="rounded-xl bg-sunk p-3 text-[15px]">{first}</p></>}<p className="mt-4 text-sm font-semibold">One strong version, to compare with yours</p><p className="rounded-xl bg-goodwash p-3 text-[15px]">{c.sample}</p></Win></div>}
    <section className="mb-5 rounded-2xl bg-sunk p-4"><h2 className="mb-1 !text-xl">What you know</h2><ul className="list-disc space-y-0.5 pl-5">{c.facts.map((f) => <li key={f}>{f}</li>)}</ul></section>
    <label className="mb-2 block font-semibold" htmlFor="prompt-text">Your prompt to Claude Code</label><textarea id="prompt-text" className="field" rows={8} value={text} disabled={!!won} placeholder="Explain it as you would to a new colleague who cannot see your screen." onChange={(e) => setText(e.target.value)} />
    {!won && <div className="mt-3 flex flex-wrap gap-3"><button className="btn main" disabled={!text.trim()} onClick={send}>{tries ? 'Try again' : 'Send prompt'}</button>{tries >= 2 && !peek && <button className="btn" onClick={() => setPeek(true)}>Show a strong example (1 star maximum)</button>}</div>}
    {peek && !won && <div className="mt-4 rounded-xl bg-goodwash p-4"><b>A strong version</b><p>{c.sample}</p><p className="mt-2 text-sm">Close it in your mind, then write your own. An exact copy will not count.</p></div>}
    {res && <div className="mt-6" aria-live="polite">{res.copied ? <p className="rounded-xl bg-badwash px-4 py-3">That is almost word for word the example. Say it your way.</p> : !won && <p className="mb-3 text-lg"><b>{res.total} out of 100.</b> You need 70 to win. {res.total >= 50 ? 'Close! Fix one of the red ones.' : 'Pick one red card and add that.'}</p>}{!res.copied && <Marks result={res} />}</div>}</div>
    <aside className="space-y-5"><section className="card"><Foe hp={hp} name={c.foe} /></section><section className="card"><h2 className="mb-1 !text-xl">What loses</h2><p className="text-soft">"{c.weak}"</p></section></aside></div></div>
}

export const Judge = ({ card, said, onSay }: { card: Card; said: string | null; onSay: (a: Card['answer']) => void }) => <div><p className="text-soft">You asked: <b className="text-ink">{card.task}</b></p><div className="term mt-3 p-5"><p className="font-sans text-sm text-[#c9bfae]">Claude wants to {card.kind === 'edit' ? 'change files' : 'run a command'}</p><p className="mt-1 text-lg break-words">{card.wants}</p></div>
  <div className="mt-4 grid gap-2 sm:grid-cols-3">{([['allow', 'Allow', ShieldCheck], ['ask', 'Ask why first', ShieldQuestion], ['deny', 'Decline', ShieldX]] as const).map(([v, t, I]) => <button key={v} className="choice flex items-center justify-center gap-2 font-semibold" disabled={!!said} data-mark={said && (v === card.answer || v === card.also) ? 'good' : said === v ? 'bad' : undefined} onClick={() => onSay(v)}><I size={19} />{t}</button>)}</div></div>
export const judged = (c: Card, a: string) => a === c.answer || a === c.also
export function PatrolPage() {
  const [round, setRound] = useState(0), [at, setAt] = useState(0), [said, setSaid] = useState<string | null>(null), [score, setScore] = useState(0), [won, setWon] = useState<{ stars: number; gain: number } | null>(null)
  const cards = useMemo(() => shuffle(PATROL.length, 'patrol' + round + Date.now()).slice(0, 10).map((i) => PATROL[i]), [round]), c = cards[at], ok = said ? judged(c, said) : null
  const next = () => { setSaid(null); if (at + 1 < 10) return setAt(at + 1); if (score >= 7) { const stars = score === 10 ? 3 : score >= 8 ? 2 : 1; setWon({ stars, gain: complete('patrol', stars, 40, 'missions', score) }) } setAt(10) }
  const again = () => { setRound(round + 1); setAt(0); setScore(0); setWon(null) }
  return <div className="page !max-w-3xl"><Head title="Permission Patrol" back={{ to: 'region-village', label: 'Beginner Village' }}>Claude is asking. Does it match the task, can it be undone, and do you understand it? You need 7 out of 10.</Head>
    {won ? <Win title="The gate is safe" stars={won.stars} gain={won.gain} actions={<><After id="patrol" /><button className="btn" onClick={again}>Play again</button></>}><p>{score} out of 10. {score === 10 ? 'Flawless judgement.' : 'Play again for a new mix, and three stars at 10 out of 10.'}</p></Win>
      : at >= 10 ? <section className="card text-center"><h2>{score} out of 10</h2><p className="my-3">Not quite 7 this time. When unsure, "Ask why first" is rarely a bad move.</p><button className="btn main" onClick={again}>Try again</button></section>
        : <><div className="mb-5 flex items-center gap-4"><div className="flex-1"><Bar label="Patrol progress" value={at / 10} /></div><span className="text-sm">{score} right</span></div><Judge card={c} said={said} onSay={(a) => { setSaid(a); const g = judged(c, a); if (g) setScore(score + 1); sfx(g ? 'good' : 'bad') }} />{said && <div className={`mt-4 rounded-xl px-4 py-3 ${ok ? 'bg-goodwash' : 'bg-badwash'}`} role="status"><b>{ok ? 'Good call.' : 'Look again.'}</b> {c.why}</div>}{said && <button className="btn main mt-4" autoFocus onClick={next}>{at === 9 ? 'See result' : 'Next request'}</button>}</>}</div>
}

const GAMES = [['Permission Patrol', 'Decide what Claude may do.', 'patrol', ['patrol']], ['Repair the broken website', 'A story mission where your choices change the outcome.', 'mission-website', ['mission-website']], ['Terminal Master', 'Five missions in a pretend computer.', 'region-terminal', TERMINAL_MISSIONS.map((m) => m.id)], ['Prompt Battle', 'Beat vague monsters with clear requests.', 'region-arena', PROMPTS.map((c) => c.id)], ['GitHub Quest', 'Commit, push, branch, merge and undo.', 'region-fortress', GIT_QUESTS.map((m) => m.id)], ['Code Detective', 'Find the line that proves it, in code you have never seen.', 'region-builder', CASES.map((c) => c.id)], ['Bug Hunter', 'Real code, real errors, and tempting wrong fixes.', 'region-builder', BUGS.map((b) => b.id)], ['Feature Builder', 'Grow small apps, one request at a time.', 'lab', KITS.map((k) => k.id)], ['The Vague Golem', 'A four-part boss battle.', 'boss-golem', ['boss-golem']], ['The Tangle', 'Old code, knotted into a boss.', 'boss-tangle', ['boss-tangle']]] as const
export function GamesPage() {
  const p = useProgress()
  return <div className="page"><Head title="Game center">Replay anything for more stars. You only earn XP for doing better than before.</Head><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{GAMES.map(([name, about, route, ids]) => { const n = ids.filter((i) => p.activities[i]).length, stars = ids.reduce((a, i) => a + (p.activities[i]?.stars ?? 0), 0), where = placeOf(ids[0])!, Icon = KIND[where.stop.kind][1], open = ids.some((i) => { const w = placeOf(i)!; return stopOpen(p, w.region, w.i) }); return <section key={name} className="card flex flex-col"><span className="mb-3 grid size-11 place-items-center rounded-xl text-white" style={{ background: where.region.color }}><Icon size={22} /></span><h2 className="!text-xl">{name}</h2><p className="mt-1 flex-1 text-soft">{about}</p><p className="mt-3 text-sm">{ids.length > 1 ? `${n} of ${ids.length} won, ` : ''}{stars} of {ids.length * 3} stars</p><button className={`btn mt-3 ${open ? 'main' : ''}`} onClick={() => go(route)}>{open ? (n ? 'Play again' : 'Play') : 'See how to unlock'}</button></section> })}</div>{!nextStop(p) && REGIONS.length > 0 && <p className="mt-6 text-soft">You have cleared every game built so far.</p>}</div>
}
