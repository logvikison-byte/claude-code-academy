import { Component, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Award, BarChart3, BookMarked, BookOpen, Flame, FolderTree, Gamepad2, GitBranch, GraduationCap, Hammer, Home as HomeIcon, Map, Menu, MessageCircleQuestion, MessageSquareText, Settings, Sparkles, Star, Target, Terminal, X } from 'lucide-react'
import { bumpDay, levelOf, streak } from './engine/progress'
import { change, dismiss, exportSave, getProgress, useProgress, useToasts } from './store'
import { go, useRoute } from './router'
import { Curriculum, Home, NotFound, RegionPage, Welcome, World } from './pages/Core'
import { LessonPage, ReviewPage } from './pages/Learn'
import { GamesPage, Gate, GithubPage, MissionPage, PatrolPage, PromptBattle, PromptsPage, TerminalPage } from './pages/Play'
import { BossPage, ProjectPage, WebsiteMission } from './pages/Village'
import { BugPage, DetectivePage, KitPage, LabPage, TanglePage } from './pages/Builder'
import { Explorer, Repos } from './pages/Library'
import { AchievementsPage, Certificate, Preferences, ProgressPage, TutorChat, TutorPage } from './pages/Me'

const NAV: [string, string, typeof HomeIcon][][] = [
  [['home', 'Home', HomeIcon], ['world', 'Learning world', Map], ['curriculum', 'Curriculum', BookOpen]],
  [['games', 'Game center', Gamepad2], ['terminal', 'Terminal', Terminal], ['prompts', 'Prompt arena', MessageSquareText], ['github', 'GitHub academy', GitBranch], ['lab', 'Project lab', Hammer]],
  [['explorer', 'Repository explorer', FolderTree], ['library', 'Repository library', BookMarked], ['tutor', 'Tutor', GraduationCap]],
  [['achievements', 'Achievements', Award], ['progress', 'My progress', BarChart3], ['preferences', 'Settings', Settings]],
]
const parentOf = (r: string) => (/^(region|lesson|certificate)/.test(r) ? 'world' : /^term-/.test(r) ? 'terminal' : /^git-/.test(r) ? 'github' : /^pb-/.test(r) ? 'prompts' : /^project-/.test(r) ? 'lab' : /^(patrol|mission|boss|detect|bug)/.test(r) ? 'games' : r)

