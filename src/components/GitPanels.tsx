import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Cloud, File, FolderOpen, GitCommitHorizontal, GitPullRequest, Package } from 'lucide-react'
import type { Sandbox } from '../engine/sandbox'
import { ancestors, hasMarkers, hubCreateRepo, hubMergePr, hubOpenPr } from '../engine/git'
import type { Commit } from '../engine/git'

/** Four places your work can be. Chips slide from lane to lane as commands run. */
export function GitFlow({ box }: { box: Sandbox }) {
  const root = box.repoRoot() ?? Object.keys(box.repos)[0]
  const r = root ? box.repos[root] : undefined, st = root ? box.statusOf(root) : undefined
  const list = (map: Record<string, Commit>, id?: string | null) => [...ancestors(map, id)].map((i) => map[i]).sort((a, b) => b.seq - a.seq).slice(0, 4)
  const url = r?.remotes.origin
  const hub = Object.values(box.hub.repos).find((h) => url?.includes(`${h.owner}/${h.name}`)) ?? Object.values(box.hub.repos)[0]
  const loose = !r ? box.children(box.cwd).filter((n) => box.isFile(box.cwd + '/' + n)) : []
  const chip = (id: string, text: string, tone: string, mono = false) => <motion.li layout layoutId={id} key={id} initial={{ opacity: 0, scale: .8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .8 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }} className={`rounded-lg px-2 py-1 text-sm break-words ${mono ? 'font-mono' : ''}`} style={{ background: tone }}>{text}</motion.li>
  const lanes: [string, string, typeof File, React.ReactNode, string][] = [
    ['Working folder', 'files you are editing', FolderOpen, <>{loose.map((f) => chip('f-' + f, f, 'var(--sunk)'))}{st?.untracked.map((f) => chip('f-' + f, `${f} (new)`, 'var(--wash)'))}{st?.changed.map((f) => chip('w-' + f, `${f} (${f in st.work ? 'edited' : 'deleted'})`, 'var(--wash)'))}{st?.conflicts.map((f) => chip('f-' + f, `${f} (conflict)`, 'var(--badwash)'))}</>, r ? 'No unsaved changes' : 'No files here'],
    ['Staging', 'chosen for the next save', Package, st?.staged.map((f) => chip('f-' + f, f, 'var(--goodwash)')), r ? 'Empty: git add puts files here' : 'Needs git init first'],
    ['Your repository', r ? `on branch ${r.head}` : 'not created yet', GitCommitHorizontal, r && list(r.commits, r.branches[r.head]).map((c) => chip('c-' + c.id, c.msg, 'var(--sunk)')), r ? 'No commits yet' : 'Needs git init first'],
    ['GitHub', hub ? `${hub.owner}/${hub.name}` : 'no repository yet', Cloud, hub && list(hub.commits, hub.branches[r?.head ?? 'main'] ?? hub.branches.main).map((c) => chip('h-' + c.id, c.msg, 'var(--sunk)')), 'Nothing pushed yet'],
  ]
  return <section className="grid grid-cols-2 gap-2 lg:grid-cols-4" aria-label="Where your work is">{lanes.map(([name, note, Icon, kids, empty], i) => <div key={name} className="relative rounded-2xl border bg-card p-3"><h3 className="flex items-center gap-1.5 !font-sans !text-[15px] !font-semibold"><Icon size={16} className="shrink-0 text-clay" />{name}</h3><p className="text-[13px] break-words text-soft">{note}</p>
    <ul className="peer mt-2 space-y-1.5"><AnimatePresence mode="popLayout">{kids}</AnimatePresence></ul><p className="mt-2 text-[13px] text-soft peer-has-[li]:hidden">{empty}</p>{i < 3 && <ArrowRight size={16} className="absolute top-1/2 -right-3 z-10 hidden rounded-full bg-bg text-soft lg:block" aria-hidden />}</div>)}</section>
}

export function FilePanel({ box, onChange }: { box: Sandbox; onChange: () => void }) {
  const root = box.repoRoot() ?? box.cwd
  const files = Object.keys(box.workTree(root)).filter((f) => !f.includes('node_modules/')).sort()
  const [open, setOpen] = useState<string | null>(null), [text, setText] = useState('')
  const disk = open ? (box.fs[`${root}/${open}`] as string | undefined) : undefined
  const [seen, setSeen] = useState<string>()
  // If a command changed the open file, show the new contents rather than a stale copy.
  if (open && disk !== seen) { setSeen(disk); if (disk === undefined) setOpen(null); else setText(disk) }
  return <section className="card !p-4" aria-label="Files"><h3 className="mb-2">Files in {box.short(root)}</h3>
    <div className="flex flex-wrap gap-2">{files.length ? files.map((f) => <button key={f} className={`btn small ${open === f ? 'main' : ''}`} aria-pressed={open === f} onClick={() => { const t = box.fs[`${root}/${f}`] as string; setOpen(open === f ? null : f); setSeen(t); setText(t) }}><File size={15} />{f}</button>) : <p className="text-soft">No files here yet.</p>}</div>
    {open && <div className="mt-3"><textarea id="file-editor" aria-label={`Edit ${open}`} className="field font-mono !text-sm" rows={7} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} />
      <div className="mt-2 flex flex-wrap items-center gap-3"><button className="btn small main" disabled={text === disk} onClick={() => { const t = text.endsWith('\n') || !text ? text : text + '\n'; box.fs[`${root}/${open}`] = t; setSeen(t); setText(t); onChange() }}>Save file</button>{hasMarkers(text) && <span className="text-sm text-bad">Conflict markers are still in this file.</span>}</div></div>}</section>
}

