import { describe, expect, it } from 'vitest'
import { Sandbox, tokenize } from '../src/engine/sandbox'
import { hubCreateRepo, hubMergePr, hubOpenPr, ignored, hasMarkers } from '../src/engine/git'
import { scorePrompt } from '../src/engine/prompt'
import { BOSS_SPEC, PROMPTS, WEBSITE_SPEC } from '../src/content/prompts'
import { GIT_QUESTS, TERMINAL_MISSIONS } from '../src/content/missions'
import { check, shuffle } from '../src/engine/answers'
import { ClaudeSim } from '../src/engine/claudeSim'
import * as P from '../src/engine/progress'
import { nextStop, regionById, regionState, stopOpen } from '../src/content/world'
import { GLOSSARY } from '../src/content/glossary'

const sh = (...cmds: string[]) => { const s = new Sandbox(); cmds.forEach((c) => s.run(c)); return s }
const out = (s: Sandbox) => s.log.filter((l) => l.kind === 'out').map((l) => l.text).join('\n')
const err = (s: Sandbox) => s.log.filter((l) => l.kind === 'err').map((l) => l.text).join('\n')

describe('shell', () => {
  it('navigates and makes files', () => { const s = sh('mkdir -p a/b', 'cd a/b', 'touch x.txt', 'pwd'); expect(out(s)).toBe('/home/learner/a/b'); expect(s.read('x.txt')).toBe('') })
  it('handles quotes, redirects, pipes and chains', () => { const s = sh('echo "one two" > f', 'echo "three" >> f', 'cat f | grep thr', 'cat f | wc -l', 'cat nope && echo hidden', 'echo a ; echo b'); expect(out(s)).toBe('three\n2\na\nb'); expect(tokenize('echo "x')).toMatch(/quote/) })
  it('never deletes home or root', () => { for (const c of ['rm -rf /', 'rm -rf ~', 'rm -rf /home', 'rm -rf ..', 'rm -rf .']) { const s = sh('touch keep', c); expect(err(s)).toMatch(/refusing/); expect(s.isFile('/home/learner/keep')).toBe(true) } })
  it('does not evaluate input', () => { const s = sh('$(touch pwned)', '`touch pwned`', 'constructor', '__proto__', 'toString'); expect(s.exists('/home/learner/pwned')).toBe(false); expect(s.isDir(s.cwd)).toBe(true) })
  it('gives useful errors', () => { const s = sh('mkdir Photos', 'cd photos', 'sl', 'dir'); const tips = s.log.filter((l) => l.kind === 'tip').map((l) => l.text).join(); expect(tips).toMatch(/Photos/); expect(tips).toMatch(/Did you mean ls/) })
  it('leaves a deleted current folder safely', () => { const s = sh('mkdir a', 'cd a', 'mkdir b', 'cd b', 'rm -r ../../a'); expect(s.isDir(s.cwd)).toBe(true); s.run('ls'); s.run('pwd') })
  it('does not move a folder into itself', () => { const s = sh('mkdir a', 'mv a a/b', 'cp -r a a/b'); expect(s.isDir('/home/learner/a')).toBe(true); expect(s.exists('/home/learner/a/b')).toBe(false) })
  it('expands * and completes names', () => { const s = sh('touch a.txt b.txt c.md', 'ls *.txt'); expect(out(s)).toBe('a.txt   b.txt'); expect(s.complete('cat c')).toBe('cat c.md ') })
})