function Page({ r }: { r: string }) {
  if (r.startsWith('region-')) return <RegionPage id={r.slice(7)} />
  if (r.startsWith('lesson-')) return <LessonPage id={r.slice(7)} />
  if (/^(term|git)-\d$/.test(r)) return <Gate id={r}><MissionPage id={r} /></Gate>
  if (/^pb-\d$/.test(r)) return <Gate id={r}><PromptBattle id={r} /></Gate>
  if (/^detect-[12]$/.test(r)) return <Gate id={r}><DetectivePage id={r} /></Gate>
  if (/^bug-[1-3]$/.test(r)) return <Gate id={r}><BugPage id={r} /></Gate>
  switch (r) {
    case 'lab': return <LabPage />
    case 'project-calc': case 'project-tasks': return <Gate id={r}><KitPage id={r} /></Gate>
    case 'boss-tangle': return <Gate id={r}><TanglePage /></Gate>
    case 'home': return <Home />
    case 'world': return <World />
    case 'curriculum': return <Curriculum />
    case 'games': return <GamesPage />
    case 'terminal': return <TerminalPage />
    case 'prompts': return <PromptsPage />
    case 'github': return <GithubPage />
    case 'patrol': return <Gate id={r}><PatrolPage /></Gate>
    case 'mission-website': return <Gate id={r}><WebsiteMission /></Gate>
    case 'project-page': return <Gate id={r}><ProjectPage /></Gate>
    case 'boss-golem': return <Gate id={r}><BossPage /></Gate>
    case 'explorer': return <Explorer />
    case 'library': return <Repos />
    case 'tutor': return <TutorPage />
    case 'review': return <ReviewPage />
    case 'achievements': return <AchievementsPage />
    case 'progress': return <ProgressPage />
    case 'preferences': return <Preferences />
    case 'certificate': return <Certificate />
  }
  return <NotFound />
}
class Catch extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() { return this.state.err ? <div className="page"><h1>Something broke on this page</h1><p className="my-4">Your progress is saved. Go back home and carry on. If it keeps happening, this backup code holds your progress:</p><textarea readOnly aria-label="Backup code" className="field font-mono" rows={3} value={exportSave()} /><button className="btn main mt-4" onClick={() => { go('home'); this.setState({ err: false }) }}>Go home</button></div> : this.props.children }
}
function Look() {
  const theme = useProgress().settings.theme, calm = useProgress().settings.calm
  useEffect(() => {
    const el = document.documentElement, mq = window.matchMedia('(prefers-color-scheme: dark)')
    const set = () => { const host = el.dataset.theme; const look = theme !== 'auto' ? theme : host === 'dark' || host === 'light' ? host : mq.matches ? 'dark' : 'light'; if (el.dataset.look !== look) el.dataset.look = look }
    set(); mq.addEventListener('change', set)
    const ob = new MutationObserver(set); ob.observe(el, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { mq.removeEventListener('change', set); ob.disconnect() }
  }, [theme])
  useEffect(() => { document.documentElement.toggleAttribute('data-calm', calm) }, [calm])
  return null
}
/** Counts learning time only while the page is visible and the learner did something in the last two minutes. */
function Timer() {
  useEffect(() => { let last = Date.now(); const seen = () => { last = Date.now() }; const ev = ['pointerdown', 'keydown', 'wheel'] as const; ev.forEach((e) => window.addEventListener(e, seen, { passive: true })); const t = setInterval(() => { if (getProgress().welcomed && document.visibilityState === 'visible' && Date.now() - last < 120000) change((p) => bumpDay(p, { seconds: 20 })) }, 20000); return () => { clearInterval(t); ev.forEach((e) => window.removeEventListener(e, seen)) } }, [])
  return null
}
const ICON = { xp: Sparkles, level: Star, badge: Award, quest: Target, info: Sparkles }
function Toasts() { const list = useToasts(); return <div className="pointer-events-none fixed inset-x-3 bottom-20 z-50 flex flex-col items-end gap-2 lg:right-6 lg:bottom-6" role="status" aria-live="polite"><AnimatePresence>{list.map((t) => { const I = ICON[t.kind]; return <motion.button layout key={t.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} onClick={() => dismiss(t.id)} className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-bg shadow-xl"><I size={22} className="shrink-0" /><span><b className="block">{t.title}</b>{t.text && <span className="text-[15px] opacity-80">{t.text}</span>}</span></motion.button> })}</AnimatePresence></div> }

const Links = ({ at, onGo }: { at: string; onGo?: () => void }) => <>{NAV.map((g, i) => <ul key={i} className="space-y-0.5 border-b py-2.5 last:border-0">{g.map(([r, t, I]) => <li key={r}><a href={'#' + r} onClick={onGo} aria-current={at === r ? 'page' : undefined} className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-[15px] ${at === r ? 'bg-wash font-semibold text-clay' : 'hover:bg-sunk'}`}><I size={18} />{t}</a></li>)}</ul>)}</>
const Logo = () => <a href="#home" className="flex items-center gap-2.5 font-display text-xl leading-none"><svg viewBox="0 0 32 32" width="32" aria-hidden><rect width="32" height="32" rx="9" fill="var(--clay)" /><path d="M9 10l6 6-6 6M17 22h7" stroke="var(--clayink)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>Claude Code Academy</a>

function Drawer({ title, side, onClose, children }: { title: string; side: 'left' | 'right'; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close() }, [])
  return <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }} aria-label={title} className={`m-0 h-full max-h-none w-[min(92vw,420px)] max-w-none bg-bg text-ink backdrop:bg-black/40 ${side === 'right' ? 'ml-auto' : ''}`}><div className="flex h-full flex-col p-4"><div className="mb-3 flex items-center justify-between"><h2>{title}</h2><button className="btn quiet small !px-2" aria-label="Close" onClick={onClose}><X size={20} /></button></div>{children}</div></dialog>
}
export function App() {
  const r = useRoute(), p = useProgress(), at = parentOf(r), main = useRef<HTMLElement>(null), [drawer, setDrawer] = useState<'nav' | 'tutor' | null>(null), first = useRef(true)
  useEffect(() => { main.current?.scrollTo(0, 0); setDrawer(null); const t = main.current?.querySelector<HTMLElement>('[data-page-title]'); if (!first.current) t?.focus({ preventScroll: true }); first.current = false }, [r])
  const title = NAV.flat().find((n) => n[0] === at)?.[1]
  if (!p.welcomed) return <MotionConfig reducedMotion={p.settings.calm ? 'always' : 'user'}><Look /><Welcome /></MotionConfig>
  return <MotionConfig reducedMotion={p.settings.calm ? 'always' : 'user'}><Look /><Timer />
    <a href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }} className="btn main fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
    <div className="flex h-full"><aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r bg-card px-3 py-5 lg:flex"><div className="mb-3 px-2"><Logo /></div><nav aria-label="Main">{<Links at={at} />}</nav></aside>
      <div className="flex min-w-0 flex-1 flex-col"><header className="flex items-center gap-2 border-b bg-card px-3 py-2 sm:px-6"><button className="btn quiet small !px-2 lg:hidden" aria-label="Open menu" onClick={() => setDrawer('nav')}><Menu size={22} /></button><span className="truncate font-semibold lg:hidden">{title ?? 'Academy'}</span><span className="flex-1" /><a href="#progress" className="chip" aria-label={`Level ${levelOf(p.xp)}, ${p.xp} XP`}><Star size={15} className="text-gold" fill="currentColor" /><span>Lv {levelOf(p.xp)}</span><span className="hidden sm:inline">· {p.xp} XP</span></a><a href="#progress" className="chip" aria-label={`${streak(p)} day streak`}><Flame size={15} className="text-clay" />{streak(p)}</a><button className="btn small !px-2.5 sm:!px-3" aria-label="Ask the tutor" onClick={() => setDrawer('tutor')}><MessageCircleQuestion size={18} /><span className="hidden sm:inline">Ask the tutor</span></button></header>
        <main id="main" ref={main} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none"><Catch key={r}><Page key={r} r={r} /></Catch></main>
        <nav aria-label="Quick links" className="grid grid-cols-5 border-t bg-card lg:hidden">{([['home', 'Home', HomeIcon], ['world', 'World', Map], ['games', 'Games', Gamepad2], ['terminal', 'Terminal', Terminal], ['progress', 'Progress', BarChart3]] as const).map(([x, t, I]) => <a key={x} href={'#' + x} aria-current={at === x ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center text-[13px] ${at === x ? 'font-semibold text-clay' : 'text-soft'}`}><I size={20} />{t}</a>)}</nav></div></div>
    {drawer === 'nav' && <Drawer title="Menu" side="left" onClose={() => setDrawer(null)}><nav aria-label="All pages" className="overflow-y-auto"><Links at={at} onGo={() => setDrawer(null)} /></nav></Drawer>}
    {drawer === 'tutor' && <Drawer title="Tutor" side="right" onClose={() => setDrawer(null)}><TutorChat route={r} /></Drawer>}<Toasts /></MotionConfig>
}
