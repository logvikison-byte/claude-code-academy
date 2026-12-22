import type { Mission } from './types'
import type { Sandbox } from '../engine/sandbox'
import { hasMarkers, hubCreateRepo, makeCommit } from '../engine/git'

const ran = (re: RegExp) => (s: Sandbox) => s.ran.some((r) => !r.code && re.test(r.cmd))
const G = 'https://git-scm.com/docs/'

export const TERMINAL_MISSIONS: Mission[] = [
  { id: 'term-1', title: 'The lost lantern', skill: 'terminal', xp: 30, learn: 'Look around and move: pwd, ls, cd, cat',
    story: 'The night watch dropped a lantern somewhere in the harbour. Someone left a note about where they saw it.',
    setup: (s) => { s.write('~/harbour/note.txt', 'I saw a light in the boathouse, second shelf.\n'); s.write('~/harbour/boathouse/shelf-one/rope.txt', 'Just rope.\n'); s.write('~/harbour/boathouse/shelf-two/lantern.txt', 'Still warm. You found it!\n'); s.write('~/harbour/pier/gull.txt', 'Squawk.\n') },
    goals: [
      { text: 'Go into the harbour', check: (s) => s.cwd.includes('/harbour') || s.ran.some((r) => r.cwd.includes('/harbour')), hints: ['You start at home. See what is here first.', 'cd moves you into a folder.', 'cd harbour'] },
      { text: 'Read note.txt', check: ran(/^(cat|head|tail)\b.*note\.txt/), hints: ['Which command prints a file?', 'cat, followed by the file name.', 'cat note.txt'] },
      { text: 'Stand in the folder that holds the lantern', check: (s) => s.cwd.endsWith('/shelf-two'), hints: ['The note says where to look.', 'You can go two folders deep in one command, with a slash between.', 'cd boathouse/shelf-two'] },
      { text: 'Go back to your home folder', check: (s) => s.cwd === '/home/learner' && s.ran.some((r) => r.cwd.endsWith('/shelf-two')), hints: ['There is a shortcut symbol for home.', '~ means home. cd with nothing after it also works.', 'cd ~'] } ],
    explain: 'You moved through folders with relative paths and came home in one jump. When lost, pwd and ls always get you your bearings.' },
  { id: 'term-2', title: 'Set up the workshop', skill: 'terminal', xp: 30, learn: 'Create folders and files: mkdir, touch, echo',
    story: 'A new project needs a home. Build the folders and write the first line.',
    setup: (s) => { s.mkdirs('/home/learner/projects') },
    goals: [
      { text: 'Make a folder called bakery inside projects', check: (s) => s.isDir('/home/learner/projects/bakery'), hints: ['mkdir makes folders.', 'Go into projects first, or give the path.', 'mkdir projects/bakery'] },
      { text: 'Make an images folder inside bakery', check: (s) => s.isDir('/home/learner/projects/bakery/images'), hints: ['Same command, one level deeper.', 'cd projects/bakery, then mkdir images', 'mkdir ~/projects/bakery/images'] },
      { text: 'Create an empty index.html in bakery', check: (s) => s.isFile('/home/learner/projects/bakery/index.html'), hints: ['touch makes an empty file.', 'Check you are in bakery with pwd.', 'touch ~/projects/bakery/index.html'] },
      { text: 'Write some text into bakery/README.md', check: (s) => ((s.fs['/home/learner/projects/bakery/README.md'] as string) ?? '').trim().length > 2, hints: ['echo prints text. An arrow can send it into a file.', 'echo "words" > filename', 'echo "My bakery site" > ~/projects/bakery/README.md'] } ],
    explain: 'mkdir for folders, touch for empty files, and > to send text into a file. Careful: > replaces what was there, while >> adds to the end.' },
  { id: 'term-3', title: 'Tidy the archive', skill: 'terminal', xp: 35, learn: 'Copy, move and delete: cp, mv, rm',
    story: 'The archive is a mess. Back up the important file before you touch anything.',
    setup: (s) => { s.write('~/archive/ledger.txt', 'Do not lose this.\n'); s.write('~/archive/IMG_0001.txt', 'A photo of the square\n'); s.write('~/archive/tmp/scrap1.txt', 'x\n'); s.write('~/archive/tmp/scrap2.txt', 'x\n'); s.cwd = '/home/learner/archive' },
    goals: [
      { text: 'Copy ledger.txt to ledger-backup.txt', check: (s) => s.fs['/home/learner/archive/ledger-backup.txt'] === 'Do not lose this.\n' && s.exists('/home/learner/archive/ledger.txt'), hints: ['cp copies.', 'Two names: from, then to.', 'cp ledger.txt ledger-backup.txt'] },
      { text: 'Rename IMG_0001.txt to square.txt', check: (s) => s.exists('/home/learner/archive/square.txt') && !s.exists('/home/learner/archive/IMG_0001.txt'), hints: ['Renaming is moving to a new name.', 'mv works like cp, but does not leave the original.', 'mv IMG_0001.txt square.txt'] },
      { text: 'Look inside tmp before deleting it', check: (s) => s.ran.some((r) => !r.code && (/^(ls|tree)\b.*tmp/.test(r.cmd) || (/^(ls|tree)/.test(r.cmd) && r.cwd.endsWith('/tmp')) || /^tree$/.test(r.cmd))), hints: ['A careful person checks first.', 'ls can look inside a folder without going there.', 'ls tmp'] },
      { text: 'Delete the tmp folder, and nothing else', check: (s) => !s.exists('/home/learner/archive/tmp') && s.exists('/home/learner/archive/ledger.txt'), hints: ['rm deletes files. Folders need something extra.', 'The extra is -r, for "and everything inside".', 'rm -r tmp'] } ],
    explain: 'Copy before risky work, look before you delete. rm has no recycle bin, which is why Claude Code asking before it runs commands matters.' },
  { id: 'term-4', title: 'The noisy log', skill: 'terminal', xp: 35, learn: 'Search and combine: grep, wc, the pipe',
    story: 'The bakery site went down last night. The answer is somewhere in a long log file.',
    setup: (s) => { const l = Array.from({ length: 40 }, (_, i) => `02:${String(i).padStart(2, '0')} INFO request ok`); l[17] = '02:17 ERROR oven.js line 12: temperature is not defined'; l[23] = '02:23 ERROR oven.js line 12: temperature is not defined'; l[31] = '02:31 WARN slow response'; s.write('~/server/app.log', l.join('\n') + '\n'); s.write('~/server/oven.js', 'function bake() {\n  heat(temperature)\n}\n'); s.cwd = '/home/learner/server' },
    goals: [
      { text: 'Show only the ERROR lines in app.log', check: ran(/^grep\b.*ERROR.*app\.log|app\.log.*\|\s*grep\b.*ERROR/i), hints: ['grep finds lines containing a word.', 'grep, then the word, then the file. Capitals matter.', 'grep ERROR app.log'] },
      { text: 'Count them with a pipe', check: ran(/\|\s*wc\b/), hints: ['The | symbol hands one command\'s output to the next.', 'wc -l counts lines.', 'grep ERROR app.log | wc -l'] },
      { text: 'Save the errors into errors.txt', check: (s) => { const t = (s.fs['/home/learner/server/errors.txt'] as string) ?? ''; return t.includes('ERROR') && !t.includes('INFO') }, hints: ['You have sent text into a file before.', 'Use > after the grep command.', 'grep ERROR app.log > errors.txt'] },
      { text: 'Read the file the error names', check: ran(/^(cat|head|tail|grep)\b.*oven\.js/), hints: ['The error line mentions a file.', 'It is oven.js.', 'cat oven.js'] } ],
    explain: 'You turned 40 lines into 2 and followed the clue to a file. When you ask Claude for help, pasting that one ERROR line beats saying "the site is broken".' },
  { id: 'term-5', title: 'Start the project', skill: 'terminal', xp: 40, learn: 'Project commands and troubleshooting: npm',
    story: 'You have been handed the bakery project. Get it running, and expect a bump on the way.',
    setup: (s) => { s.write('~/bakery/package.json', '{\n  "name": "bakery",\n  "scripts": {\n    "dev": "vite",\n    "test": "vitest"\n  }\n}\n'); s.write('~/bakery/README.md', '# Bakery\n\n1. Install the tools: npm install\n2. Start the site: npm run dev\n3. Check it: npm test\n'); s.write('~/bakery/src/index.html', '<h1>Bakery</h1>\n') },
    goals: [
      { text: 'Go into bakery and read the README', check: ran(/^(cat|head)\b.*README\.md/), hints: ['Projects explain themselves in a README.', 'cd bakery, then print README.md', 'cat README.md'] },
      { text: 'Install what the project needs', check: (s) => s.isDir('/home/learner/bakery/node_modules'), hints: ['The README lists the steps.', 'It must be run inside the bakery folder.', 'npm install'] },
      { text: 'Start the development server', check: ran(/^npm run dev/), hints: ['Step 2 in the README.', 'Scripts are started with npm run.', 'npm run dev'] },
      { text: 'Run the tests', check: ran(/^npm (run )?test/), hints: ['Step 3.', 'npm has a short form for this one.', 'npm test'] } ],
    explain: 'Read the README, install, run, test. Almost every web project starts this way. A "command not found" here usually means the install step was skipped.' },
]