describe('git', () => {
  const base = () => sh('mkdir p', 'cd p', 'git init', 'echo hi > a.txt', 'git add .', 'git commit -m "one"')
  it('tracks staged, changed and untracked files', () => { const s = base(); s.run('echo more >> a.txt'); s.run('touch new.txt'); let st = s.statusOf(s.cwd); expect([st.changed, st.untracked, st.staged]).toEqual([['a.txt'], ['new.txt'], []]); s.run('git add a.txt'); st = s.statusOf(s.cwd); expect(st.staged).toEqual(['a.txt']); s.run('git restore --staged a.txt'); expect(s.statusOf(s.cwd).changed).toEqual(['a.txt']) })
  it('respects .gitignore', () => { expect(ignored('node_modules/x/y.js', 'node_modules/')).toBe(true); expect(ignored('a/.env', '.env')).toBe(true); expect(ignored('a.log', '*.log')).toBe(true); expect(ignored('log.txt', '*.log')).toBe(false) })
  it('protects work when switching', () => { const s = base(); s.run('git switch -c b'); s.run('echo b > a.txt'); s.run('git commit -am b'); s.run('git switch main'); expect(s.read('a.txt')).toBe('hi\n'); s.run('echo dirty > a.txt'); s.run('git switch b'); expect(err(s)).toMatch(/overwritten/); expect(s.read('a.txt')).toBe('dirty\n') })
  it('conflicts, then resolves', () => { const s = base(); s.run('git switch -c b'); s.run('echo B > a.txt'); s.run('git commit -am b'); s.run('git switch main'); s.run('echo M > a.txt'); s.run('git commit -am m'); s.run('git merge b'); expect(hasMarkers(s.read('a.txt')!)).toBe(true); s.run('git commit -m early'); expect(s.repos[s.cwd].merging).toBeTruthy(); s.run('git add a.txt'); s.run('git commit -m marked'); expect(s.repos[s.cwd].merging).toBeTruthy(); s.run('echo BM > a.txt'); s.run('git add a.txt'); s.run('git commit -m done'); const r = s.repos[s.cwd]; expect(r.merging).toBeNull(); expect(r.commits[r.branches.main!].parents).toHaveLength(2) })
  it('merge --abort restores the file', () => { const s = base(); s.run('git switch -c b'); s.run('echo B > a.txt'); s.run('git commit -am b'); s.run('git switch main'); s.run('echo M > a.txt'); s.run('git commit -am m'); s.run('git merge b'); s.run('git merge --abort'); expect(s.read('a.txt')).toBe('M\n') })
  it('pushes, rejects stale pushes, and pulls', () => {
    const s = base(); s.hub.user = 'me'; expect(hubCreateRepo(s.hub, 'p', 'public', false)).toBeNull(); s.run('git push'); expect(err(s)).toMatch(/origin/)
    s.run('git remote add origin https://github.com/me/p.git'); s.run('git push'); expect(err(s)).toMatch(/no upstream/); s.run('git push -u origin main')
    s.run('git switch -c f'); s.run('echo f > f.txt'); s.run('git add .'); s.run('git commit -m f'); s.run('git push -u origin f')
    const h = s.hub.repos['me/p']; expect(hubOpenPr(h, 'f', 'main', 'Add f')).toBeNull(); expect(hubMergePr(h, 1)).toBeNull()
    s.run('git switch main'); s.run('echo z > z.txt'); s.run('git add .'); s.run('git commit -m z'); s.run('git push'); expect(err(s)).toMatch(/rejected/)
    s.run('git pull'); s.run('git push'); expect(h.branches.main).toBe(s.repos[s.cwd].branches.main); expect(s.read('f.txt')).toBe('f\n'); expect(s.read('z.txt')).toBe('z\n')
  })
})

/** The third hint is the full solution, so every mission must be winnable by following it. */
describe('missions', () => {
  const scripts: Record<string, (string | ((s: Sandbox) => void))[]> = {
    'term-1': ['cd harbour', 'cat note.txt', 'cd boathouse/shelf-two', 'cd ~'], 'term-2': ['mkdir projects/bakery', 'mkdir ~/projects/bakery/images', 'touch ~/projects/bakery/index.html', 'echo "My bakery site" > ~/projects/bakery/README.md'],
    'term-3': ['cp ledger.txt ledger-backup.txt', 'mv IMG_0001.txt square.txt', 'ls tmp', 'rm -r tmp'], 'term-4': ['grep ERROR app.log', 'grep ERROR app.log | wc -l', 'grep ERROR app.log > errors.txt', 'cat oven.js'], 'term-5': ['cd bakery', 'cat README.md', 'npm install', 'npm run dev', 'npm test'],
    'git-1': ['git init', 'git status', 'git add .', 'git commit -m "Add home page"'],
    'git-2': [(s) => { s.hub.user = 'ada' }, (s) => { hubCreateRepo(s.hub, 'bakery', 'public', false) }, 'git remote add origin https://github.com/ada/bakery.git', 'git push -u origin main'],
    'git-3': ['git clone https://github.com/mira/lighthouse.git', 'cd lighthouse', 'cat README.md', 'git log --oneline'],
    'git-4': ['git switch -c opening-hours', 'echo "<p>7 to 5</p>" >> index.html', 'git add .', 'git commit -m "Add opening hours"', 'git push -u origin opening-hours', (s) => { hubOpenPr(s.hub.repos['learner/bakery'], 'opening-hours', 'main', 'Hours') }, (s) => { hubMergePr(s.hub.repos['learner/bakery'], 1) }, 'git switch main', 'git pull'],
    'git-5': ['git merge noor-hours', (s) => s.write('index.html', '<h1>Corner Bakery</h1>\n<p>Open from 7am, every day except Monday.</p>\n'), 'git add index.html', 'git commit -m "Merge opening hours"'],
    'git-6': ['git restore index.html', 'git log --oneline', (s) => { const r = Object.values(s.repos)[0]; s.run('git revert ' + Object.values(r.commits).find((c) => c.msg === 'Try new colours')!.id) }],
  }
  for (const m of [...TERMINAL_MISSIONS, ...GIT_QUESTS]) it(`${m.id} is winnable, and not already won`, () => {
    const s = new Sandbox(); m.setup(s); let at = 0
    const step = () => { while (at < m.goals.length && m.goals[at].check(s)) at++ }
    step(); expect(at).toBe(0)
    for (const c of scripts[m.id]) { typeof c === 'string' ? s.run(c) : c(s); step() }
    expect(at).toBe(m.goals.length)
  })
})

