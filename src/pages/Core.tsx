import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { BookOpen, Bug, Check, Crown, Flame, Gamepad2, GitBranch, Hammer, Lock, MessageSquareText, RotateCcw, Search, Swords, Target, Terminal } from 'lucide-react'
import type { Kind, Region } from '../content/world'
import { nextStop, regionById, REGIONS, regionState, SKILLS, stopOpen } from '../content/world'
import { LESSONS } from '../content/village'
import { BUILDER_LESSONS } from '../content/builder'
import { dueCards, levelOf, levelStart, streak, titleOf, today, weakConcepts } from '../engine/progress'
import { change, todaysQuests, useProgress } from '../store'
import { go } from '../router'
import { Avatar } from '../components/Avatar'
import { LandmarkIcon } from '../components/Landmarks'
import { STATE_LABEL, Vista, WorldMap } from '../components/WorldMap'
import { Bar, Head, Stars } from '../components/ui'

export const KIND: Record<Kind, [string, typeof BookOpen]> = { lesson: ['Lesson', BookOpen], mission: ['Mission', Terminal], quest: ['Quest', GitBranch], prompt: ['Prompt battle', MessageSquareText], game: ['Mini-game', Gamepad2], case: ['Investigation', Search], bug: ['Bug hunt', Bug], project: ['Project', Hammer], boss: ['Boss', Swords] }

export function Welcome() {
  const p = useProgress(), [name, setName] = useState('')
  return <div className="grid min-h-full lg:h-full lg:grid-cols-[1.25fr_1fr]"><div className="h-52 overflow-hidden sm:h-72 lg:h-full"><Vista /></div>
    <form className="flex flex-col justify-center gap-5 px-6 py-10 sm:px-12" onSubmit={(e) => { e.preventDefault(); change((x) => { x.name = name.trim().slice(0, 40); x.welcomed = true }); go('lesson-bv-1') }}>
      <Avatar {...p.avatar} size={84} /><h1>Learn Claude Code by playing</h1><p className="max-w-[46ch] text-lg text-soft">Start knowing nothing. Finish able to use a terminal, give an AI coding agent clear instructions, and keep your work safe with Git and GitHub.</p>
      <label className="font-semibold" htmlFor="player-name">What should Pip call you? <span className="font-normal text-soft">(optional)</span><input id="player-name" className="field mt-2 max-w-sm font-normal" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="given-name" /></label>
      <div className="flex flex-wrap gap-3"><button className="btn main">Start the first lesson</button><button type="button" className="btn" onClick={() => { change((x) => { x.name = name.trim().slice(0, 40); x.welcomed = true }); go('home') }}>Look around first</button></div>
      <p className="text-sm text-soft">No account needed. Your progress stays in this browser.</p></form></div>
}

