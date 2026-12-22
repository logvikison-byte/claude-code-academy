/**
 * The practice computer: an in-memory file system, a small shell and a Git model.
 * Learner input is parsed and matched against a fixed list of commands. It is never
 * evaluated as code and never reaches a real shell.
 */
import { ancestors, hasMarkers, ignored, makeCommit, mergeBase, mergeTrees, newRepo, parseHubUrl } from './git'
import type { Commit, Hub, Repo, Tree } from './git'

export interface Line { kind: 'cmd' | 'out' | 'err' | 'tip'; text: string }
export interface Ran { cmd: string; code: number; cwd: string }
interface Res { out: string[]; err: string[]; code: number; tip?: string }
interface Tok { t: string; q: boolean; op?: boolean }

export const HOME = '/home/learner'
const ok = (out: string[] = [], tip?: string): Res => ({ out, err: [], code: 0, tip })
const bad = (err: string | string[], tip?: string, code = 1): Res => ({ out: [], err: [err].flat(), code, tip })

const HELP: [string, string][] = [
  ['pwd', 'show which folder you are in'], ['ls', 'list what is here (ls -a shows hidden files)'],
  ['cd <folder>', 'move into a folder (cd .. goes up, cd goes home)'], ['tree', 'draw the folders below here'],
  ['mkdir <name>', 'make a folder'], ['touch <name>', 'make an empty file'], ['cat <file>', 'print a file'],
  ['echo "text" > file', 'write text into a file (>> adds to the end)'], ['cp / mv <from> <to>', 'copy / move or rename'],
  ['rm <file>', 'delete a file (rm -r for a folder). No recycle bin!'], ['grep <text> <file>', 'find lines containing text'],
  ['head / tail / wc -l', 'first lines / last lines / count lines'], ['npm install / test / run', 'project commands (simulated)'],
  ['git <command>', 'save and share versions'], ['history, clear', 'past commands, tidy the screen'],
]
const NAMES = ['pwd', 'ls', 'cd', 'tree', 'mkdir', 'touch', 'cat', 'echo', 'cp', 'mv', 'rm', 'rmdir', 'grep', 'head', 'tail', 'wc', 'npm', 'git', 'history', 'clear', 'help', 'whoami', 'claude', 'date', 'node']
const WINDOWS: Record<string, string> = { dir: 'ls', cls: 'clear', copy: 'cp', move: 'mv', del: 'rm', type: 'cat', md: 'mkdir' }

export class Sandbox {
  fs: Record<string, string | null> = { '/': null, '/home': null, [HOME]: null }
  cwd = HOME
  repos: Record<string, Repo> = {}
  hub: Hub = { user: null, repos: {} }
  log: Line[] = []
  ran: Ran[] = []

  /* ---------- files ---------- */
  abs(p: string) {
    let s = p === '~' || p.startsWith('~/') ? HOME + p.slice(1) : p.startsWith('/') ? p : `${this.cwd}/${p}`
    const out: string[] = []
    for (const part of s.split('/')) {
      if (!part || part === '.') continue
      if (part === '..') out.pop()
      else out.push(part)
    }
    return '/' + out.join('/')
  }
  isDir(p: string) { return this.fs[p] === null }
  isFile(p: string) { return typeof this.fs[p] === 'string' }
  exists(p: string) { return p in this.fs }
  read(p: string) { const v = this.fs[this.abs(p)]; return typeof v === 'string' ? v : undefined }
  children(dir: string) {
    const pre = dir === '/' ? '/' : dir + '/'
    return Object.keys(this.fs).filter((k) => k !== '/' && k.startsWith(pre) && !k.slice(pre.length).includes('/')).map((k) => k.slice(pre.length)).sort((a, b) => a.localeCompare(b))
  }
  under(dir: string) { return Object.keys(this.fs).filter((k) => k.startsWith(dir + '/')) }
  mkdirs(p: string) {
    let cur = ''
    for (const part of p.split('/').filter(Boolean)) { cur += '/' + part; if (!(cur in this.fs)) this.fs[cur] = null }
  }
  write(p: string, text: string) { const a = this.abs(p); this.mkdirs(a.slice(0, a.lastIndexOf('/'))); this.fs[a] = text }
  remove(p: string) { for (const k of this.under(p)) delete this.fs[k]; delete this.fs[p]; for (const r of Object.keys(this.repos)) if (r === p || r.startsWith(p + '/')) delete this.repos[r] }
  short(p = this.cwd) { return p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p }
  prompt() { return `learner@academy:${this.short()}$` }

  /* ---------- running a line ---------- */
  run(line: string): void {
    const text = line.trim()
    this.log.push({ kind: 'cmd', text: `${this.prompt()} ${text}` })
    if (!text) return
    const cwd = this.cwd
    const toks = tokenize(text)
    if (typeof toks === 'string') { this.log.push({ kind: 'err', text: toks }); this.ran.push({ cmd: text, code: 2, cwd }); return }
    let code = 0
    let part: Tok[] = []
    const flush = () => {
      if (!part.length) return
      const cmd = part.map((t) => t.t).join(' ')
      const at = this.cwd
      const r = this.pipeline(part)
      part = []
      code = r.code
      r.out.forEach((t) => this.log.push({ kind: 'out', text: t }))
      r.err.forEach((t) => this.log.push({ kind: 'err', text: t }))
      if (r.tip) this.log.push({ kind: 'tip', text: r.tip })
      this.ran.push({ cmd, code, cwd: at })
    }
    for (const t of toks) {
      if (t.op && (t.t === '&&' || t.t === ';')) { flush(); if (t.t === '&&' && code !== 0) { part = []; return } }
      else part.push(t)
    }
    flush()
  }