describe('prompt checker', () => {
  for (const c of PROMPTS) it(`${c.id}: sample wins, weak and stuffed prompts lose`, () => {
    expect(scorePrompt(c.sample, c).total).toBeGreaterThanOrEqual(90); expect(scorePrompt(c.sample, c).copied).toBe(true)
    expect(scorePrompt(c.weak, c).total).toBeLessThan(60)
    expect(scorePrompt('fix test should only change contact.html cart.js app.js styles.css button verify expected broken customers thanks', c).total).toBeLessThan(70)
  })
  it('accepts a natural prompt in different words', () => { const r = scorePrompt('Hi! On the contact page, when people click the send button nothing happens. Can you figure out why and fix it? They should see a thanks message afterwards. Please leave the design alone, and try it yourself to make sure it works.', PROMPTS[0]); expect(r.total).toBeGreaterThanOrEqual(90); expect(r.copied).toBe(false) })
  it('scores the mission and boss samples', () => { expect(scorePrompt(WEBSITE_SPEC.sample, WEBSITE_SPEC).total).toBeGreaterThanOrEqual(90); expect(scorePrompt(BOSS_SPEC.sample, BOSS_SPEC).total).toBeGreaterThanOrEqual(90); expect(scorePrompt('', BOSS_SPEC).total).toBe(0) })
})

describe('content', () => {
  const all = ALL_LESSONS.flatMap((l) => l.exercises)
  it('has unique ids and complete answers', () => {
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length)
    for (const e of all) {
      if (e.type === 'choice') expect(e.options.filter((o) => o.right)).toHaveLength(1)
      if (e.type === 'fill') expect(e.template.split('___').length - 1).toBe(e.blanks.length)
      if (e.type === 'sort') for (const b of e.buckets.keys()) expect(e.items.some((i) => i.in === b)).toBe(true)
      if (e.type === 'terminal') { const s = new Sandbox(); e.setup(s); expect(e.goals.some((g) => g.check(s))).toBe(false) }
      if (e.type === 'session') { const c = new ClaudeSim(); e.setup?.(c); expect(e.goals.some((g) => g.check(c))).toBe(false) }
    }
  })
  it('explains every term it uses', () => { const known = new Set(GLOSSARY.map((g) => g.term)); for (const t of ALL_LESSONS.flatMap((l) => l.cards.flatMap((c) => c.terms ?? []))) expect(known, t).toContain(t) })
  it('checks answers', () => { const o = all.find((e) => e.type === 'order')!; const n = o.type === 'order' ? o.items.length : 0; expect(check(o, [...Array(n).keys()]).right).toBe(true); expect(check(o, shuffle(n, o.id)).right).toBe(false); const f = all.find((e) => e.type === 'fill')!; expect(check(f, ['site', ' images ']).right).toBe(true); expect(check(f, ['site', 'image']).wrong).toEqual([1]); expect(check(f, null).right).toBe(false) })
  it('session exercises can be finished', () => {
    const c = new ClaudeSim(); c.cycle(); c.cycle(); expect(c.mode).toBe('plan'); c.send('fix the menu'); expect(c.edited).toBe(false); c.answer(0); expect(c.edited).toBe(false); c.answer(0); expect(c.edited).toBe(true); c.send('run the test'); c.answer(0); expect(c.tested).toBe(true)
    const e = new ClaudeSim(); e.send('explain this'); e.send('/exit'); e.send('claude --continue'); expect(e.did('continued')).toBe(true); expect(e.entries.length).toBeGreaterThan(2)
  })
})

