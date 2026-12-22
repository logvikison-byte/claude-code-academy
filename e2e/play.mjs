// Plays the academy like a learner would, through the real interface.
// Needs Playwright and a running preview: npm run build && npm run preview -- --port 4173, then: node e2e/play.mjs (PHONE=1 for a phone-sized screen)
import { createRequire } from 'node:module'
import { LESSONS } from '../src/content/village.ts'
import { PROMPTS, WEBSITE_SPEC, BOSS_SPEC } from '../src/content/prompts.ts'
import { PATROL } from '../src/content/patrol.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const BASE = process.env.BASE ?? 'http://localhost:4173/'
const SCREEN = process.env.PHONE ? { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 900 } }
const b = await chromium.launch()
const fails = [], log = (...a) => console.log(...a)
const ok = (c, m) => { if (!c) { fails.push(m); log('FAIL', m) } }
// 'Blocked script execution' is the preview sandbox doing its job: the project test below injects a script on purpose
const watch = (p, tag) => { p.on('pageerror', (e) => ok(false, `${tag} page error: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Blocked script execution') && ok(false, `${tag} console: ${m.text()}`)); p.setDefaultTimeout(6000) }
const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('claude-code-academy')))
const btn = (p, name, exact = true) => p.getByRole('button', { name, exact }).first()
const term = async (p, ...cmds) => { for (const c of cmds) { await p.fill('#terminal-input', c); await p.press('#terminal-input', 'Enter') } }
const say = async (p, t) => { await p.fill('#session-input', t); await p.press('#session-input', 'Enter') }

const TERMS = { 'bv-5-a': ['pwd', 'ls', 'cd garden'], 'bv-5-c': ['tree cottage', 'cat cottage/attic/trunk/key.txt'], 'bv-6-b': ['claude --version', 'cd projects/my-site', 'claude'] }
const SESS = {
  'bv-7-a': async (p) => { await say(p, '/help'); await say(p, 'explain this project'); await say(p, 'what does @index.html do?') },
  'bv-8-a': async (p) => { await say(p, '/context'); await say(p, '/exit'); await say(p, 'claude --continue') },
  'bv-9-a': async (p) => { await p.focus('#session-input'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab'); await say(p, 'fix the menu button'); await btn(p, '1. Yes, start the work').click(); await btn(p, '1. Yes').click() },
  'bv-10-b': async (p) => { await say(p, 'the menu button does nothing, please fix it'); await btn(p, '1. Yes').click(); await say(p, 'run the test'); await btn(p, '1. Yes').click() },
}
async function solve(p, ex, wrongFirst) {
  await p.getByRole('heading', { name: ex.ask }).waitFor()
  if (ex.type === 'terminal') await term(p, ...TERMS[ex.id])
  else if (ex.type === 'session') await SESS[ex.id](p)
  else {
    if (ex.type === 'choice') { if (wrongFirst) { await btn(p, ex.options.find((o) => !o.right).text).click(); await btn(p, 'Check answer').click(); await p.getByText(ex.options.find((o) => !o.right).why).waitFor() } await btn(p, ex.options.find((o) => o.right).text).click() }
    if (ex.type === 'match') for (const [i, [l, r]] of ex.pairs.entries()) { await p.getByRole('group', { name: 'Items' }).getByRole('button').nth(i).click(); await p.getByRole('group', { name: 'Partners' }).getByRole('button', { name: r, exact: true }).click(); void l }
    if (ex.type === 'sort') for (const it of ex.items) { await btn(p, it.text).click(); await btn(p, `${ex.buckets[it.in]} · put it here`).click() }
    if (ex.type === 'fill') for (const [i, x] of ex.blanks.entries()) await p.fill(`#blank-${ex.id}-${i}`, x.accept[0])
    if (ex.type === 'order') for (let i = 0; i < ex.items.length; i++) for (let k = 0; k < ex.items.length; k++) { const up = btn(p, `Move "${ex.items[i]}" up`); const labels = await p.getByRole('button', { name: /^Move ".*" up$/ }).evaluateAll((e) => e.map((x) => x.getAttribute('aria-label'))); if (labels.indexOf(`Move "${ex.items[i]}" up`) <= i) break; await up.click() }
    await btn(p, 'Check answer').click()
  }
  await btn(p, 'Continue').click()
}
async function lesson(p, l, wrongFirst) {
  for (let i = 0; i < l.cards.length; i++) { await p.getByRole('heading', { name: l.cards[i].title }).waitFor(); await btn(p, i === l.cards.length - 1 ? 'Try it' : 'Next').click() }
  for (const [i, ex] of l.exercises.entries()) await solve(p, ex, wrongFirst && i === 0)
  if (wrongFirst) { await p.getByText('Second look').waitFor(); await solve(p, l.exercises[0]) }
  await p.getByText('Lesson complete').waitFor()
}

async function village() {
  const c = await b.newContext({ ...SCREEN }), p = await c.newPage(); watch(p, 'village')
  await p.goto(BASE); await p.fill('#player-name', 'Robin'); await btn(p, 'Start the first lesson').click()
  for (const [i, l] of LESSONS.slice(0, 9).entries()) { await lesson(p, l, i === 0); if (i < 8) await btn(p, `Next: ${LESSONS[i + 1].title}`).click(); log('lesson', l.id) }
  let s = await save(p)
  ok(s.activities['bv-1'].stars === 3, 'one slip still earns three stars'); ok(s.exercises['bv-1-a'].wrong === 1, 'mistake recorded'); ok(s.achievements.first && s.achievements.halfway, 'achievements'); ok(s.xp > 200, 'xp')
  await p.reload(); await p.waitForTimeout(300); ok((await save(p)).xp === s.xp, 'progress survives a refresh')
  // Permission Patrol
  await p.goto(BASE + '#patrol')
  for (let i = 0; i < 10; i++) { const want = await p.locator('.term p').nth(1).innerText(), card = PATROL.find((x) => x.wants === want); await btn(p, { allow: 'Allow', ask: 'Ask why first', deny: 'Decline' }[card.answer]).click(); await btn(p, i === 9 ? 'See result' : 'Next request').click() }
  await p.getByText('The gate is safe').waitFor(); log('patrol')
  await btn(p, `Next: ${LESSONS[9].title}`).click(); await lesson(p, LESSONS[9]); log('lesson bv-10')
  // Story mission: take the bad road first
  await btn(p, 'Next: Repair the broken website').click()
  await btn(p, 'index.html').click(); await btn(p, 'menu.js').click(); await btn(p, 'The button is hidden by styles.css').click(); await btn(p, /menu.js looks for/, false).click(); await btn(p, "That's it. Now ask Claude").click()
  await p.fill('#mission-prompt', 'fix the menu'); await btn(p, 'Send to Claude').click(); await btn(p, 'Approve this').click(); await p.getByText('neon purple').waitFor(); await btn(p, 'Rewind and ask again').click()
  await p.waitForTimeout(300); await p.fill('#mission-prompt', WEBSITE_SPEC.sample); await btn(p, 'Send to Claude').click(); await btn(p, 'Approve this').click()
  ok(await btn(p, "Call the owner: it's fixed").isDisabled(), 'must test before finishing')
  await p.frameLocator('iframe').getByRole('button', { name: 'Menu' }).click(); await btn(p, "Call the owner: it's fixed").click(); await p.getByText('The bakery is open again').waitFor(); log('mission')
  // Project
  await btn(p, /Next: Build your first/, false).click(); await p.locator('.cm-content').click(); await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText('<!DOCTYPE html><html><head><title>Robin</title><style>body{background:#fdf3e3}</style></head><body><h1>Robin\'s page</h1><p>Notes about growing beans on a balcony.</p><ul><li>Beans</li><li>Chard</li><li>Peas</li></ul><a href="https://example.com">Calendar</a><script>parent.document.title="hacked"</script></body></html>')
  await p.getByText('6 of 6 parts found').waitFor(); ok((await p.title()) === 'Claude Code Academy', 'preview cannot reach the app')
  ok(await btn(p, 'Finish project').isDisabled(), 'project needs the final check'); for (const x of await p.getByRole('checkbox').all()) await x.check(); await p.fill('#project-why', 'The a tag makes a link and href holds the web address.'); await btn(p, 'Finish project').click(); await p.getByText('You made a web page').waitFor(); log('project')
  // Boss: lose, then win
  await btn(p, 'Next: face the Vague Golem').click(); await btn(p, 'Begin').click()
  const guess = async (f, l) => { await p.fill('#boss-file', f); await p.fill('#boss-line', l); await btn(p, 'Strike').click() }
  await guess('booking.js', '8'); await p.getByText('No guessing').waitFor(); await term(p, 'cat inn/logs/today.log')
  for (let i = 0; i < 4; i++) await guess('rooms.js', '1')
  await p.getByText('Not this time').waitFor(); ok(!(await save(p)).activities['boss-golem'], 'losing gives nothing'); await btn(p, 'Try again').click()
  await term(p, 'cd inn/logs', 'grep ERROR today.log'); await guess('src/booking.js', 'line 8')
  for (const a of ['Decline', 'Allow', 'Ask why first', 'Decline']) { await btn(p, a).click(); await p.getByRole('button', { name: /^(Next|Strike)$/ }).click() }
  await p.fill('#boss-prompt', BOSS_SPEC.sample); await btn(p, 'Give the order').click()
  for (const [f, v] of [['booking.js', 'Keep'], ['booking.test.js', 'Keep'], ['prices.json', 'Reject'], ['cancel.test.js', 'Reject']]) await p.getByRole('group', { name: `Decision for ${f}`, exact: true }).getByRole('button', { name: v }).click()
  await btn(p, 'Final strike').click(); await p.getByText('The Vague Golem crumbles').waitFor(); await btn(p, 'See your certificate').click(); await p.getByText('Robin', { exact: true }).waitFor(); log('boss and certificate')
  s = await save(p); ok(s.activities['boss-golem'].stars === 3, 'clean win is three stars'); log('final xp', s.xp, 'badges', Object.keys(s.achievements).length)
  await c.close()
}
async function world() {
  const c = await b.newContext({ ...SCREEN }), p = await c.newPage(); watch(p, 'world')
  await p.goto(BASE); await btn(p, 'Look around first').click()
  await p.goto(BASE + '#git-4'); await p.getByText('and this opens').waitFor(); await p.goto(BASE + '#region-terminal'); await p.getByText('Locked for now').waitFor()
  await p.goto(BASE + '#preferences'); await p.getByRole('switch', { name: /Unlock everything/ }).click()
  // Lose, revise, win a prompt battle; copying is refused
  await p.goto(BASE + '#pb-1'); await p.fill('#prompt-text', PROMPTS[0].weak); await btn(p, 'Send prompt').click(); await p.getByText('You need 70 to win').waitFor()
  await p.fill('#prompt-text', PROMPTS[0].sample); await btn(p, 'Try again').click(); await p.getByText('almost word for word').waitFor()
  await p.fill('#prompt-text', 'On the contact page, when people click the send button nothing happens. Please work out why and fix it. They should see a thanks message afterwards. Leave the design alone, and try it yourself to make sure it works.'); await btn(p, 'Try again').click(); await p.getByText('Mumbler defeated').waitFor(); log('prompt battle')
  // Terminal mission with a hint
  await p.goto(BASE + '#term-1'); await btn(p, 'Give me a clue').click(); await term(p, 'cd harbour', 'cat note.txt', 'cd boathouse/shelf-two', 'cd ~'); await p.getByText('Mission complete').waitFor(); log('terminal mission')
  // GitHub: account, repository, push
  await p.goto(BASE + '#git-2'); await p.fill('#hub-user', 'robin'); await btn(p, 'Create account').click(); await btn(p, 'Create repository').click(); await term(p, 'git remote add origin https://github.com/robin/bakery.git', 'git push -u origin main'); await p.getByText('Mission complete').waitFor()
  // Branch and pull request
  await p.goto(BASE + '#git-4'); await term(p, 'git switch -c opening-hours'); await btn(p, 'index.html').click(); await p.fill('#file-editor', '<h1>Corner Bakery</h1>\n<p>Open 7 to 5.</p>\n'); await btn(p, 'Save file').click(); await term(p, 'git commit -am "Add hours"', 'git push -u origin opening-hours'); await p.fill('#pr-title', 'Add hours'); await btn(p, 'Open pull request').click(); await btn(p, 'Merge pull request').click(); await term(p, 'git switch main', 'git pull'); await p.getByText('Mission complete').waitFor()
  // Conflict
  await p.goto(BASE + '#git-5'); await term(p, 'git merge noor-hours'); await btn(p, 'index.html').click(); ok((await p.inputValue('#file-editor')).includes('<<<<<<<'), 'editor shows the conflict'); await p.fill('#file-editor', '<h1>Corner Bakery</h1>\n<p>Open from 7am, every day except Monday.</p>\n'); await btn(p, 'Save file').click(); await term(p, 'git add .', 'git commit -m "Merge"'); await p.getByText('Mission complete').waitFor(); log('git quests')
  // Tutor, review, backup
  await btn(p, 'Ask the tutor').click(); await p.fill('#tutor-q', 'what is a branch?'); await p.press('#tutor-q', 'Enter'); await p.getByText('separate line of work').waitFor(); await btn(p, 'Close').click()
  await p.goto(BASE + '#preferences'); await btn(p, 'Copy backup code').click(); const code = await p.inputValue('#backup'), xp = (await save(p)).xp
  await btn(p, 'Start over from zero').click(); await btn(p, 'Yes, erase it').click(); await btn(p, 'Look around first').click(); ok((await save(p)).xp === 0, 'reset works')
  await p.goto(BASE + '#preferences'); await p.fill('#backup', '{"nope":1}'); await btn(p, 'Restore from code').click(); await p.getByText('not a valid backup').waitFor(); await p.fill('#backup', code); await btn(p, 'Restore from code').click(); await p.getByText('Progress restored').waitFor(); ok((await save(p)).xp === xp, 'backup restores'); log('tutor, reset, backup')
  await c.close()
}
async function noStorage() {
  const c = await b.newContext(), p = await c.newPage(); watch(p, 'nostorage')
  await p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } }))
  await p.goto(BASE); await btn(p, 'Look around first').click(); await p.goto(BASE + '#preferences'); await p.getByText('blocking storage').waitFor(); await c.close()
  const d = await b.newContext(), q = await d.newPage(); await q.addInitScript(() => localStorage.setItem('claude-code-academy', '{broken')); await q.goto(BASE); await btn(q, 'Look around first').waitFor(); ok(await q.evaluate(() => localStorage.getItem('claude-code-academy-unreadable') === '{broken'), 'unreadable save is kept'); await d.close(); log('storage edge cases')
}
const res = await Promise.allSettled([village(), world(), noStorage()])
res.forEach((r) => r.status === 'rejected' && ok(false, String(r.reason.stack ?? r.reason).slice(0, 700)))
await b.close(); log(fails.length ? `${fails.length} FAILED` : 'ALL PASSED'); process.exit(fails.length ? 1 : 0)
