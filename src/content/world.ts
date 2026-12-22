import type { Progress } from '../engine/progress'
import { LESSONS } from './village'
import { BUILDER_LESSONS } from './builder'
import { ALL_LESSONS } from './lessons'
import { CASES } from './detective'
import { BUGS } from './bugs'
import { KITS } from './features'
import { GIT_QUESTS, TERMINAL_MISSIONS } from './missions'
import { PROMPTS } from './prompts'

export type Kind = 'lesson' | 'mission' | 'quest' | 'prompt' | 'game' | 'case' | 'bug' | 'project' | 'boss'
export interface Stop { id: string; route: string; title: string; kind: Kind; note: string }
export interface Region { id: string; name: string; short: string; about: string; x: number; y: number; color: string; stops: Stop[]; planned?: string[]; needs?: { text: string; route: string; done: (p: Progress) => boolean } }

export const LESSON_IDS = ALL_LESSONS.map((l) => l.id)
const done = (p: Progress, id: string) => !!p.activities[id]
export const VILLAGE: Stop[] = [
  ...LESSONS.slice(0, 9).map((l): Stop => ({ id: l.id, route: `lesson-${l.id}`, title: l.title, kind: 'lesson', note: `${l.minutes} min` })),
  { id: 'patrol', route: 'patrol', title: 'Permission Patrol', kind: 'game', note: 'Mini-game' },
  { id: 'bv-10', route: 'lesson-bv-10', title: LESSONS[9].title, kind: 'lesson', note: '7 min' },
  { id: 'mission-website', route: 'mission-website', title: 'Repair the broken website', kind: 'mission', note: 'Story mission' },
  { id: 'project-page', route: 'project-page', title: 'Build your first web page', kind: 'project', note: 'Practical project' },
  { id: 'boss-golem', route: 'boss-golem', title: 'The Vague Golem', kind: 'boss', note: 'Boss battle' },
]
const lesson = (i: number): Stop => { const l = BUILDER_LESSONS[i]; return { id: l.id, route: `lesson-${l.id}`, title: l.title, kind: 'lesson', note: `${l.minutes} min` } }
export const BUILDER: Stop[] = [
  lesson(0), ...CASES.map((c): Stop => ({ id: c.id, route: c.id, title: c.title, kind: 'case', note: c.learn })),
  lesson(1), ...BUGS.map((b): Stop => ({ id: b.id, route: b.id, title: b.title, kind: 'bug', note: b.learn })),
  lesson(2), ...KITS.map((k): Stop => ({ id: k.id, route: k.id, title: k.title, kind: 'project', note: k.learn })),
  { id: 'boss-tangle', route: 'boss-tangle', title: 'The Tangle', kind: 'boss', note: 'Boss battle' },
]
export const REGIONS: Region[] = [
  { id: 'village', name: 'Beginner Village', short: 'Village', about: 'What Claude Code is, how to start it, and how to run your first task.', x: 17, y: 71, color: '#c4623f', stops: VILLAGE },
  { id: 'terminal', name: 'Terminal Kingdom', short: 'Terminal', about: 'Find your way around a computer by typing.', x: 36, y: 80, color: '#5b7f4a', stops: TERMINAL_MISSIONS.map((m) => ({ id: m.id, route: m.id, title: m.title, kind: 'mission', note: m.learn })), planned: ['Lessons to go with each mission', 'A region boss'], needs: { text: 'Finish the lesson "Your first terminal"', route: 'lesson-bv-5', done: (p) => done(p, 'bv-5') } },
  { id: 'arena', name: 'Prompting Arena', short: 'Arena', about: 'Learn to ask for what you want, clearly enough to get it.', x: 41, y: 50, color: '#b8862b', stops: PROMPTS.map((c) => ({ id: c.id, route: c.id, title: c.title, kind: 'prompt', note: `Against ${c.foe}` })), planned: ['Lessons on planning and context', 'A region boss'], needs: { text: 'Finish the lesson "A task from start to finish"', route: 'lesson-bv-10', done: (p) => done(p, 'bv-10') } },
  { id: 'builder', name: 'Project Builder', short: 'Builder', about: 'Explore codebases, debug, test and refactor.', x: 21, y: 34, color: '#8a5a78', stops: BUILDER, needs: { text: 'Win 2 battles in the Prompting Arena', route: 'region-arena', done: (p) => PROMPTS.filter((c) => done(p, c.id)).length >= 2 } },
  { id: 'fortress', name: 'GitHub Fortress', short: 'GitHub', about: 'Save versions, share work, and undo mistakes with Git and GitHub.', x: 61, y: 73, color: '#3f6f86', stops: GIT_QUESTS.map((m) => ({ id: m.id, route: m.id, title: m.title, kind: 'quest', note: m.learn })), planned: ['Lessons on forks, issues and Actions', 'A region boss'], needs: { text: 'Finish 2 missions in Terminal Kingdom', route: 'region-terminal', done: (p) => TERMINAL_MISSIONS.filter((m) => done(p, m.id)).length >= 2 } },
  { id: 'toolkit', name: 'Claude Toolkit', short: 'Toolkit', about: 'CLAUDE.md, rules, Skills, subagents, hooks and plugins.', x: 45, y: 21, color: '#a0522d', stops: [], planned: ['CLAUDE.md and rules', 'Skills and custom commands', 'Subagents, hooks and plugins'] },
  { id: 'mcp', name: 'MCP Dimension', short: 'MCP', about: 'Connect Claude to outside tools and services.', x: 67, y: 38, color: '#5a5f9c', stops: [], planned: ['What MCP is', 'Connecting a server', 'Staying safe with connections'] },
  { id: 'automation', name: 'Automation Empire', short: 'Automation', about: 'Let work run without you: headless mode, CI and workflows.', x: 84, y: 59, color: '#6b6f45', stops: [], planned: ['Running Claude Code without a chat', 'GitHub Actions', 'Background tasks'] },
  { id: 'pro', name: 'Professional World', short: 'Pro world', about: 'Real projects that use everything at once.', x: 84, y: 24, color: '#7a4b3a', stops: [], planned: ['Full-stack project', 'Contributing to open source', 'A final showcase'] },
]
export const regionById = (id: string) => REGIONS.find((r) => r.id === id)
export type RegionState = 'locked' | 'open' | 'active' | 'complete' | 'planned'
export function regionState(p: Progress, r: Region): RegionState {
  if (!r.stops.length) return 'planned'
  const n = r.stops.filter((s) => done(p, s.id)).length
  if (n === r.stops.length) return 'complete'
  if (r.needs && !r.needs.done(p) && !p.settings.openWorld && n === 0) return 'locked'
  return n ? 'active' : 'open'
}
/** Inside a region, each stop opens when the one before it is done. */
export function stopOpen(p: Progress, r: Region, i: number): boolean {
  if (regionState(p, r) === 'locked') return false
  return p.settings.openWorld || i === 0 || done(p, r.stops[i].id) || done(p, r.stops[i - 1].id)
}
export function placeOf(id: string) { for (const r of REGIONS) { const i = r.stops.findIndex((s) => s.id === id); if (i >= 0) return { region: r, i, stop: r.stops[i] } } return null }
export function nextStop(p: Progress): { region: Region; stop: Stop } | null {
  for (const id of ['village', 'terminal', 'arena', 'builder', 'fortress']) { const region = regionById(id)!; if (regionState(p, region) === 'locked') continue; const stop = region.stops.find((s) => !done(p, s.id)); if (stop) return { region, stop } }
  return null
}