export function HubPanel({ box, onChange }: { box: Sandbox; onChange: () => void }) {
  const [user, setUser] = useState(''), [name, setName] = useState('bakery'), [vis, setVis] = useState<'public' | 'private'>('public'), [readme, setReadme] = useState(false), [title, setTitle] = useState(''), [err, setErr] = useState<string | null>(null), [from, setFrom] = useState('')
  const act = (f: () => string | null | void) => { setErr(f() ?? null); onChange() }
  const repos = Object.values(box.hub.repos)
  return <section className="card !p-4" aria-label="Practice GitHub website"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2"><Cloud size={18} className="text-clay" />Practice GitHub</h3><span className="chip">Pretend website</span></div>
    {err && <p role="alert" className="mb-3 rounded-xl bg-badwash px-3 py-2 text-[15px]">{err}</p>}
    {!box.hub.user ? <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => { const u = user.trim(); if (!/^[a-zA-Z\d](?:[a-zA-Z\d]|-(?=[a-zA-Z\d])){0,38}$/.test(u)) return 'Usernames use letters, numbers and single dashes.'; box.hub.user = u }) }}><p className="text-[15px]">On the real github.com you would also give an email and password. Never type a real password here: this is only practice.</p><label className="block text-sm font-semibold" htmlFor="hub-user">Username</label><input id="hub-user" className="field" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" autoCapitalize="off" /><button className="btn main small">Create account</button></form>
      : <div className="space-y-4"><p className="text-sm text-soft">Signed in as <b className="text-ink">{box.hub.user}</b></p>
        {repos.map((r) => { const branches = Object.keys(r.branches), others = branches.filter((b) => b !== 'main'), url = `https://github.com/${r.owner}/${r.name}.git`, pick = from && r.branches[from] ? from : others[0]
          return <article key={r.owner + r.name} className="rounded-xl border p-3"><p className="font-semibold break-words">{r.owner}/{r.name} <span className="chip !text-[13px]">{r.visibility}</span></p><p className="mt-1 text-[13px] text-soft">Address</p><code className="block rounded-lg bg-sunk px-2 py-1.5 text-[13px] break-all select-all">{url}</code>
            {!branches.length ? <p className="mt-2 text-[15px] text-soft">Empty. Connect your project and push.</p> : <p className="mt-2 text-[15px]">{branches.map((b) => `${b} (${ancestors(r.commits, r.branches[b]).size} commit${ancestors(r.commits, r.branches[b]).size > 1 ? 's' : ''})`).join(', ')}</p>}
            {r.prs.map((pr) => <div key={pr.number} className="mt-3 rounded-lg bg-sunk p-3"><p className="flex items-start gap-1.5 font-semibold"><GitPullRequest size={17} className="mt-1 shrink-0" />{pr.title}</p><p className="text-sm text-soft">Pull request {pr.number}: {pr.from} into {pr.to}. {pr.state === 'merged' ? 'Merged.' : 'Open, waiting for a decision.'}</p>{pr.state === 'open' && <button className="btn small main mt-2" onClick={() => act(() => hubMergePr(r, pr.number))}>Merge pull request</button>}</div>)}
            {others.length > 0 && <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); act(() => hubOpenPr(r, pick, 'main', title)); setTitle('') }}><label className="block text-sm font-semibold" htmlFor="pr-title">New pull request into main</label>{others.length > 1 && <select id="pr-from" aria-label="Branch to merge" className="field" value={pick} onChange={(e) => setFrom(e.target.value)}>{others.map((b) => <option key={b}>{b}</option>)}</select>}<input id="pr-title" className="field" placeholder={`What does ${pick} change?`} value={title} onChange={(e) => setTitle(e.target.value)} /><button className="btn small">Open pull request</button></form>}</article> })}
        <details open={!repos.length}><summary className="cursor-pointer font-semibold">Create a new repository</summary><form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => hubCreateRepo(box.hub, name.trim(), vis, readme)) }}><label className="block text-sm font-semibold" htmlFor="hub-repo">Repository name</label><input id="hub-repo" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" autoCapitalize="off" /><fieldset className="space-y-1 text-[15px]"><legend className="sr-only">Who can see it</legend>{(['public', 'private'] as const).map((v) => <label key={v} className="flex items-center gap-2"><input type="radio" name="hub-vis" checked={vis === v} onChange={() => setVis(v)} />{v === 'public' ? 'Public: anyone can see it' : 'Private: only people you invite'}</label>)}</fieldset><label className="flex items-center gap-2 text-[15px]"><input id="hub-readme" type="checkbox" checked={readme} onChange={(e) => setReadme(e.target.checked)} />Add a README (leave off if your project already has files)</label><button className="btn small main">Create repository</button></form></details></div>}</section>
}