  private pipeline(toks: Tok[]): Res {
    const cmds: Tok[][] = [[]]
    for (const t of toks) t.op && t.t === '|' ? cmds.push([]) : cmds[cmds.length - 1].push(t)
    let stdin: string | undefined
    let res = ok()
    for (const c of cmds) {
      const i = c.findIndex((t) => t.op && (t.t === '>' || t.t === '>>'))
      const redir = i >= 0 ? { op: c[i].t, to: c[i + 1]?.t } : null
      const words = i >= 0 ? [...c.slice(0, i), ...c.slice(i + 2)] : c
      if (!words.length || (redir && !redir.to)) return bad('bash: syntax error near unexpected token `newline\'', 'Something is missing after that symbol.', 2)
      res = this.exec(words[0].t, words.slice(1).flatMap((w) => this.glob(w)), stdin)
      if (redir && res.code === 0) {
        const p = this.abs(redir.to!)
        if (this.isDir(p)) return bad(`bash: ${redir.to}: Is a directory`)
        if (!this.isDir(parent(p))) return bad(`bash: ${redir.to}: No such file or directory`, 'The folder you are writing into does not exist yet.')
        const body = res.out.length ? res.out.join('\n') + '\n' : ''
        this.fs[p] = redir.op === '>>' ? (this.fs[p] ?? '') + body : body
        res = { ...res, out: [] }
      }
      if (res.code !== 0) return res
      stdin = res.out.join('\n')
    }
    return res
  }