export const SKILLS: { id: string; name: string; about: string; nodes: { id: string; name: string }[]; later?: string }[] = [
  { id: 'claude', name: 'Working with Claude', about: 'Running a task you can trust', nodes: [{ id: 'patrol', name: 'Judge permissions' }, { id: 'bv-10', name: 'Run a whole task' }, { id: 'boss-golem', name: 'Defeat vagueness' }] },
  { id: 'terminal', name: 'Terminal skills', about: 'Moving, making, searching', nodes: TERMINAL_MISSIONS.map((m) => ({ id: m.id, name: ['Find your way', 'Create', 'Tidy safely', 'Search', 'Run projects'][TERMINAL_MISSIONS.indexOf(m)] })) },
  { id: 'prompt', name: 'Prompt writing', about: 'Asking clearly', nodes: PROMPTS.map((c, i) => ({ id: c.id, name: ['Report a problem', 'Explore safely', 'Describe a goal', 'Fix the cause', 'Limit the change'][i] })) },
  { id: 'git', name: 'Git and GitHub', about: 'Saving and sharing', nodes: GIT_QUESTS.map((m, i) => ({ id: m.id, name: ['Commit', 'Push', 'Clone', 'Pull request', 'Conflicts', 'Undo'][i] })) },
  { id: 'debug', name: 'Debugging', about: 'Finding the real cause', nodes: [{ id: 'mission-website', name: 'Trace a broken page' }, { id: 'detect-1', name: 'Read a project' }, { id: 'detect-2', name: 'Rule out suspects' }, ...BUGS.map((b, i) => ({ id: b.id, name: ['Read an error', 'Find the real cause', 'Hunt a silent bug'][i] })), { id: 'boss-tangle', name: 'Untangle old code' }] },
  { id: 'build', name: 'Building', about: 'Making real things', nodes: [{ id: 'project-page', name: 'First web page' }, { id: 'project-calc', name: 'Add features' }, { id: 'project-tasks', name: 'Build an app' }], later: 'More in Professional World' },
]