export function Home() {
  const p = useProgress(), n = nextStop(p), lvl = levelOf(p.xp), s = streak(p), due = dueCards(p).length, weak = weakConcepts(p), quests = todaysQuests(p), claimed = p.quests[today()] ?? []
  const Icon = n ? KIND[n.stop.kind][1] : Crown
  useEffect(() => { if (!p.quests['plan:' + today()]) change(() => {}) }, [p]) // a new day gets its quests straight away
  return <div className="page"><h1 tabIndex={-1} data-page-title className="mb-5 outline-none">{p.xp ? 'Welcome back' : 'Welcome'}{p.name ? `, ${p.name}` : ''}</h1>
    <WorldMap here={n?.region.id ?? 'village'} />
    <div className="relative z-10 mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 sm:mx-8 sm:-mt-6 sm:p-5 sm:shadow-lg"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-wash text-clay"><Icon size={24} /></span><div className="min-w-0 flex-1 basis-52"><p className="text-sm text-soft">{n ? `Next: ${KIND[n.stop.kind][0].toLowerCase()} in ${n.region.name}` : 'Everything built so far is complete'}</p><p className="font-display text-xl leading-snug">{n?.stop.title ?? 'Go back for more stars, or keep your reviews fresh'}</p></div><button className="btn main" onClick={() => go(n?.stop.route ?? 'review')}>{n ? 'Continue learning' : 'Review'}</button></div>
    <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      <section className="card flex items-center gap-4"><Avatar {...p.avatar} size={78} /><div className="flex-1"><h2 className="!text-xl">Level {lvl}, {titleOf(lvl)}</h2><p className="mb-2 text-sm text-soft">{levelStart(lvl + 1) - p.xp} XP to level {lvl + 1}</p><Bar label="Progress to next level" value={(p.xp - levelStart(lvl)) / (levelStart(lvl + 1) - levelStart(lvl))} /><p className="mt-3 flex items-center gap-1.5 text-[15px]"><Flame size={18} className={s ? 'text-clay' : 'text-line'} />{s ? `${s}-day streak` : 'Learn something today to start a streak'}</p></div></section>
      <section className="card"><h2 className="mb-3 flex items-center gap-2 !text-xl"><Target size={20} className="text-clay" />Today's quests</h2><ul className="space-y-3">{quests.map((q) => { const got = Math.min(q.need, p.days[today()]?.[q.of] ?? 0), ok = claimed.includes(q.id); return <li key={q.id}><div className="mb-1 flex justify-between gap-2 text-[15px]"><span className={ok ? 'text-soft line-through' : ''}>{q.text}</span><span className="shrink-0 text-soft">{ok ? <Check size={18} className="text-good" aria-label="Done" /> : `${got}/${q.need}`}</span></div><Bar label={q.text} value={ok ? 1 : got / q.need} color="var(--good)" /></li> })}{!quests.length && <li className="text-soft">You have finished everything here. New quests appear when cards are due.</li>}</ul></section>
      <section className="card md:col-span-2 lg:col-span-1"><h2 className="mb-2 flex items-center gap-2 !text-xl"><RotateCcw size={19} className="text-clay" />Remember it</h2>{due ? <><p>{due} {due === 1 ? 'question is' : 'questions are'} due. Bringing things back just before you forget them is what makes them stick.</p><button className="btn small mt-3" onClick={() => go('review')}>Review now</button></> : <p className="text-soft">{Object.keys(p.exercises).length ? 'Nothing due today. Questions you answer come back after 1, 3, 7, 14 and 30 days.' : 'Questions from your lessons will come back here at the right moment.'}</p>}{weak[0] && <p className="mt-3 rounded-xl bg-wash px-3 py-2 text-[15px]">Worth another look: <b>{weak[0].concept}</b></p>}</section>
    </div></div>
}

export function World() {
  const p = useProgress()
  return <div className="page"><Head title="The learning world">Nine regions, from your first folder to professional work. Press one to visit. Grey regions are planned but not built yet.</Head><WorldMap here={nextStop(p)?.region.id ?? 'village'} />
    <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{REGIONS.map((r) => { const s = regionState(p, r), n = r.stops.filter((x) => p.activities[x.id]).length; return <li key={r.id}><button className="card flex h-full w-full items-center gap-3 !p-3 hover:border-clay" onClick={() => go('region-' + r.id)}><LandmarkIcon id={r.id} faded={s === 'locked' || s === 'planned'} /><span><b className="block">{r.name}</b><span className="flex items-center gap-1 text-sm text-soft">{s === 'locked' && <Lock size={13} />}{STATE_LABEL[s]}{r.stops.length > 0 && s !== 'locked' && `, ${n} of ${r.stops.length}`}</span></span></button></li> })}</ul></div>
}