describe('progress', () => {
  it('has sensible levels', () => { for (let n = 1; n < 30; n++) { expect(P.levelOf(P.levelStart(n))).toBe(n); if (n > 1) expect(P.levelOf(P.levelStart(n) - 1)).toBe(n - 1) } })
  it('pays only for improvement', () => { const p = P.fresh(); expect(P.finish(p, 'a', 1, 50, 'lessons')).toBe(30); expect(P.finish(p, 'a', 1, 50, 'lessons')).toBe(0); expect(P.finish(p, 'a', 3, 50, 'lessons')).toBe(20); expect(P.finish(p, 'a', 2, 50, 'lessons')).toBe(0); expect(p.xp).toBe(50); expect(p.activities.a.stars).toBe(3) })
  it('schedules reviews and cannot be crammed', () => { const p = P.fresh(); P.recordAnswer(p, 'e', 'c', true); expect(p.exercises.e.due).toBe(P.addDays(P.today(), 1)); P.recordAnswer(p, 'e', 'c', true); expect(p.exercises.e.box).toBe(1); P.recordAnswer(p, 'e', 'c', false); expect(P.dueCards(p)).toEqual(['e']); expect(P.weakConcepts(p)[0].concept).toBe('c') })
  it('counts streaks across days', () => { const p = P.fresh(); const d = { ...P.blankDay(), xp: 5 }; p.days[P.addDays(P.today(), -1)] = d; p.days[P.addDays(P.today(), -2)] = d; expect(P.streak(p)).toBe(2); p.days[P.today()] = d; expect(P.streak(p)).toBe(3); delete p.days[P.addDays(P.today(), -1)]; expect(P.streak(p)).toBe(1); expect(P.addDays('2026-12-31', 1)).toBe('2027-01-01') })
  it('survives bad saves', () => { expect(P.load(null)).toBeNull(); expect(P.load([])).toBeNull(); expect(P.load({ v: 2 })).toBeNull(); const p = P.load({ v: 1, xp: 'x', avatar: null, journal: 3, settings: { theme: 'dark' } })!; expect(p.xp).toBe(0); expect(p.settings.sound).toBe(true); expect(p.settings.theme).toBe('dark'); expect(P.load(JSON.parse(JSON.stringify(p)))).toEqual(p) })
  it('unlocks in order', () => { const p = P.fresh(); const v = regionById('village')!, t = regionById('terminal')!; expect(nextStop(p)!.stop.id).toBe('bv-1'); expect(stopOpen(p, v, 1)).toBe(false); expect(regionState(p, t)).toBe('locked'); P.finish(p, 'bv-1', 3, 30, 'lessons'); expect(stopOpen(p, v, 1)).toBe(true); P.finish(p, 'bv-5', 3, 30, 'lessons'); expect(regionState(p, t)).toBe('open'); expect(regionState(p, regionById('mcp')!)).toBe('planned') })
})

import { answer } from '../src/engine/tutor'
import { CHECKS, STARTER } from '../src/engine/project'
describe('tutor', () => {
  const ask = (q: string) => answer(q, P.fresh(), 'home').text.join(' ')
  it('finds the right explanation', () => { expect(ask('what is a branch?')).toMatch(/separate line of work/); expect(ask('What does commit mean')).toMatch(/saved version/); expect(ask('difference between git and github')).toMatch(/website/); expect(ask('how do I undo')).toMatch(/Rewind/); expect(ask('what is a pull request')).toMatch(/^Pull request/); expect(ask('what should I do next')).toMatch(/Claude and Claude Code/) })
  it('admits when it does not know', () => { expect(ask('who won the football')).toMatch(/could not find/); expect(ask('zzz')).toMatch(/could not find/) })
})
describe('project checks', () => {
  const run = (s: string) => { const d = new DOMParser().parseFromString(s, 'text/html'); return CHECKS.map((c) => c.test(d, s)) }
  it('starter passes nothing, a finished page passes all', () => { expect(run(STARTER)).toEqual(CHECKS.map(() => false)); expect(run(STARTER.replace('Your title here', 'Garden').replace('My page', 'Garden').replace('background: white', 'background: #fdf3e3').replace('</h1>', '</h1><p>Growing food in small spaces.</p><ul><li>a</li><li>b</li><li>c</li></ul><a href="https://example.com">Go</a>'))).toEqual(CHECKS.map(() => true)) })
})