const count = (p: Progress, ids: { id: string }[]) => ids.filter((x) => done(p, x.id)).length
const all = (p: Progress) => Object.values(p.activities)
export const ACHIEVEMENTS: { id: string; name: string; how: string; hat?: string; got: (p: Progress, streak: number) => boolean }[] = [
  { id: 'first', name: 'First footprint', how: 'Finish your first lesson', got: (p) => count(p, LESSONS) >= 1 },
  { id: 'halfway', name: 'Village regular', how: 'Finish 5 lessons', hat: 'cap', got: (p) => count(p, LESSONS) >= 5 },
  { id: 'scholar', name: 'Village scholar', how: 'Finish all 10 lessons', got: (p) => count(p, LESSONS) === 10 },
  { id: 'spotless', name: 'Spotless', how: 'Get 3 stars on 3 activities', got: (p) => all(p).filter((a) => a.stars === 3).length >= 3 },
  { id: 'comeback', name: 'Comeback', how: 'Improve your stars on something you had already finished', got: (p) => p.quests.improved?.length > 0 },
  { id: 'terminal1', name: 'Lantern bearer', how: 'Finish a terminal mission', got: (p) => count(p, TERMINAL_MISSIONS) >= 1 },
  { id: 'terminal5', name: 'Keeper of the keys', how: 'Finish every terminal mission', hat: 'crown', got: (p) => count(p, TERMINAL_MISSIONS) === TERMINAL_MISSIONS.length },
  { id: 'guard', name: 'Gatekeeper', how: 'Get 3 stars in Permission Patrol', hat: 'helmet', got: (p) => p.activities.patrol?.stars === 3 },
  { id: 'prompt1', name: 'Plain speaker', how: 'Win a prompt battle', got: (p) => count(p, PROMPTS) >= 1 },
  { id: 'prompt90', name: 'Silver tongue', how: 'Score 90 or more on a prompt', got: (p) => PROMPTS.some((c) => (p.activities[c.id]?.best ?? 0) >= 90) },
  { id: 'commit', name: 'Time traveller', how: 'Make your first commit', got: (p) => done(p, 'git-1') },
  { id: 'pr', name: 'Team player', how: 'Merge a pull request', got: (p) => done(p, 'git-4') },
  { id: 'peace', name: 'Peacemaker', how: 'Resolve a merge conflict', hat: 'leaf', got: (p) => done(p, 'git-5') },
  { id: 'repair', name: 'Site saver', how: 'Repair the broken website', got: (p) => done(p, 'mission-website') },
  { id: 'maker', name: 'Maker', how: 'Build your first web page', hat: 'beret', got: (p) => done(p, 'project-page') },
  { id: 'golem', name: 'Golem breaker', how: 'Defeat the Vague Golem', hat: 'wizard', got: (p) => done(p, 'boss-golem') },
  { id: 'sleuth', name: 'Sharp eye', how: 'Solve both Code Detective cases', hat: 'detective', got: (p) => count(p, CASES) === CASES.length },
  { id: 'hunter', name: 'Bug hunter', how: 'Fix all three bugs', got: (p) => count(p, BUGS) === BUGS.length },
  { id: 'appmaker', name: 'App maker', how: 'Finish your own task list', hat: 'hardhat', got: (p) => done(p, 'project-tasks') },
  { id: 'tangle', name: 'Untangler', how: 'Defeat the Tangle', got: (p) => done(p, 'boss-tangle') },
  { id: 'streak3', name: 'Three in a row', how: 'Learn 3 days running', got: (_, s) => s >= 3 },
  { id: 'streak7', name: 'Full week', how: 'Learn 7 days running', hat: 'star', got: (_, s) => s >= 7 },
]