  private glob(w: Tok): string[] {
    if (w.q || !w.t.includes('*')) return [w.t]
    const cut = w.t.lastIndexOf('/')
    const dir = cut >= 0 ? w.t.slice(0, cut + 1) : ''
    const re = new RegExp('^' + w.t.slice(cut + 1).replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*/g, '.*') + '$')
    const hits = this.children(this.abs(dir || '.')).filter((n) => re.test(n) && !n.startsWith('.'))
    return hits.length ? hits.map((h) => dir + h) : [w.t]
  }

  private exec(cmd: string, args: string[], stdin?: string): Res {
    const flags = args.filter((a) => /^-[a-zA-Z]+$/.test(a)).join('').replace(/-/g, '')
    const rest = args.filter((a) => !/^--?[a-zA-Z]/.test(a))
    const has = (f: string) => flags.includes(f)
    const input = (name: string, f?: string): string | Res => {
      if (f === undefined) return stdin ?? bad(`${name}: tell me which file to read`, `Try: ${name} notes.txt`)
      const p = this.abs(f)
      if (this.isDir(p)) return bad(`${name}: ${f}: Is a directory`, `${f} is a folder. Use ls ${f} to look inside it.`)
      return this.isFile(p) ? (this.fs[p] as string) : bad(`${name}: ${f}: No such file or directory`, this.near(f))
    }
    const lines = (s: string) => (s === '' ? [] : s.replace(/\n$/, '').split('\n'))

    switch (cmd) {
      case 'help': return ok(HELP.map(([a, b]) => a.padEnd(28) + b))
      case 'pwd': return ok([this.cwd])
      case 'whoami': return ok(['learner'])
      case 'date': return ok([new Date().toString()])
      case 'clear': this.log = []; return ok()
      case 'history': return ok(this.ran.map((r, i) => String(i + 1).padStart(4) + '  ' + r.cmd))
      case 'echo': return ok([args.filter((a, i) => !(i === 0 && a === '-n')).join(' ').replace(/\$HOME/g, HOME)])
      case 'cd': {
        if (rest.length > 1) return bad('bash: cd: too many arguments', 'If a folder name has a space in it, put the name in quotes.')
        const p = this.abs(rest[0] ?? '~')
        if (this.isFile(p)) return bad(`bash: cd: ${rest[0]}: Not a directory`, `${rest[0]} is a file. Use cat ${rest[0]} to read it.`)
        if (!this.isDir(p)) return bad(`bash: cd: ${rest[0]}: No such file or directory`, this.near(rest[0]))
        this.cwd = p
        return ok()
      }
      case 'ls': {
        const out: string[] = []
        let targets = rest.length ? rest : ['.']
        const files = targets.filter((t) => this.isFile(this.abs(t)))
        if (files.length > 1 && !has('l')) { out.push(files.join('   ')); targets = targets.filter((t) => !files.includes(t)) }
        for (const t of targets) {
          const p = this.abs(t)
          if (!this.exists(p)) return bad(`ls: cannot access '${t}': No such file or directory`, this.near(t), 2)
          const names = this.isFile(p) ? [t] : this.children(p).filter((n) => has('a') || !n.startsWith('.'))
          if (targets.length > 1 && this.isDir(p)) out.push(`${t}:`)
          if (has('l')) names.forEach((n) => { const q = this.isFile(p) ? p : p + '/' + n; const d = this.isDir(q); out.push(`${d ? 'drwxr-xr-x' : '-rw-r--r--'}  learner  ${String(d ? 4096 : (this.fs[q] as string).length).padStart(5)}  ${n}${d ? '/' : ''}`) })
          else if (names.length) out.push(names.map((n) => (this.isDir(p === '/' ? '/' + n : p + '/' + n) ? n + '/' : n)).join('   '))
        }
        return ok(out, out.length ? undefined : 'Nothing printed means this folder is empty (or only has hidden files).')
      }
      case 'tree': {
        const out = [rest[0] ?? '.']
        const root = this.abs(rest[0] ?? '.')
        if (!this.isDir(root)) return bad(`tree: ${rest[0]}: not a folder`)
        const walk = (d: string, pre: string) => {
          const kids = this.children(d).filter((n) => n !== '.git')
          kids.forEach((n, i) => { const last = i === kids.length - 1; const p = `${d}/${n}`; out.push(pre + (last ? '└── ' : '├── ') + n + (this.isDir(p) ? '/' : '')); if (this.isDir(p)) walk(p, pre + (last ? '    ' : '│   ')) })
        }
        walk(root, '')
        return ok(out)
      }
      case 'mkdir':
        if (!rest.length) return bad('mkdir: missing operand', 'Give the new folder a name, like: mkdir notes')
        for (const r of rest) {
          const p = this.abs(r)
          if (this.exists(p)) { if (has('p') && this.isDir(p)) continue; return bad(`mkdir: cannot create directory '${r}': File exists`, 'Something with that name is already here. ls will show it.') }
          if (!this.isDir(parent(p)) && !has('p')) return bad(`mkdir: cannot create directory '${r}': No such file or directory`, 'The folder above it does not exist yet. mkdir -p creates the whole chain.')
          this.mkdirs(p)
        }
        return ok()
      case 'touch':
        if (!rest.length) return bad('touch: missing file operand', 'Give the new file a name, like: touch notes.txt')
        for (const r of rest) { const p = this.abs(r); if (!this.isDir(parent(p))) return bad(`touch: cannot touch '${r}': No such file or directory`, 'That folder does not exist yet.'); if (!this.exists(p)) this.fs[p] = '' }
        return ok()
      case 'cat': {
        if (!rest.length && stdin === undefined) return bad('cat: tell me which file to read', 'Try: cat README.md')
        const out: string[] = []
        for (const f of rest.length ? rest : [undefined]) { const t = input('cat', f); if (typeof t !== 'string') return t; out.push(...lines(t)) }
        return ok(out, out.length ? undefined : 'That file is empty.')
      }
      case 'head': case 'tail': {
        const nAt = args.findIndex((a) => a === '-n')
        const n = nAt >= 0 ? Number(args[nAt + 1]) || 10 : 10
        const t = input(cmd, rest.filter((r) => nAt < 0 || r !== args[nAt + 1])[0])
        return typeof t !== 'string' ? t : ok(cmd === 'head' ? lines(t).slice(0, n) : lines(t).slice(-n))
      }
      case 'wc': { const t = input('wc', rest[0]); if (typeof t !== 'string') return t; const l = lines(t).length; return ok([has('l') || !flags ? `${l}${flags ? '' : ` ${t.split(/\s+/).filter(Boolean).length} ${t.length}`} ${rest[0] ?? ''}`.trim() : String(l)]) }
      case 'grep': {
        const pat = rest[0]
        if (!pat) return bad('Usage: grep <text> <file>', 'Try: grep error app.log', 2)
        const match = (s: string) => (has('i') ? s.toLowerCase().includes(pat.toLowerCase()) : s.includes(pat))
        let files = rest.slice(1)
        if (has('r') || has('R')) { const root = this.abs(files[0] ?? '.'); files = this.under(root).filter((p) => this.isFile(p) && !p.includes('/.git/')).map((p) => (files[0] && files[0] !== '.' ? files[0].replace(/\/$/, '') + '/' : '') + p.slice(root.length + 1)) }
        const out: string[] = []
        for (const f of files.length ? files : [undefined]) { const t = input('grep', f); if (typeof t !== 'string') return t; lines(t).forEach((l, i) => match(l) && out.push((files.length > 1 ? f + ':' : '') + (has('n') ? i + 1 + ':' : '') + l)) }
        return out.length ? ok(out) : { ...ok([], 'No lines matched. grep is case-sensitive unless you add -i.'), code: 1 }
      }
      case 'cp': case 'mv': {
        if (rest.length < 2) return bad(`${cmd}: missing destination file operand`, `${cmd} needs two names: where from, then where to.`)
        const to = this.abs(rest[rest.length - 1])
        for (const r of rest.slice(0, -1)) {
          const from = this.abs(r)
          if (!this.exists(from)) return bad(`${cmd}: cannot stat '${r}': No such file or directory`, this.near(r))
          if (cmd === 'cp' && this.isDir(from) && !has('r') && !has('R')) return bad(`cp: -r not specified; omitting directory '${r}'`, 'To copy a folder and everything in it, use cp -r.')
          if (rest.length > 2 && !this.isDir(to)) return bad(`${cmd}: target '${rest[rest.length - 1]}' is not a directory`)
          const dest = this.isDir(to) ? `${to}/${from.split('/').pop()}` : to
          if (!this.isDir(parent(dest))) return bad(`${cmd}: cannot create '${rest[rest.length - 1]}': No such file or directory`)
          if (dest === from) return bad(`${cmd}: '${r}' and '${rest[rest.length - 1]}' are the same file`)
          if (dest.startsWith(from + '/')) return bad(`${cmd}: cannot put '${r}' inside itself`)
          for (const k of [from, ...this.under(from)]) this.fs[dest + k.slice(from.length)] = this.fs[k]
          if (cmd === 'mv') { for (const root of Object.keys(this.repos)) if (root === from || root.startsWith(from + '/')) this.repos[dest + root.slice(from.length)] = this.repos[root]; this.remove(from) }
        }
        return ok()
      }
      case 'rmdir': { const p = this.abs(rest[0] ?? ''); if (!rest[0] || !this.isDir(p)) return bad(`rmdir: failed to remove '${rest[0] ?? ''}': No such directory`); if (this.children(p).length) return bad(`rmdir: failed to remove '${rest[0]}': Directory not empty`, 'rmdir only deletes empty folders. That is a safety feature.'); this.remove(p); return ok() }
      case 'rm':
        if (!rest.length) return bad('rm: missing operand', 'Say which file to delete, like: rm old.txt')
        for (const r of rest) {
          const p = this.abs(r)
          if (p === '/' || HOME === p || HOME.startsWith(p + '/')) return bad(`rm: refusing to remove '${r}'`, 'On a real computer this could wipe your files for good. If anyone, or any AI, suggests this command, stop and ask why.')
          if (!this.exists(p)) { if (has('f')) continue; return bad(`rm: cannot remove '${r}': No such file or directory`, this.near(r)) }
          if (this.isDir(p) && !has('r') && !has('R')) return bad(`rm: cannot remove '${r}': Is a directory`, 'Folders need rm -r. Look inside with ls first: there is no recycle bin.')
          this.remove(p)
          if (!this.isDir(this.cwd)) this.cwd = parent(p)
        }
        return ok()
      case 'node': return args[0] === '-v' || args[0] === '--version' ? ok(['v22.0.0']) : bad('node: this sandbox does not run programs', 'Only commands from help work here.')
      case 'npm': return this.npm(args)
      case 'claude':
        if (args[0] === '--version') return ok(['(simulated) Claude Code'], 'On your computer this prints the installed version number.')
        return ok([], `On your computer, "claude" typed here would start Claude Code inside ${this.short()}. This practice terminal cannot run it. Try the practice session in the lesson "Meet the interface".`)
      case 'git': return this.git(args)
      case 'sudo': return bad('sudo: not available in the sandbox', 'sudo runs a command with full control of the computer. Treat any command that starts with it with care.')
    }
    const fix = (Object.hasOwn(WINDOWS, cmd) ? WINDOWS[cmd] : undefined) ?? NAMES.find((n) => distance(n, cmd.toLowerCase()) <= (n.length > 3 ? 2 : 1))
    return bad(`bash: ${cmd}: command not found`, fix ? `Did you mean ${fix}?` : 'Type help to see every command this sandbox knows.', 127)
  }

  private near(name = ''): string {
    const base = name.split('/').filter(Boolean).pop() ?? ''
    const here = this.children(this.cwd)
    const hit = here.find((n) => n.toLowerCase() === base.toLowerCase()) ?? here.find((n) => distance(n.toLowerCase(), base.toLowerCase()) <= 2)
    return hit && hit !== base ? `There is something called ${hit} here. Capital letters and spelling must match exactly.` : `Check where you are with pwd and what is here with ls. You are in ${this.short()}.`
  }

  private npm(args: string[]): Res {
    let d = this.cwd
    while (d !== '/' && !this.isFile(d + '/package.json')) d = parent(d)
    const pkg = this.fs[d + '/package.json']
    if (args[0] === '-v' || args[0] === '--version') return ok(['10.0.0'])
    if (typeof pkg !== 'string') return bad(['npm error code ENOENT', `npm error enoent Could not read package.json`], 'npm looks for package.json in the project folder. You are probably in the wrong folder.', 254)
    let scripts: Record<string, string> = {}
    try { scripts = JSON.parse(pkg).scripts ?? {} } catch { return bad('npm error code EJSONPARSE', 'package.json has a typing mistake in it.') }
    if (args[0] === 'install' || args[0] === 'i') { this.mkdirs(d + '/node_modules/.bin'); return ok(['added 42 packages in 2s', '', 'found 0 vulnerabilities'], 'Simulated. The downloaded code goes in node_modules, a folder you never commit to Git.') }
    const name = args[0] === 'run' ? args[1] : args[0]
    if (!name || !['run', 'test', 'start'].includes(args[0])) return bad(`Unknown command: "${args[0] ?? ''}"`, 'Try npm install, npm test or npm run dev.')
    if (!scripts[name]) return bad(`npm error Missing script: "${name}"`, `Scripts in this project: ${Object.keys(scripts).join(', ') || 'none'}`)
    if (!this.isDir(d + '/node_modules')) return bad([`> ${scripts[name]}`, `sh: ${scripts[name].split(' ')[0]}: command not found`], 'The tools this project needs are not installed yet. Run npm install first.', 127)
    if (name === 'test') return ok([`> ${scripts[name]}`, '', ' ✓ 3 tests passed'], 'Simulated result.')
    return ok([`> ${scripts[name]}`, '', '  ➜  Local:   http://localhost:5173/'], 'Simulated. On a real computer this keeps running until you press Ctrl+C.')
  }

  /* ---------- git ---------- */
  repoRoot(from = this.cwd): string | null {
    let d = from
    for (;;) { if (this.repos[d]) return d; if (d === '/') return null; d = parent(d) }
  }
  workTree(root: string): Tree {
    const t: Tree = {}
    for (const p of this.under(root)) { const rel = p.slice(root.length + 1); if (this.isFile(p) && !rel.startsWith('.git/')) t[rel] = this.fs[p] as string }
    return t
  }
  headTree(r: Repo): Tree { const id = r.branches[r.head]; return id ? r.commits[id].tree : {} }
  statusOf(root: string) {
    const r = this.repos[root], work = this.workTree(root), head = this.headTree(r), ig = work['.gitignore']
    const diff = (a: Tree, b: Tree) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((f) => a[f] !== b[f]).sort()
    const conflicts = (r.merging?.conflicts ?? []).filter((f) => r.index[f] === undefined || hasMarkers(r.index[f]))
    return {
      staged: diff(head, r.index).filter((f) => !conflicts.includes(f)),
      changed: diff(r.index, work).filter((f) => f in r.index && !conflicts.includes(f)),
      untracked: Object.keys(work).filter((f) => !(f in r.index) && !conflicts.includes(f) && !ignored(f, ig)).sort(),
      conflicts, head, work,
    }
  }
  private checkout(root: string, tree: Tree) {
    const r = this.repos[root]
    for (const f of Object.keys({ ...r.index, ...this.headTree(r) })) if (!(f in tree)) delete this.fs[`${root}/${f}`]
    for (const [f, c] of Object.entries(tree)) this.write(`${root}/${f}`, c)
    r.index = { ...tree }
  }
  private commit(r: Repo, msg: string, tree: Tree, extra: string[] = []): Commit {
    const cur = r.branches[r.head]
    const c = makeCommit(msg, [...(cur ? [cur] : []), ...extra], tree)
    r.commits[c.id] = c
    r.branches[r.head] = c.id
    return c
  }

  private git(argv: string[]): Res {
    const [sub, ...args] = argv
    const flag = (...f: string[]) => args.some((a) => f.includes(a))
    const names = args.filter((a) => !a.startsWith('-'))
    if (!sub || sub === 'help' || sub === '--help') return ok(['init, clone, status, add, commit, log, diff, restore,', 'branch, switch, merge, remote, push, fetch, pull, revert'], 'These are the Git commands this simulator understands.')
    if (sub === '--version') return ok(['git version 2.43.0 (simulated)'])
    if (sub === 'config') return ok([], 'Noted. On a real computer this saves your name and email for commits.')

    if (sub === 'init') {
      const at = args.findIndex((a) => a === '-b'), first = at >= 0 ? args[at + 1] : undefined, dir = names.find((n) => n !== first)
      const root = dir ? this.abs(dir) : this.cwd
      if (this.repos[root]) return ok([`Reinitialized existing Git repository in ${root}/.git/`])
      if (root === HOME) return bad('academy: not here', 'Real Git would allow this, but turning your whole home folder into a repository is a classic mistake. cd into your project first.')
      this.mkdirs(root + '/.git')
      this.repos[root] = newRepo()
      if (first && first !== 'main') { this.repos[root].branches = { [first]: null }; this.repos[root].head = first }
      return ok([`Initialized empty Git repository in ${root}/.git/`], 'Git now watches this folder. The first branch is called main here. On your own computer it may be called master; git branch -M main renames it.')
    }
    if (sub === 'clone') {
      if (!names[0]) return bad('fatal: You must specify a repository to clone.', 'Copy the address from the green Code button on GitHub.', 129)
      const key = parseHubUrl(names[0])
      const src = key ? this.hub.repos[key] : undefined
      if (!key || !src) return bad([`fatal: repository '${names[0]}' not found`], 'Check the address. This simulator only knows repositories shown on its practice GitHub.', 128)
      const dir = names[1] ?? src.name, root = this.abs(dir)
      if (this.exists(root) && (this.isFile(root) || this.children(root).length)) return bad(`fatal: destination path '${dir}' already exists and is not an empty directory.`, undefined, 128)
      this.mkdirs(root + '/.git')
      const r = newRepo()
      r.commits = { ...src.commits }; r.remotes.origin = names[0]
      for (const [b, id] of Object.entries(src.branches)) r.remoteBranches[`origin/${b}`] = id
      if (src.branches.main) { r.branches.main = src.branches.main; r.upstream.main = true }
      this.repos[root] = r
      if (src.branches.main) this.checkout(root, src.commits[src.branches.main].tree)
      return ok([`Cloning into '${dir}'...`, `Receiving objects: 100%, done.`], `You now have your own copy, with its full history. cd ${dir} to go inside.`)
    }

    const root = this.repoRoot()
    if (!root) return bad('fatal: not a git repository (or any of the parent directories): .git', 'Git is not watching this folder. Either cd into your project, or start a new repository with git init.', 128)
    const r = this.repos[root]
    const rel = (f: string) => { const a = this.abs(f); return a === root ? '' : a.startsWith(root + '/') ? a.slice(root.length + 1) : null }
    const st = this.statusOf(root)
    const cur = r.branches[r.head]
    const find = (n: string): string | null => {
      if (n === 'HEAD') return cur
      const back = n.match(/^HEAD~(\d*)$/)
      if (back) { let c = cur; for (let i = 0; i < Number(back[1] || 1); i++) c = c ? r.commits[c].parents[0] ?? null : null; return c }
      return r.branches[n] ?? r.remoteBranches[n] ?? Object.keys(r.commits).find((c) => n.length >= 4 && c.startsWith(n)) ?? null
    }
    const dirty = () => [...st.changed, ...st.staged]

    switch (sub) {
      case 'status': {
        const out = [`On branch ${r.head}`]
        const up = r.remoteBranches[`origin/${r.head}`]
        if (r.upstream[r.head] && up && cur) {
          const A = ancestors(r.commits, cur), B = ancestors(r.commits, up)
          const ahead = [...A].filter((c) => !B.has(c)).length, behind = [...B].filter((c) => !A.has(c)).length
          const s = (n: number) => `${n} commit${n > 1 ? 's' : ''}`
          out.push(ahead && behind ? `Your branch and 'origin/${r.head}' have diverged.` : ahead ? `Your branch is ahead of 'origin/${r.head}' by ${s(ahead)}.` : behind ? `Your branch is behind 'origin/${r.head}' by ${s(behind)}.` : `Your branch is up to date with 'origin/${r.head}'.`)
        }
        if (!cur) out.push('', 'No commits yet')
        if (r.merging) out.push('', st.conflicts.length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)')
        const label = (f: string, a: Tree, b: Tree) => (!(f in a) ? 'new file:   ' : !(f in b) ? 'deleted:    ' : 'modified:   ') + f
        if (st.staged.length) out.push('', 'Changes to be committed:', '  (use "git restore --staged <file>..." to unstage)', ...st.staged.map((f) => '        ' + label(f, st.head, r.index)))
        if (st.conflicts.length) out.push('', 'Unmerged paths:', '  (use "git add <file>..." to mark resolution)', ...st.conflicts.map((f) => '        both modified:   ' + f))
        if (st.changed.length) out.push('', 'Changes not staged for commit:', '  (use "git add <file>..." to update what will be committed)', ...st.changed.map((f) => '        ' + label(f, r.index, st.work)))
        if (st.untracked.length) {
          const tops = [...new Set(st.untracked.map((f) => { const d = f.split('/')[0]; return f.includes('/') && !Object.keys(r.index).some((k) => k.startsWith(d + '/')) ? d + '/' : f }))]
          out.push('', 'Untracked files:', '  (use "git add <file>..." to include in what will be committed)', ...tops.map((f) => '        ' + f))
        }
        if (!st.staged.length && !r.merging) out.push('', st.changed.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : st.untracked.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : cur ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)')
        return ok(out.flatMap((l) => l.split('\n')))
      }
      case 'add': {
        const all = flag('-A', '--all')
        if (!names.length && !all) return bad(['Nothing specified, nothing added.', "hint: Maybe you wanted to say 'git add .'?"])
        for (const n of all && !names.length ? ['.'] : names) {
          const p = all && !names.length ? '' : rel(n)
          if (p === null) return bad(`fatal: ${n}: '${n}' is outside repository at '${root}'`, undefined, 128)
          const inside = (f: string) => p === '' || f === p || f.startsWith(p + '/')
          const hits = [...Object.keys(st.work), ...Object.keys(r.index), ...st.conflicts].filter(inside)
          if (!hits.length && p !== '') return bad(`fatal: pathspec '${n}' did not match any files`, this.near(n), 128)
          if (p && ignored(p, st.work['.gitignore']) && !(p in r.index)) return bad(['The following paths are ignored by one of your .gitignore files:', p], 'That is .gitignore doing its job.')
          for (const f of hits) {
            if (!(f in st.work)) delete r.index[f]
            else if (f in r.index || r.merging?.conflicts.includes(f) || !ignored(f, st.work['.gitignore'])) r.index[f] = st.work[f]
          }
        }
        const marked = (r.merging?.conflicts ?? []).filter((f) => hasMarkers(r.index[f] ?? ''))
        return ok([], marked.length ? `${marked.join(', ')} still has <<<<<<< markers in it. Real Git would let you add it anyway, and you would save a broken file. Open it and choose the final text first.` : undefined)
      }
      case 'commit': {
        const all = args.some((a) => /^-[a-z]*a[a-z]*$/.test(a)) || flag('--all')
        const mi = args.findIndex((a) => /^-[a-z]*m$/.test(a) || a === '--message')
        const msg = mi >= 0 ? args[mi + 1] : r.merging ? `Merge branch '${r.merging.from}'` : undefined
        if (st.conflicts.length) return bad(['error: Committing is not possible because you have unmerged files.', ...st.conflicts.map((f) => `U       ${f}`)], 'Edit the file so the markers are gone, git add it, then commit.', 128)
        if (all) for (const f of st.changed) f in st.work ? (r.index[f] = st.work[f]) : delete r.index[f]
        const staged = this.statusOf(root).staged
        if (!staged.length && !r.merging) return bad([`On branch ${r.head}`, st.changed.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : st.untracked.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : 'nothing to commit, working tree clean'], st.changed.length || st.untracked.length ? 'You have changes, but none are staged. Use git add to choose what goes into this commit.' : undefined)
        if (!msg?.trim()) return bad('Aborting commit due to empty commit message.', 'Add a message: git commit -m "Say what changed". (Real Git would open a text editor here.)')
        const c = this.commit(r, msg, r.index, r.merging ? [r.merging.id] : [])
        r.merging = null
        return ok([`[${r.head}${cur ? '' : ' (root-commit)'} ${c.id}] ${msg}`, ` ${staged.length} file${staged.length === 1 ? '' : 's'} changed`])
      }
      case 'log': {
        if (!cur) return bad(`fatal: your current branch '${r.head}' does not have any commits yet`, undefined, 128)
        const list = [...ancestors(r.commits, cur)].map((i) => r.commits[i]).sort((a, b) => b.seq - a.seq)
        const deco = (id: string) => { const d = [...Object.keys(r.branches).filter((b) => r.branches[b] === id).map((b) => (b === r.head ? `HEAD -> ${b}` : b)), ...Object.keys(r.remoteBranches).filter((b) => r.remoteBranches[b] === id)]; return d.length ? ` (${d.join(', ')})` : '' }
        return ok(flag('--oneline') ? list.map((c) => `${c.id}${deco(c.id)} ${c.msg}`) : list.flatMap((c) => [`commit ${c.id}${deco(c.id)}`, `Author: ${c.author}`, '', `    ${c.msg}`, '']))
      }
      case 'diff': {
        const s = flag('--staged', '--cached')
        const [a, b] = s ? [st.head, r.index] : [r.index, st.work]
        const files = (s ? st.staged : [...st.changed, ...st.conflicts]).filter((f) => !names.length || names.some((n) => rel(n) === f))
        return ok(files.flatMap((f) => [`diff --git a/${f} b/${f}`, ...lineDiff(a[f] ?? '', b[f] ?? '')]), files.length ? undefined : st.untracked.length && !s ? 'Nothing to show. git diff ignores brand-new files until you git add them.' : s ? undefined : st.staged.length ? 'Everything is staged. Try git diff --staged.' : 'No differences: your files match the last saved version.')
      }
      case 'restore': {
        if (!names.length) return bad('fatal: you must specify path(s) to restore', undefined, 128)
        for (const n of names) {
          const p = rel(n)!
          const hits = Object.keys(flag('--staged') ? { ...r.index, ...st.head } : r.index).filter((f) => p === '' || f === p || f.startsWith(p + '/'))
          if (!hits.length) return bad(`error: pathspec '${n}' did not match any file(s) known to git`)
          for (const f of hits) flag('--staged') ? (f in st.head ? (r.index[f] = st.head[f]) : delete r.index[f]) : this.write(`${root}/${f}`, r.index[f])
        }
        return ok([], flag('--staged') ? 'Unstaged. Your edits are still in the file.' : 'The file is back to its last staged or saved version. The edits you had there are gone.')
      }
      case 'branch': {
        if (flag('-d', '-D')) {
          const n = names[0]
          if (!(n in r.branches)) return bad(`error: branch '${n}' not found`)
          if (n === r.head) return bad(`error: cannot delete branch '${n}' used by worktree at '${root}'`, 'Switch to another branch first.')
          if (flag('-d') && !ancestors(r.commits, cur).has(r.branches[n]!)) return bad(`error: the branch '${n}' is not fully merged`, 'It holds commits that exist nowhere else. Merge them first.')
          delete r.branches[n]
          return ok([`Deleted branch ${n}.`])
        }
        if (flag('-M', '-m')) { const n = names[names.length - 1]; if (n && n !== r.head) { r.branches[n] = cur; delete r.branches[r.head]; r.head = n } return ok() }
        if (names[0]) {
          if (names[0] in r.branches) return bad(`fatal: a branch named '${names[0]}' already exists`, undefined, 128)
          if (!cur) return bad(`fatal: not a valid object name: '${r.head}'`, 'Make your first commit before adding branches.', 128)
          r.branches[names[0]] = cur
          return ok([], `Created, but you are still on ${r.head}. Move to it with git switch ${names[0]}.`)
        }
        return ok([...Object.keys(r.branches).sort().map((b) => (b === r.head ? '* ' : '  ') + b), ...(flag('-a') ? Object.keys(r.remoteBranches).map((b) => '  remotes/' + b) : [])])
      }
      case 'switch': case 'checkout': {
        const create = flag('-c', '-b', '--create')
        const n = names[0]
        if (!n) return bad('fatal: missing branch or commit argument', undefined, 128)
        if (r.merging) return bad(`fatal: cannot switch branch while merging`, 'Finish the merge with git add and git commit first.', 128)
        if (create) {
          if (n in r.branches) return bad(`fatal: a branch named '${n}' already exists`, `Leave out ${sub === 'switch' ? '-c' : '-b'} to switch to it.`, 128)
          r.branches[n] = cur; r.head = n
          return ok([`Switched to a new branch '${n}'`])
        }
        if (n === r.head) return ok([`Already on '${n}'`])
        if (!(n in r.branches)) {
          const remote = r.remoteBranches[`origin/${n}`]
          if (!remote) return bad(sub === 'switch' ? `fatal: invalid reference: ${n}` : `error: pathspec '${n}' did not match any file(s) known to git`, `No branch called ${n}. To create it, use git switch -c ${n}.`, 128)
          r.branches[n] = remote; r.upstream[n] = true
        }
        const target = r.branches[n] ? r.commits[r.branches[n]!].tree : {}
        const clash = dirty().filter((f) => target[f] !== st.head[f])
        if (clash.length) return bad(['error: Your local changes to the following files would be overwritten by checkout:', ...clash.map((f) => '        ' + f), 'Please commit your changes or stash them before you switch branches.'], 'Git is protecting unsaved work. Commit it, then switch.')
        const keep = Object.fromEntries(dirty().map((f) => [f, [st.work[f], r.index[f]] as const]))
        this.checkout(root, target)
        for (const [f, [w, i]] of Object.entries(keep)) { if (w !== undefined) this.write(`${root}/${f}`, w); else delete this.fs[`${root}/${f}`]; if (i !== undefined) r.index[f] = i; else delete r.index[f] }
        r.head = n
        return ok([`Switched to branch '${n}'`])
      }
      case 'merge': case 'pull': {
        let from = names[0], id: string | null
        const pre: string[] = []
        if (sub === 'pull') {
          const f = this.fetch(r)
          if (f.code) return f
          if (!r.upstream[r.head] && !names[1]) return bad('There is no tracking information for the current branch.', `Tell Git where to pull from: git pull origin ${r.head}`)
          from = `origin/${names[1] ?? r.head}`
        }
        if (flag('--abort')) { if (!r.merging) return bad('fatal: There is no merge to abort (MERGE_HEAD missing).', undefined, 128); r.merging = null; this.checkout(root, st.head); return ok([], 'Merge cancelled. You are back where you started.') }
        if (r.merging) return bad('error: Merging is not possible because you have unmerged files.', undefined, 128)
        id = from ? find(from) : null
        if (!id) return bad(`merge: ${from ?? ''} - not something we can merge`)
        if (dirty().length) return bad(['error: Your local changes would be overwritten by merge.', 'Please commit your changes before you merge.'])
        if (cur && ancestors(r.commits, cur).has(id)) return ok([...pre, 'Already up to date.'])
        if (!cur || ancestors(r.commits, id).has(cur)) {
          const files = Object.keys({ ...st.head, ...r.commits[id].tree }).filter((f) => st.head[f] !== r.commits[id!].tree[f])
          this.checkout(root, r.commits[id].tree); r.branches[r.head] = id
          return ok([`Updating ${cur ?? '0000000'}..${id}`, 'Fast-forward', ...files.map((f) => ` ${f}`)])
        }
        const base = mergeBase(r.commits, cur, id)
        const m = mergeTrees(base ? r.commits[base].tree : {}, st.head, r.commits[id].tree, from)
        if (m.conflicts.length) {
          for (const [f, c] of Object.entries(m.tree)) this.write(`${root}/${f}`, c)
          r.index = Object.fromEntries(Object.entries(m.tree).filter(([f]) => !m.conflicts.includes(f)))
          r.merging = { from, id, conflicts: m.conflicts }
          return bad([...m.conflicts.flatMap((f) => [`Auto-merging ${f}`, `CONFLICT (content): Merge conflict in ${f}`]), 'Automatic merge failed; fix conflicts and then commit the result.'], 'Nothing is broken. Two branches changed the same lines, and Git wants a human to choose. Open the file to decide.')
        }
        this.checkout(root, m.tree)
        this.commit(r, `Merge branch '${from}'`, m.tree, [id])
        return ok(["Merge made by the 'ort' strategy."])
      }
      case 'remote': {
        if (args[0] === 'add') {
          if (!args[1] || !args[2]) return bad('usage: git remote add <name> <url>', 'Usually: git remote add origin <address from GitHub>', 129)
          if (r.remotes[args[1]]) return bad(`error: remote ${args[1]} already exists.`, `To change its address: git remote set-url ${args[1]} <new address>`, 3)
          r.remotes[args[1]] = args[2]
          return ok([], parseHubUrl(args[2]) ? `Saved. "${args[1]}" is now a nickname for that address. Nothing has been sent yet.` : 'Saved, but that does not look like a GitHub address. They look like https://github.com/name/project.git')
        }
        if (args[0] === 'set-url' && args[2]) { r.remotes[args[1]] = args[2]; return ok() }
        if (args[0] === 'remove' && args[1]) { delete r.remotes[args[1]]; return ok() }
        const list = Object.entries(r.remotes)
        return ok(flag('-v') ? list.flatMap(([n, u]) => [`${n}\t${u} (fetch)`, `${n}\t${u} (push)`]) : list.map(([n]) => n), list.length ? undefined : 'No remotes yet. This repository only exists on your computer.')
      }
      case 'fetch': return this.fetch(r)
      case 'push': {
        const setUp = flag('-u', '--set-upstream')
        const [remote = 'origin', branch = r.head] = names
        if (flag('-f', '--force')) return bad('academy: force push is switched off here', 'Force pushing overwrites the copy on GitHub and can erase teammates\' work. You almost never need it.')
        if (!r.remotes[remote]) return bad([`fatal: '${remote}' does not appear to be a git repository`, 'fatal: Could not read from remote repository.'], 'This project has no GitHub address yet. Add one with git remote add origin <address>.', 128)
        if (!names.length && !r.upstream[r.head]) return bad([`fatal: The current branch ${r.head} has no upstream branch.`, 'To push the current branch and set the remote as upstream, use', '', `    git push --set-upstream origin ${r.head}`], 'You only need this the first time you push a branch. -u is short for --set-upstream.', 128)
        const id = r.branches[branch]
        if (!id) return bad(`error: src refspec ${branch} does not match any`, cur ? 'There is no branch with that name.' : 'You have not made a commit yet, so there is nothing to push.')
        const key = parseHubUrl(r.remotes[remote]), hub = key ? this.hub.repos[key] : undefined
        if (!hub) return bad(['remote: Repository not found.', `fatal: repository '${r.remotes[remote]}' not found`], 'The address does not match a repository on the practice GitHub. Check the username and spelling with git remote -v.', 128)
        const there = hub.branches[branch]
        if (there && !ancestors(r.commits, id).has(there)) return bad([`To ${r.remotes[remote]}`, ` ! [rejected]        ${branch} -> ${branch} (fetch first)`, 'error: failed to push some refs'], 'GitHub has commits you do not have yet. Run git pull first, then push again.')
        for (const c of ancestors(r.commits, id)) hub.commits[c] = r.commits[c]
        hub.branches[branch] = id
        r.remoteBranches[`${remote}/${branch}`] = id
        if (setUp) r.upstream[branch] = true
        return ok(there === id ? ['Everything up-to-date'] : [`To ${r.remotes[remote]}`, there ? `   ${there}..${id}  ${branch} -> ${branch}` : ` * [new branch]      ${branch} -> ${branch}`, ...(setUp ? [`branch '${branch}' set up to track '${remote}/${branch}'.`] : [])], there ? undefined : 'On a real computer, GitHub would ask you to sign in the first time.')
      }
      case 'revert': {
        const id = names[0] ? find(names[0]) : null
        if (!id) return bad(`fatal: bad revision '${names[0] ?? ''}'`, 'Find the commit id with git log --oneline, then git revert <id>.', 128)
        if (dirty().length) return bad('error: your local changes would be overwritten by revert.', 'Commit or restore your changes first.', 128)
        const c = r.commits[id]
        if (c.parents.length > 1) return bad(`error: commit ${id} is a merge but no -m option was given.`, 'Reverting merges is more advanced. Pick an ordinary commit.', 128)
        const parentTree = c.parents[0] ? r.commits[c.parents[0]].tree : {}
        const m = mergeTrees(c.tree, st.head, parentTree, `parent of ${id}`)
        if (m.conflicts.length) return bad([`error: could not revert ${id}... ${c.msg}`], 'Later commits changed the same lines. In this simulator, revert the newer commit first.')
        this.checkout(root, m.tree)
        const n = this.commit(r, `Revert "${c.msg}"`, m.tree)
        return ok([`[${r.head} ${n.id}] Revert "${c.msg}"`], 'Revert adds a new commit that undoes the old one. History stays honest: both are in the log.')
      }
    }
    const known = ['status', 'add', 'commit', 'push', 'pull', 'clone', 'switch', 'branch', 'merge', 'log', 'diff', 'restore', 'revert', 'remote', 'init', 'fetch']
    if (['reset', 'rebase', 'stash', 'tag', 'cherry-pick', 'show'].includes(sub)) return bad(`academy: git ${sub} is real, but this simulator does not cover it yet`)
    const near = known.find((k) => distance(k, sub) <= 2)
    return bad(`git: '${sub}' is not a git command. See 'git --help'.`, near ? `The most similar command is ${near}.` : undefined)
  }

  private fetch(r: Repo): Res {
    const url = r.remotes.origin, key = url ? parseHubUrl(url) : null, hub = key ? this.hub.repos[key] : undefined
    if (!hub) return bad(['fatal: could not read from remote repository.'], 'There is no matching repository on the practice GitHub.', 128)
    Object.assign(r.commits, hub.commits)
    for (const [b, id] of Object.entries(hub.branches)) r.remoteBranches[`origin/${b}`] = id
    return ok()
  }

  complete(input: string): string {
    const m = input.match(/(\S*)$/)!, word = m[1], pre = input.slice(0, input.length - word.length)
    if (!pre.trim()) { const h = NAMES.filter((n) => n.startsWith(word)); return h.length === 1 ? h[0] + ' ' : input }
    const cut = word.lastIndexOf('/'), dir = word.slice(0, cut + 1), base = word.slice(cut + 1)
    const d = this.abs(dir || '.')
    if (!this.isDir(d)) return input
    const hits = this.children(d).filter((n) => n.startsWith(base) && (base.startsWith('.') || !n.startsWith('.')))
    if (hits.length !== 1) return input
    return pre + dir + hits[0] + (this.isDir(`${d}/${hits[0]}`) ? '/' : ' ')
  }
}