describe('first branch name', () => {
  it('can be chosen at the start or renamed, as in real Git', () => {
    const s = new Sandbox()
    s.write(s.cwd + '/shop/a.txt', 'a\n')
    s.run('cd shop'); s.run('git init -b master')
    const r = Object.values(s.repos)[0]
    expect(r.head).toBe('master')
    s.run('git add .'); s.run('git commit -m "One"'); s.run('git branch -M main')
    expect(r.head).toBe('main')
    expect(r.branches.main).toBeTruthy()
    expect(r.branches.master).toBeUndefined()
  })
})

// @ts-expect-error jsdom ships without type information
import * as jsdom from 'jsdom'
import { ALL_LESSONS } from '../src/content/lessons'
import { CASES } from '../src/content/detective'
import { applyEdits, BUGS, TANGLE } from '../src/content/bugs'
import { KITS, OWN, testsUpTo, versionsUpTo } from '../src/content/features'
import { ACHIEVEMENTS, BUILDER } from '../src/content/world'
import { HATS } from '../src/components/Avatar'
import { pageFor } from '../src/engine/runner'
import type { AppTest, Program, Run } from '../src/engine/runner'

/** Runs the same page the app would put in its sandboxed frame. */
const runPage = (program: Program, tests: AppTest[] = []) => new Promise<Run>((done, no) => {
  const { JSDOM } = jsdom, dom = new JSDOM(pageFor(program, 'x', tests), { runScripts: 'dangerously', pretendToBeVisual: true })
  const t = setTimeout(() => no(new Error('no answer')), 3000)
  dom.window.addEventListener('message', (e: MessageEvent) => { if (e.data?.academy === 'x') { clearTimeout(t); done(e.data); dom.window.close() } })
})
const app = async (html: string, tests: AppTest[]) => (await Promise.all(tests.map((t) => runPage({ html }, [t])))).map((r) => ({ ...r.results[0], problem: r.problem }))
const lineCount = (files: Record<string, string>, e: { file: string; has: string }) => (files[e.file] ?? '').split('\n').filter((l) => l.includes(e.has)).length

