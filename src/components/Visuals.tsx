import { useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, File, Folder, MessageSquare, Pencil, Search, ShieldCheck, Trash2 } from 'lucide-react'
import type { VisualId } from '../content/types'

const Tabs = ({ items, at, set, label }: { items: string[]; at: number; set: (i: number) => void; label: string }) => <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={label}>{items.map((t, i) => <button key={t} className={`btn small ${at === i ? 'main' : ''}`} aria-pressed={at === i} onClick={() => set(i)}>{t}</button>)}</div>
const Say = ({ k, children }: { k: string | number; children: ReactNode }) => <AnimatePresence mode="wait"><motion.div key={k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .16 }} aria-live="polite">{children}</motion.div></AnimatePresence>

function ChatVsCode() {
  const [at, set] = useState(0)
  const steps = [['You ask for a spelling fix', 'It replies with the corrected sentence', 'You open the file yourself', 'You paste it in and save'], ['You ask for a spelling fix', 'It finds and opens the page', 'It shows the edit and asks permission', 'It saves the file']]
  return <><Tabs label="Compare" items={['Claude chat', 'Claude Code']} at={at} set={set} /><Say k={at}><ol className="grid gap-2 sm:grid-cols-4">{steps[at].map((s, i) => { const you = s.startsWith('You'); return <motion.li key={s} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .12 }} className={`rounded-xl p-3 text-[15px] ${you ? 'bg-sunk' : 'bg-wash'}`}><b className="block text-sm">{you ? 'You' : at ? 'Claude Code' : 'Claude'}</b>{s.replace(/^(You|It) /, '')}</motion.li> })}</ol><p className="mt-3 text-soft">{at ? 'Your part shrinks to asking and approving.' : 'You do the carrying between the chat and the file.'}</p></Say></>
}
const LOOP = [['Gather', Search, 'Reads the error: "menu will not open". Opens index.html and menu.js.'], ['Act', Pencil, 'Changes one line in menu.js.'], ['Verify', ShieldCheck, 'Runs the test. It fails: the menu opens but will not close.'], ['Gather', Search, 'Reads the test output and looks at the close button.'], ['Act', Pencil, 'Corrects the close button.'], ['Verify', ShieldCheck, 'Runs the test again. Everything passes, so it stops.']] as const
function Loop() {
  const [at, set] = useState(0)
  const [name, Icon, text] = LOOP[at]
  return <div className="grid items-center gap-5 sm:grid-cols-[230px_1fr]"><svg viewBox="0 0 220 200" className="mx-auto w-full max-w-[230px]" aria-hidden><path d="M110 32 A72 72 0 1 1 109 32" fill="none" stroke="var(--line)" strokeWidth="10" /><motion.path d="M110 32 A72 72 0 1 1 109 32" fill="none" stroke="var(--clay)" strokeWidth="10" strokeLinecap="round" initial={false} animate={{ pathLength: ((at % 3) + .6) / 3 }} />{[['Gather', 172, 66], ['Act', 110, 176], ['Verify', 48, 66]].map(([t, x, y]) => <g key={t}><circle cx={x} cy={y} r="33" fill={t === name ? 'var(--clay)' : 'var(--card)'} stroke="var(--line)" /><text x={x} y={+y + 5} textAnchor="middle" fontSize="15" fontWeight="600" fill={t === name ? 'var(--clayink)' : 'var(--ink)'}>{t}</text></g>)}</svg>
    <div><Say k={at}><p className="flex items-center gap-2 font-semibold"><Icon size={18} className="text-clay" />{name}, round {at < 3 ? 1 : 2}</p><p className="mt-1 min-h-14">{text}</p></Say><div className="mt-3 flex gap-2"><button className="btn small" disabled={!at} onClick={() => set(at - 1)}>Back</button><button className="btn small main" onClick={() => set((at + 1) % 6)}>{at === 5 ? 'Start over' : 'Next step'}</button></div></div></div>
}
function Pick({ items, note }: { items: [string, string][]; note?: string }) {
  const [at, set] = useState(0)
  return <><Tabs label="Choose one" items={items.map((i) => i[0])} at={at} set={set} /><Say k={at}><p className="rounded-xl bg-sunk p-4">{items[at][1]}</p></Say>{note && <p className="mt-3 text-sm text-soft">{note}</p>}</>
}
const PATHS = [['learner', '/home/learner', 0, 1], ['notes.txt', '/home/learner/notes.txt', 1, 0], ['site', '/home/learner/site', 1, 1], ['index.html', '/home/learner/site/index.html', 2, 0], ['images', '/home/learner/site/images', 2, 1], ['logo.png', '/home/learner/site/images/logo.png', 3, 0]] as const
function Paths() {
  const [at, set] = useState(3)
  return <div className="grid gap-4 sm:grid-cols-2"><div role="group" aria-label="Folder tree">{PATHS.map(([n, , d, dir], i) => <button key={n} className={`flex min-h-10 w-full items-center gap-2 rounded-lg pr-2 ${i === at ? 'bg-wash font-semibold' : 'hover:bg-sunk'}`} style={{ paddingLeft: 10 + d * 24 }} aria-pressed={i === at} onClick={() => set(i)}>{dir ? <Folder size={18} className="text-gold" /> : <File size={18} className="text-soft" />}{n}</button>)}</div>
    <Say k={at}><p className="text-sm text-soft">Absolute path</p><p className="font-mono break-all">{PATHS[at][1]}</p><p className="mt-4 text-sm text-soft">Relative path, if you are in your home folder</p><p className="font-mono break-all">{PATHS[at][1].replace('/home/learner/', '').replace('/home/learner', '.')}</p></Say></div>
}
function Parts({ parts, dark }: { parts: [string, string][]; dark?: boolean }) {
  const [at, set] = useState(0)
  return <><div className={`flex flex-wrap items-center gap-x-1 gap-y-2 ${dark ? 'term px-4 py-4' : ''}`}>{parts.map(([t], i) => <button key={t} className={`min-h-9 rounded-lg px-2 ${i === at ? 'bg-[#f0a27e] text-[#24110a]' : 'underline decoration-dotted underline-offset-4'}`} aria-pressed={i === at} onClick={() => set(i)}>{t}</button>)}</div><Say k={at}><p className="mt-3 min-h-12">{parts[at][1]}</p></Say></>
}
const SETUP: [string, string[], string][] = [['Mac or Linux', ['curl -fsSL https://claude.ai/install.sh | bash'], 'Open the app called Terminal, paste the line, press Enter.'], ['Windows', ['irm https://claude.ai/install.ps1 | iex'], 'Open PowerShell from the Start menu, paste the line, press Enter. The docs also recommend installing Git for Windows.'], ['Desktop app', ['https://claude.com/download'], 'Download and open it like any other program. No terminal needed. It includes Claude Code.']]
function Install() {
  const [at, set] = useState(0), [copied, setCopied] = useState('')
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); setCopied('Copied') } catch { setCopied('Select the text to copy it') } setTimeout(() => setCopied(''), 1800) }
  return <><Tabs label="Your computer" items={SETUP.map((s) => s[0])} at={at} set={set} /><Say k={at}><div className="term flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span className="break-all">{SETUP[at][1][0]}</span><button className="rounded-lg bg-[#3a342b] px-3 py-1.5 font-sans text-sm" onClick={() => copy(SETUP[at][1][0])}>{copied || 'Copy'}</button></div><p className="mt-3">{SETUP[at][2]}</p>{at < 2 && <p className="mt-2 text-soft">Then check it worked: <code>claude --version</code></p>}</Say></>
}
const SCREEN = [['Conversation', 'Your messages and Claude\'s replies, newest at the bottom.'], ['Tool activity', 'Each file read, edit or command appears as its own line, so you can see what it is doing.'], ['Permission question', 'Claude pauses here and waits for your yes or no.'], ['Message box', 'Where you type. Requests, / commands, @ files and ! shell commands all go here.'], ['Status line', 'Shows the current permission mode. Glance at it before you start.']]
function Interface() {
  const [at, set] = useState(0)
  const row = (i: number, body: ReactNode) => <button className={`flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left ${at === i ? 'bg-[#3a2a21] ring-2 ring-[#f0a27e]' : 'hover:bg-[#24211c]'}`} aria-pressed={at === i} aria-label={SCREEN[i][0]} onClick={() => set(i)}><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#f0a27e] font-sans text-xs font-bold text-[#24110a]">{i + 1}</span><span>{body}</span></button>
  return <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]"><div className="term space-y-1 p-2">{row(0, <>&gt; The menu does not open. Please fix it.</>)}{row(1, <span className="text-[#a9c7d1]">● Read menu.js</span>)}{row(2, <>Make this edit to menu.js?<br />1. Yes &nbsp; 2. Yes, this session &nbsp; 3. No</>)}{row(3, <>&gt; <span className="opacity-60">type here</span></>)}{row(4, <span className="text-[#c9bfae]">manual mode on</span>)}</div><Say k={at}><h3>{SCREEN[at][0]}</h3><p className="mt-1">{SCREEN[at][1]}</p><p className="mt-4 text-sm text-soft">A simplified drawing. The real screen looks a little different and changes between versions.</p></Say></div>
}
const ADD: [string, number, string][] = [['A message', 4, 'var(--clay)'], ['A file', 14, '#3f6f86'], ['A long log', 30, '#8a5a78']]
function ContextDesk() {
  const [items, set] = useState<[string, number, string][]>([['CLAUDE.md and setup', 10, '#5b7f4a']])
  const total = items.reduce((a, i) => a + i[1], 0)
  const add = (x: [string, number, string]) => set(total + x[1] > 100 ? [items[0], ['Summary of earlier work', 14, '#a87112'], x] : [...items, x])
  return <><div className="flex h-16 overflow-hidden rounded-xl border bg-sunk" role="img" aria-label={`Context about ${total} percent full`}>{items.map((i, k) => <motion.div layout key={k} initial={{ width: 0 }} animate={{ width: `${i[1]}%` }} className="border-r border-card" style={{ background: i[2] }} title={i[0]} />)}</div><p className="mt-2" aria-live="polite"><b>{total}% full.</b> {items.some((i) => i[0].startsWith('Summary')) ? 'The desk filled up, so earlier work was squeezed into a short summary. Details can get lost here.' : 'Latest: ' + items[items.length - 1][0] + '.'}</p>
    <div className="mt-3 flex flex-wrap gap-2">{ADD.map((a) => <button key={a[0]} className="btn small" onClick={() => add(a)}>Add {a[0].toLowerCase()}</button>)}<button className="btn small" onClick={() => set(items.slice(0, 1))}>/clear</button></div><p className="mt-3 text-sm text-soft">Sizes are for illustration. Type /context in Claude Code to see your real ones.</p></>
}
const MODE_ROWS: [string, string, boolean[]][] = [['Plan', 'Explore first. Nothing changes until you approve the plan.', [true, false, false]], ['Manual', 'The careful choice, and the best teacher.', [true, false, false]], ['Accept edits', 'For when you review as you go. Simple file commands such as mkdir and mv also run without asking.', [true, true, false]], ['Auto', 'A separate safety check reviews actions in your place. Not available everywhere.', [true, true, true]]]
function Modes() {
  const [at, set] = useState(1), can: [string, typeof Eye][] = [['Read files', Eye], ['Edit files', Pencil], ['Run most commands', Trash2]]
  return <><Tabs label="Permission mode" items={MODE_ROWS.map((m) => m[0])} at={at} set={set} /><p className="mb-3">{MODE_ROWS[at][1]}</p><div className="grid gap-2 sm:grid-cols-3">{can.slice(0, 2).concat([['Run most commands', MessageSquare]]).map(([t, I], i) => { const free = MODE_ROWS[at][2][i]; return <motion.div key={t} animate={{ scale: [1, 1.03, 1] }} className={`rounded-xl p-3 ${free ? 'bg-goodwash' : 'bg-wash'}`}><I size={18} /><b className="block">{t}</b>{free ? (at === 3 && i ? 'Checked for you' : 'Goes ahead') : at === 0 ? (i === 1 ? 'Waits for your plan approval' : 'Limited to looking around') : 'Asks you first'}</motion.div> })}</div></>
}
const VISUALS: Record<VisualId, () => ReactNode> = {
  'chat-vs-code': () => <ChatVsCode />, loop: () => <Loop />, paths: () => <Paths />, install: () => <Install />, interface: () => <Interface />, context: () => <ContextDesk />, modes: () => <Modes />,
  reach: () => <Pick items={[['Your project files', 'Reads, searches, creates and edits files in the folder you started it in.'], ['Your commands', 'Runs tests, starts a site, uses Git: things you could type yourself. It usually asks first.'], ['The web', 'Can search and read public pages, for example to look up an error message.'], ['Extras you connect', 'Other services, if you or your team set them up. Nothing is connected by surprise.']]} />,
  terminal: () => <Parts dark parts={[['learner', 'Your username on this computer.'], ['~/garden', 'The folder you are in. ~ is short for your home folder.'], ['$', 'The computer is ready and waiting for you to type. On Windows PowerShell you will see > instead.'], ['cat', 'The command: what to do. This one prints a file.'], ['roses.txt', 'What to do it to. Extra words after a command are called arguments.']]} />,
  cycle: () => <Pick items={[['Start', 'You: describe the problem, the place and the finish line. Claude: looks through the project.'], ['Guide', 'You: read the plan, answer questions, press Esc if it drifts. Claude: proposes steps and asks permission.'], ['Review', 'You: read what changed and ask for a test. Claude: runs it and shows the result.'], ['Finish', 'You: try it yourself and save a version. Claude: can write the commit for you if you ask.']]} />,
}
export const Visual = ({ id }: { id: VisualId }) => <div className="my-6 rounded-2xl border bg-card p-4 sm:p-5">{VISUALS[id]()}</div>
