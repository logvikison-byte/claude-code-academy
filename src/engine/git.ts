/** A small, isolated model of Git and GitHub. Nothing here touches the network or a real repository. */

export type Tree = Record<string, string>
export interface Commit { id: string; msg: string; parents: string[]; tree: Tree; seq: number; author: string }
export interface Repo {
  commits: Record<string, Commit>
  branches: Record<string, string | null>
  head: string
  index: Tree
  remotes: Record<string, string>
  remoteBranches: Record<string, string>
  upstream: Record<string, boolean>
  merging: { from: string; id: string; conflicts: string[] } | null
}
export interface PullRequest { number: number; title: string; from: string; to: string; state: 'open' | 'merged' }
export interface HubRepo {
  owner: string; name: string; visibility: 'public' | 'private'
  commits: Record<string, Commit>; branches: Record<string, string>; prs: PullRequest[]
}
export interface Hub { user: string | null; repos: Record<string, HubRepo> }

let seq = 0
export function makeCommit(msg: string, parents: string[], tree: Tree, author = 'you'): Commit {
  seq += 1
  const src = msg + parents.join() + JSON.stringify(tree) + seq
  let h = 0x811c9dc5
  for (let i = 0; i < src.length; i++) h = Math.imul(h ^ src.charCodeAt(i), 0x01000193)
  return { id: (h >>> 0).toString(16).padStart(8, '0').slice(0, 7), msg, parents, tree: { ...tree }, seq, author }
}

export const newRepo = (): Repo => ({
  commits: {}, branches: { main: null }, head: 'main', index: {}, remotes: {}, remoteBranches: {}, upstream: {}, merging: null,
})

export function ancestors(commits: Record<string, Commit>, id: string | null | undefined): Set<string> {
  const seen = new Set<string>()
  const todo = id ? [id] : []
  while (todo.length) {
    const c = todo.pop()!
    if (seen.has(c) || !commits[c]) continue
    seen.add(c)
    todo.push(...commits[c].parents)
  }
  return seen
}

export function mergeBase(commits: Record<string, Commit>, a: string, b: string): string | null {
  const A = ancestors(commits, a)
  const shared = [...ancestors(commits, b)].filter((c) => A.has(c))
  shared.sort((x, y) => commits[y].seq - commits[x].seq)
  return shared[0] ?? null
}

/** Three-way merge, one file at a time. Overlapping edits get real conflict markers. */
export function mergeTrees(base: Tree, ours: Tree, theirs: Tree, theirName: string) {
  const tree: Tree = {}
  const conflicts: string[] = []
  for (const f of new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])) {
    const b = base[f], o = ours[f], t = theirs[f]
    if (o === t || t === b) { if (o !== undefined) tree[f] = o }
    else if (o === b) { if (t !== undefined) tree[f] = t }
    else { conflicts.push(f); tree[f] = conflictText(o ?? '', t ?? '', theirName) }
  }
  return { tree, conflicts }
}

function conflictText(o: string, t: string, name: string) {
  const a = o.replace(/\n$/, '').split('\n'), b = t.replace(/\n$/, '').split('\n')
  let s = 0
  while (s < a.length && s < b.length && a[s] === b[s]) s++
  let e = 0
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++
  return [
    ...a.slice(0, s), '<<<<<<< HEAD', ...a.slice(s, a.length - e), '=======',
    ...b.slice(s, b.length - e), `>>>>>>> ${name}`, ...a.slice(a.length - e),
  ].join('\n') + '\n'
}

export const hasMarkers = (s: string) => /^(<{7}|={7}|>{7})/m.test(s)

export function ignored(path: string, gitignore = ''): boolean {
  return gitignore.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).some((raw) => {
    const p = raw.replace(/^\//, '').replace(/\/$/, '')
    const re = new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$')
    const parts = path.split('/')
    return parts.some((_, i) => re.test(parts[i]) || re.test(parts.slice(0, i + 1).join('/')))
  })
}

export const parseHubUrl = (url: string) => {
  const m = url.match(/^(?:https:\/\/github\.com\/|git@github\.com:)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/)
  return m ? `${m[1]}/${m[2]}` : null
}

/* ---------- the pretend GitHub website ---------- */

export function hubCreateRepo(hub: Hub, name: string, visibility: 'public' | 'private', readme: boolean): string | null {
  if (!hub.user) return 'Create your practice account first.'
  if (!/^[\w.-]+$/.test(name)) return 'Repository names can use letters, numbers, dashes, dots and underscores. No spaces.'
  const key = `${hub.user}/${name}`
  if (hub.repos[key]) return `The repository ${name} already exists on this account.`
  const r: HubRepo = { owner: hub.user, name, visibility, commits: {}, branches: {}, prs: [] }
  if (readme) {
    const c = makeCommit('Initial commit', [], { 'README.md': `# ${name}\n` })
    r.commits[c.id] = c
    r.branches.main = c.id
  }
  hub.repos[key] = r
  return null
}

export function hubOpenPr(r: HubRepo, from: string, to: string, title: string): string | null {
  if (!r.branches[from] || !r.branches[to]) return 'Both branches must exist on GitHub. Have you pushed yours?'
  if (from === to) return 'A pull request needs two different branches.'
  if (ancestors(r.commits, r.branches[to]).has(r.branches[from])) return `There is nothing to compare: ${to} already has everything in ${from}.`
  if (r.prs.some((p) => p.state === 'open' && p.from === from && p.to === to)) return 'There is already an open pull request for this branch.'
  if (!title.trim()) return 'Give the pull request a title so reviewers know what it does.'
  r.prs.push({ number: r.prs.length + 1, title: title.trim(), from, to, state: 'open' })
  return null
}

export function hubMergePr(r: HubRepo, n: number): string | null {
  const pr = r.prs.find((p) => p.number === n)
  if (!pr || pr.state !== 'open') return 'That pull request is not open.'
  const ours = r.branches[pr.to], theirs = r.branches[pr.from]
  const base = mergeBase(r.commits, ours, theirs)
  const m = mergeTrees(base ? r.commits[base].tree : {}, r.commits[ours].tree, r.commits[theirs].tree, pr.from)
  if (m.conflicts.length) return `This branch has conflicts that must be resolved first: ${m.conflicts.join(', ')}`
  const c = makeCommit(`Merge pull request #${n} from ${r.owner}/${pr.from}`, [ours, theirs], m.tree)
  r.commits[c.id] = c
  r.branches[pr.to] = c.id
  pr.state = 'merged'
  return null
}