const parent = (p: string) => p.slice(0, p.lastIndexOf('/')) || '/'

export function tokenize(s: string): Tok[] | string {
  const out: Tok[] = []
  let cur = '', q = false, open = '', has = false
  const push = () => { if (has) out.push({ t: cur, q }); cur = ''; q = false; has = false }
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (open) { if (c === open) open = ''; else cur += c; continue }
    if (c === '"' || c === "'") { open = c; q = true; has = true }
    else if (c === '\\' && i + 1 < s.length) { cur += s[++i]; has = true }
    else if (/\s/.test(c)) push()
    else if ('|;>&'.includes(c)) { push(); const two = s.slice(i, i + 2); if (two === '&&' || two === '>>') { out.push({ t: two, q: false, op: true }); i++ } else out.push({ t: c, q: false, op: c !== '&' }) }
    else { cur += c; has = true }
  }
  if (open) return `bash: you opened a ${open === '"' ? 'double' : 'single'} quote but never closed it`
  push()
  return out
}

export function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

export function lineDiff(a: string, b: string): string[] {
  const x = a.replace(/\n$/, '').split('\n').filter((_, __, l) => a !== '' || l.length > 1), y = b.replace(/\n$/, '').split('\n').filter((_, __, l) => b !== '' || l.length > 1)
  const L = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0))
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: string[] = []
  let i = 0, j = 0
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { out.push(' ' + x[i++]); j++ }
    else if (i < x.length && (j >= y.length || L[i + 1][j] >= L[i][j + 1])) out.push('-' + x[i++])
    else out.push('+' + y[j++])
  }
  return out
}