function Trail({ r }: { r: Region }) {
  const p = useProgress(), GAP = 104, xs = [18, 34, 50, 34], x = (i: number) => xs[i % 4]
  const next = r.stops.findIndex((s) => !p.activities[s.id])
  const pt = (i: number) => [x(i), i * GAP + 44]
  const path = r.stops.map((_, i) => { const [a, b] = pt(i); if (!i) return `M${a} ${b}`; const [c, d] = pt(i - 1); return `C${c} ${d + 52} ${a} ${b - 52} ${a} ${b}` }).join('')
  return <div className="relative" style={{ height: r.stops.length * GAP }}><svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${r.stops.length * GAP}`} preserveAspectRatio="none" aria-hidden><path d={path} fill="none" stroke="var(--line)" strokeWidth="14" strokeLinecap="round" vectorEffect="non-scaling-stroke" /><path d={path} fill="none" stroke={r.color} strokeWidth="3" strokeDasharray="1 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
    <ol>{r.stops.map((s, i) => { const open = stopOpen(p, r, i), a = p.activities[s.id], [label, Icon] = KIND[s.kind], big = s.kind === 'boss', here = i === next && open
      return <li key={s.id} className="absolute right-0" style={{ left: `calc(${x(i)}% - 32px)`, top: i * GAP + 12 }}><button disabled={!open} onClick={() => go(s.route)} className="group flex items-center gap-3 disabled:opacity-65">
        <span className={`relative grid shrink-0 place-items-center rounded-full border-4 transition-transform group-enabled:group-hover:scale-105 ${big ? '-m-1.5 size-[76px]' : 'size-16'}`} style={{ background: a ? r.color : here ? 'var(--card)' : 'var(--sunk)', borderColor: a || here ? r.color : 'var(--line)', color: a ? '#fff' : here ? r.color : 'var(--soft)' }}>{open ? <Icon size={big ? 32 : 25} /> : <Lock size={21} />}{here && <span className="bob absolute -top-10 left-0"><Avatar {...p.avatar} size={36} /></span>}</span>
        <span className="rounded-xl bg-bg/85 px-2 py-0.5"><b className="block leading-snug">{s.title}</b><span className="block text-sm text-soft">{label === s.note ? label : `${label} · ${s.note}`}</span>{a && <Stars n={a.stars} size={15} />}{!open && <span className="sr-only">Locked. Finish the previous stop first.</span>}</span></button></li> })}</ol></div>
}
export function RegionPage({ id }: { id: string }) {
  const p = useProgress(), r = regionById(id)
  if (!r) return <NotFound />
  const s = regionState(p, r), n = r.stops.filter((x) => p.activities[x.id]).length
  return <div className="page"><Head title={r.name} back={{ to: 'world', label: 'World map' }}>{r.about}</Head><div className="grid gap-8 lg:grid-cols-[1fr_300px]"><div className="lg:order-1">{s === 'planned' ? <div className="card"><h2>Not built yet</h2><p className="mt-2">This region is on the roadmap. It will cover:</p><ul className="mt-2 list-disc pl-5">{r.planned?.map((x) => <li key={x}>{x}</li>)}</ul><button className="btn main mt-5" onClick={() => go(nextStop(p)?.stop.route ?? 'world')}>Go to your next activity</button></div>
    : s === 'locked' ? <div className="card"><h2 className="flex items-center gap-2"><Lock size={22} />Locked for now</h2><p className="mt-2">{r.needs!.text} to open the gates.</p><div className="mt-5 flex flex-wrap gap-3"><button className="btn main" onClick={() => go(r.needs!.route)}>Take me there</button><button className="btn" onClick={() => go('preferences')}>I already know the basics</button></div></div> : <Trail r={r} />}</div>
    <aside className="card h-fit lg:order-2"><div className="flex justify-center rounded-xl py-3" style={{ background: 'var(--land)' }}><LandmarkIcon id={r.id} size={170} /></div>{r.stops.length > 0 && <><p className="mt-4 mb-2 font-semibold">{n} of {r.stops.length} complete</p><Bar label="Region progress" value={n / r.stops.length} color={r.color} /></>}{s === 'complete' && id === 'village' && <button className="btn main mt-4 w-full" onClick={() => go('certificate')}><Crown size={18} />See your certificate</button>}{r.stops.length > 0 && r.planned && <p className="mt-4 text-sm text-soft">Still to come: {r.planned.join(', ').toLowerCase()}.</p>}</aside></div></div>
}

const LEVELS: [string, string, string][] = [['Level A: Absolute beginner', 'Ready', 'What Claude Code is, installing, the interface, sessions and permissions.'], ['Level B: Terminal and commands', 'Missions ready, lessons planned', 'Moving, creating, searching, and running projects.'], ['Level C: Mastering Claude Code', 'Prompt battles and Project Builder ready', 'Clear requests, reading code, debugging, tests, building features.'], ['Level D: Advanced features', 'Planned', 'CLAUDE.md, Skills, subagents, hooks, MCP, plugins, automation.'], ['Level E: Git and GitHub', 'Quests ready, lessons planned', 'Commits, branches, pull requests, conflicts, Actions.']]
export function Curriculum() {
  const p = useProgress()
  return <div className="page"><Head title="Curriculum">Every lesson has something to do and ends with a check. Each links to the official documentation it is based on.</Head>
    {([['Level A: Beginner Village', LESSONS, regionById('village')!], ['Level C: Project Builder', BUILDER_LESSONS, regionById('builder')!]] as const).map(([name, list, v]) => <section key={name} className="mb-10"><h2 className="mb-3">{name}</h2><ol className="divide-y rounded-2xl border bg-card">{list.map((l, k) => { const i = v.stops.findIndex((s) => s.id === l.id), open = stopOpen(p, v, i), a = p.activities[l.id]; return <li key={l.id}><button disabled={!open} onClick={() => go('lesson-' + l.id)} className="flex w-full items-center gap-4 px-4 py-3.5 enabled:hover:bg-sunk disabled:text-soft"><span className="flex-1"><b className="block">{k + 1}. {l.title}</b><span className="text-[15px] text-soft">{l.intro}</span></span>{a ? <Stars n={a.stars} /> : open ? <span className="text-sm font-semibold text-clay">Start</span> : <Lock size={17} aria-label="Locked" />}</button></li> })}</ol></section>)}
    <h2 className="mb-3">The full path</h2><div className="overflow-hidden rounded-2xl border bg-card"><dl className="divide-y">{LEVELS.map(([a, b, c]) => <div key={a} className="grid gap-x-4 px-4 py-3 sm:grid-cols-[1fr_1.4fr_auto]"><dt className="font-semibold">{a}</dt><dd className="text-soft">{c}</dd><dd className="text-sm">{b}</dd></div>)}</dl></div></div>
}

export function Skills() {
  const p = useProgress()
  return <><h2 className="mt-10 mb-1">Skill tree</h2><p className="mb-4 text-soft">Skills light up when you do the thing, not when you read about it. Three stars means mastered.</p><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{SKILLS.map((s) => <section key={s.id} className="card"><h3>{s.name}</h3><p className="mb-3 text-sm text-soft">{s.about}</p><ol className="space-y-0">{s.nodes.map((n, i) => { const a = p.activities[n.id]; return <li key={n.id} className="relative flex items-center gap-3 pb-3 last:pb-0">{i < s.nodes.length - 1 && <span className="absolute top-6 left-3 h-full w-0.5 -translate-x-1/2 bg-line" />}<motion.span initial={false} animate={{ scale: a ? 1 : .85 }} className={`relative z-10 grid size-6 place-items-center rounded-full border-2 ${a ? 'border-good bg-good text-card' : 'bg-card'}`}>{a && <Check size={14} strokeWidth={3} />}</motion.span><span className={a ? 'flex-1' : 'flex-1 text-soft'}>{n.name}</span>{a && <Stars n={a.stars} size={13} />}</li> })}</ol>{s.later && <p className="mt-3 text-sm text-soft">{s.later} (planned)</p>}</section>)}</div></>
}
export const NotFound = () => <div className="page"><Head title="This page does not exist">The link may be old. Your progress is safe.</Head><button className="btn main" onClick={() => go('home')}>Go home</button></div>