describe('project builder: detective cases', () => {
  for (const c of CASES) it(`${c.id}: every clue points at exactly one line`, () => {
    expect(Object.keys(c.about).sort()).toEqual(Object.keys(c.files).sort())
    for (const q of c.clues) {
      if (q.type === 'path') { for (const f of q.answer) expect(c.files[f], f).toBeTruthy(); continue }
      expect(lineCount(c.files, q.answer), q.ask).toBe(1)
      const right = c.files[q.answer.file].split('\n').find((l) => l.includes(q.answer.has))!
      for (const n of q.near) { expect(lineCount(c.files, n), n.has).toBeGreaterThan(0); expect(n.file === q.answer.file && right.includes(n.has), n.has).toBe(false) }
    }
  })
})
describe('project builder: bugs really behave as described', () => {
  for (const b of BUGS) it(b.id, async () => {
    for (const s of b.spots) expect(lineCount(b.files, s.answer), s.ask).toBe(1)
    const start = await runPage({ scripts: b.files }); expect(start.problem).toBe(''); expect(start.results.some((r) => !r.ok)).toBe(true)
    for (const o of b.offers) {
      const f = applyEdits(b.files, o.edits), r = await runPage({ scripts: b.extra ? { ...f, 'extra.test.js': b.extra } : f }), green = r.results.every((x) => x.ok)
      if (o.good) expect(green, o.title).toBe(true)
      // A wrong fix must be caught by a red test, or by noticing that only the test changed.
      else expect(green && !o.edits.every(([file]) => file.includes('.test.')), o.title).toBe(false)
    }
    expect(b.offers.filter((o) => o.good)).toHaveLength(1)
    if (b.print) { const r = await runPage({ scripts: applyEdits(b.files, [[b.print.file, b.print.after, b.print.after + b.print.code]]) }); expect(r.logs[0]).toMatch(/^day 1/) }
  })
})
describe('project builder: features', () => {
  for (const k of KITS) it(`${k.id}: good versions pass, weak and slipped versions fail`, async () => {
    expect((await app(k.build({}), k.base)).every((r) => r.ok && !r.problem)).toBe(true)
    for (const [i, f] of k.features.entries()) {
      const before = versionsUpTo(k, i), tests = testsUpTo(k, i + 1)
      expect((await app(k.build(before), f.tests)).some((r) => !r.ok), `${f.id} is not already there`).toBe(true)
      const good = await app(k.build({ ...before, [f.id]: 'good' }), tests); expect(good.filter((r) => !r.ok || r.problem), f.id).toEqual([])
      expect((await app(k.build({ ...before, [f.id]: 'weak' }), tests)).some((r) => !r.ok), `${f.id} weak`).toBe(true)
      if (f.slip) { expect((await app(k.build({ ...before, [f.id]: 'slip' }), tests)).some((r) => !r.ok), `${f.id} slip`).toBe(true); expect(f.slip.tell.test('it does not work, please fix')).toBe(false) }
    }
  })
  it('spots a personal version', () => { const k = KITS.find((x) => x.own)!, html = k.build(versionsUpTo(k, 9)), look = (s: string) => { const d = new DOMParser().parseFromString(s, 'text/html'); return OWN.map((o) => o.test(d)) }; expect(look(html)).toEqual([false, false]); expect(look(html.replace('<h1>Task list', '<h1>Garden jobs').replace('#fdf3e3', '#e8f1e0'))).toEqual([true, true]) })
  it('survives broken learner code and keeps it out of the app', async () => { const r = await runPage({ html: '<h1>x</h1><script>let = oops(</script>' }, [{ name: 't', code: 'expect(text("h1")).toBe("x")' }]); expect(r.problem).toBeTruthy(); expect(r.results[0].ok).toBe(true); const page = pageFor({ html: 'x', scripts: { 'a.js': '</script><b>' } }); expect(page).not.toContain('</script><b>'); expect(page).toContain("default-src 'none'") })
})
describe('project builder: the Tangle', () => {
  const run = async (ids: string[]) => (await runPage({ scripts: applyEdits(applyEdits(TANGLE.files, [TANGLE.fix]), TANGLE.changes.filter((c) => ids.includes(c.id)).flatMap((c) => c.edits)) })).results.every((r) => r.ok)
  it('has one red test and one honest way through', async () => {
    for (const s of [...TANGLE.map, TANGLE.cause]) expect(lineCount(TANGLE.files, s.answer), s.ask).toBe(1)
    const r = await runPage({ scripts: TANGLE.files }); expect(r.problem).toBe(''); expect(r.results.filter((x) => !x.ok).map((x) => x.error)).toEqual(['expected "Group ticket: 81.00" but received "Group ticket: 90.00"'])
    expect(await run([])).toBe(true); expect(await run(['reduce', 'text'])).toBe(true); expect(await run(['boat'])).toBe(false); expect(await run(['boat', 'test'])).toBe(true) // green, and still wrong
  })
})
describe('project builder: prompts and wiring', () => {
  for (const [name, spec] of [...BUGS.map((b) => [b.id, b.spec] as const), ...KITS.flatMap((k) => k.features.map((f) => [f.id, f.spec] as const)), ['tangle', TANGLE.spec] as const]) it(`${name}: sample wins, vague loses`, () => { expect(scorePrompt(spec.sample, spec).total).toBeGreaterThanOrEqual(90); expect(scorePrompt('Please fix it and make it better for everyone.', spec).total).toBeLessThan(70); expect(scorePrompt('It is broken, can you make this work again?', spec).total).toBeLessThan(70) })
  it('opens in order and has real hats and lessons', () => { const p = P.fresh(), r = regionById('builder')!; expect(regionState(p, r)).toBe('locked'); P.finish(p, 'pb-1', 3, 40, 'prompts'); P.finish(p, 'pb-2', 3, 40, 'prompts'); expect(regionState(p, r)).toBe('open'); expect(new Set(BUILDER.map((s) => s.id)).size).toBe(11); for (const a of ACHIEVEMENTS) if (a.hat) expect(HATS[a.hat], a.hat).toBeTruthy(); const ex = ALL_LESSONS.flatMap((l) => l.exercises); expect(new Set(ex.map((e) => e.id)).size).toBe(ex.length) })
})