const site = { 'index.html': '<h1>Corner Bakery</h1>\n<p>Open daily.</p>\n', 'styles.css': 'body { color: brown; }\n' }
const writeSite = (s: Sandbox) => { for (const [f, t] of Object.entries(site)) s.write(`~/bakery/${f}`, t); s.cwd = '/home/learner/bakery' }
const R = '/home/learner/bakery'
const repo = (s: Sandbox) => s.repos[R]
const hub = (s: Sandbox) => (s.hub.user ? Object.values(s.hub.repos).find((r) => r.owner === s.hub.user) : undefined)
const quiet = (s: Sandbox) => { s.log = []; s.ran = [] }
const connected = (s: Sandbox) => { writeSite(s); s.hub.user = 'learner'; hubCreateRepo(s.hub, 'bakery', 'public', false); for (const c of ['git init', 'git add .', 'git commit -m "Add home page"', 'git remote add origin https://github.com/learner/bakery.git', 'git push -u origin main']) s.run(c); quiet(s) }

export const GIT_QUESTS: Mission[] = [
  { id: 'git-1', title: 'Your first save point', skill: 'git', xp: 40, learn: 'init, status, add, commit', docs: { label: 'git commit', url: G + 'git-commit' },
    story: 'The bakery website has no history. If something breaks, there is no way back. Give it a save point.',
    setup: writeSite,
    goals: [
      { text: 'Ask Git to watch this folder', check: (s) => !!repo(s), hints: ['It starts with "git" and means "begin".', 'init is short for initialise.', 'git init'] },
      { text: 'Check what Git can see', check: ran(/^git status/), hints: ['You will use this command more than any other.', 'Ask for the status.', 'git status'] },
      { text: 'Stage both files', check: (s) => Object.keys(repo(s)?.index ?? {}).length === 2, hints: ['Staging means choosing what goes into the save.', 'git add takes file names. A dot means "everything here".', 'git add .'] },
      { text: 'Save them with a message', check: (s) => !!repo(s)?.branches.main, hints: ['A commit needs a message in quotes.', '-m is for message.', 'git commit -m "Add home page"'] } ],
    explain: 'Watch your files move from the working folder, to staging, to a commit. Staging exists so you can choose what belongs in each save.' },
  { id: 'git-2', title: 'Put it on GitHub', skill: 'git', xp: 45, learn: 'accounts, repositories, remote, push', docs: { label: 'git push', url: G + 'git-push' },
    story: 'Your project only exists on one computer. Make a home for it on GitHub and send it there.',
    setup: (s) => { writeSite(s); for (const c of ['git init', 'git add .', 'git commit -m "Add home page"']) s.run(c); quiet(s) },
    goals: [
      { text: 'Create a practice account in the GitHub panel', check: (s) => !!s.hub.user, hints: ['Use the GitHub panel, not the terminal.', 'Any username will do. There is no password because it is pretend.', 'Type a name and press Create account.'] },
      { text: 'Create an empty repository', check: (s) => !!hub(s), hints: ['Still in the GitHub panel.', 'Leave "Add a README" off, because your project already has files.', 'Name it bakery and press Create repository.'] },
      { text: 'Tell Git the address', check: (s) => !!repo(s)?.remotes.origin, hints: ['GitHub shows the address after you create the repository.', 'The nickname is usually origin.', 'git remote add origin, then a space, then the address shown in the panel'] },
      { text: 'Push your commit', check: (s) => { const h = hub(s); return !!h?.branches.main && h.branches.main === repo(s)?.branches.main }, hints: ['The first push needs a little extra.', '-u remembers the connection for next time.', 'git push -u origin main'] } ],
    explain: 'Git and GitHub are separate: you committed on your computer, then pushed a copy to the website. Adding a remote only saves an address. Nothing moves until you push. On your own computer Git may call the first branch master instead of main. If so, run git branch -M main before the first push.' },
  { id: 'git-3', title: 'Bring a project home', skill: 'git', xp: 40, learn: 'clone, log, exploring an existing repo', docs: { label: 'git clone', url: G + 'git-clone' },
    story: 'A friend shared a repository called lighthouse. Get your own copy and find out what happened to it.',
    setup: (s) => { s.hub.user = 'learner'; const a = makeCommit('Add lamp schedule', [], { 'README.md': '# Lighthouse\n\nKeeps the lamp lit.\n', 'schedule.txt': 'Lamp on at 18:00\n' }, 'mira'); const b = makeCommit('Turn lamp on earlier in winter', [a.id], { ...a.tree, 'schedule.txt': 'Lamp on at 16:30\n' }, 'mira'); s.hub.repos['mira/lighthouse'] = { owner: 'mira', name: 'lighthouse', visibility: 'public', commits: { [a.id]: a, [b.id]: b }, branches: { main: b.id }, prs: [] } },
    goals: [
      { text: 'Clone mira/lighthouse', check: (s) => Object.keys(s.repos).some((r) => r.endsWith('/lighthouse')), hints: ['The address is in the GitHub panel.', 'git clone, then the address.', 'git clone https://github.com/mira/lighthouse.git'] },
      { text: 'Go inside', check: (s) => s.cwd.endsWith('/lighthouse'), hints: ['Cloning made a new folder.', 'ls will show it.', 'cd lighthouse'] },
      { text: 'Read the README', check: ran(/^(cat|head)\b.*README/), hints: ['Always read this first in a new project.', 'cat prints files.', 'cat README.md'] },
      { text: 'See its history', check: ran(/^git log/), hints: ['Git keeps a log.', 'Add --oneline for a short version.', 'git log --oneline'] } ],
    explain: 'Clone copies the project and its history to your computer. A fork is different: it makes a copy on GitHub under your own account. This is also the moment you would type claude and ask "explain this project".' },
  { id: 'git-4', title: 'The side road', skill: 'git', xp: 55, learn: 'branch, push, pull request, merge, pull', docs: { label: 'git switch', url: G + 'git-switch' },
    story: 'You want to add opening hours without risking the live page. Work on a branch, then ask to merge it.',
    setup: connected,
    goals: [
      { text: 'Create and switch to a branch called opening-hours', check: (s) => repo(s)?.head === 'opening-hours', hints: ['switch moves between branches. A flag creates one.', '-c is for create.', 'git switch -c opening-hours'] },
      { text: 'Edit index.html and commit it on the branch', check: (s) => { const r = repo(s), b = r?.branches['opening-hours']; return !!b && b !== r.branches.main && r.commits[b].tree['index.html'] !== site['index.html'] }, hints: ['Use the file panel: press index.html, add a line, save.', 'Then stage and commit, like before.', 'After saving: git add . then git commit -m "Add opening hours"'] },
      { text: 'Push the branch', check: (s) => !!hub(s)?.branches['opening-hours'], hints: ['A new branch needs the longer push.', 'Same as main, with a different name.', 'git push -u origin opening-hours'] },
      { text: 'Open a pull request on GitHub', check: (s) => !!hub(s)?.prs.length, hints: ['Look in the GitHub panel.', 'Compare opening-hours into main.', 'Type a title and press Open pull request.'] },
      { text: 'Merge it', check: (s) => hub(s)?.prs[0]?.state === 'merged', hints: ['On a team, someone would review it first.', 'The button is on the pull request.', 'Press Merge pull request.'] },
      { text: 'Switch to main and bring the change down', check: (s) => { const r = repo(s); return r?.head === 'main' && r.branches.main === hub(s)?.branches.main }, hints: ['The merge happened on GitHub, not on your computer.', 'Switch first, then pull.', 'git switch main, then git pull'] } ],
    explain: 'Branch, commit, push, pull request, merge, pull. This is how most software teams work every day, and Claude Code can help with each step if you ask.' },
  { id: 'git-5', title: 'Two bakers, one line', skill: 'git', xp: 60, learn: 'resolving a merge conflict', docs: { label: 'git merge', url: G + 'git-merge' },
    story: 'You and Noor both changed the opening line. Git cannot tell who is right. You can.',
    setup: (s) => { connected(s); s.run('git switch -c noor-hours'); s.write(`${R}/index.html`, '<h1>Corner Bakery</h1>\n<p>Open daily from 7am.</p>\n'); s.run('git commit -am "Open from 7am"'); s.run('git switch main'); s.write(`${R}/index.html`, '<h1>Corner Bakery</h1>\n<p>Open every day except Monday.</p>\n'); s.run('git commit -am "Closed on Mondays"'); quiet(s) },
    goals: [
      { text: 'Try to merge noor-hours into main', check: (s) => !!repo(s)?.merging || s.ran.some((r) => /^git merge/.test(r.cmd)), hints: ['You are already on main.', 'git merge, then the branch name.', 'git merge noor-hours'] },
      { text: 'Open index.html and write one line that keeps both facts, without the markers', check: (s) => { const t = (s.fs[`${R}/index.html`] as string) ?? ''; return !hasMarkers(t) && /7/.test(t) && /monday/i.test(t) }, hints: ['Press index.html in the file panel. The two versions sit between the markers.', 'Delete the <<<<<<<, ======= and >>>>>>> lines, then combine the two sentences.', 'Leave: <p>Open from 7am, every day except Monday.</p>'] },
      { text: 'Stage the fixed file', check: (s) => { const r = repo(s); return !!r && (!r.merging ? Object.values(r.commits).some((c) => c.parents.length > 1) : r.index['index.html'] !== undefined && !hasMarkers(r.index['index.html'])) }, hints: ['Staging tells Git the conflict is settled.', 'The same command as always.', 'git add index.html'] },
      { text: 'Finish the merge with a commit', check: (s) => { const r = repo(s); return !!r && !r.merging && r.commits[r.branches.main!].parents.length === 2 }, hints: ['One commit concludes the merge.', 'You can give it a message.', 'git commit -m "Merge opening hours"'] } ],
    explain: 'A conflict is a question, not an error. The best answer is often neither side exactly. You can ask Claude to explain both versions, but the decision about what is true is yours.' },
  { id: 'git-6', title: 'Undo without panic', skill: 'git', xp: 45, learn: 'log, revert, restore', docs: { label: 'git revert', url: G + 'git-revert' },
    story: 'Yesterday\'s commit made the text invisible: white on white. Undo it without wiping the history.',
    setup: (s) => { connected(s); s.write(`${R}/styles.css`, 'body { color: white; }\n'); s.run('git commit -am "Try new colours"'); s.write(`${R}/index.html`, site['index.html'] + '<p>Fresh bread at 7.</p>\n'); s.run('git commit -am "Mention fresh bread"'); s.write(`${R}/index.html`, 'oops\n'); quiet(s) },
    goals: [
      { text: 'You have an unsaved mess in index.html. Discard it', check: (s) => s.fs[`${R}/index.html`] === site['index.html'] + '<p>Fresh bread at 7.</p>\n', hints: ['git status suggests a command.', 'restore puts a file back to its last saved version.', 'git restore index.html'] },
      { text: 'Find the bad commit in the log', check: ran(/^git log/), hints: ['The log shows an id beside each message.', 'The short version is easier to read.', 'git log --oneline'] },
      { text: 'Revert "Try new colours", keeping the bread line', check: (s) => s.fs[`${R}/styles.css`] === site['styles.css'] && ((s.fs[`${R}/index.html`] as string) ?? '').includes('Fresh bread') && Object.values(repo(s)?.commits ?? {}).some((c) => c.msg.startsWith('Revert')), hints: ['Copy the id next to "Try new colours".', 'git revert, then that id.', 'git revert followed by the 7-character id from the log'] } ],
    explain: 'restore throws away unsaved edits. revert makes a new commit that undoes an old one, which is safe even after you have shared your work.' },
]
export const missionById = (id: string) => [...TERMINAL_MISSIONS, ...GIT_QUESTS].find((m) => m.id === id)
