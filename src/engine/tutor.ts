/** Offline tutor: looks up answers in the course's own glossary and lessons. It is a search, not an AI. */
import { GLOSSARY } from '../content/glossary'
import { ALL_LESSONS, lessonById } from '../content/lessons'
import { nextStop } from '../content/world'
import { weakConcepts } from './progress'
import type { Progress } from './progress'

export interface Reply { text: string[]; links?: { label: string; route: string }[]; ask?: string[] }
const STOP = new Set('a an the is are was be do does did what whats how why when where which who can could should would i my me you your it its this that these those to of in on for with and or if about mean means tell explain show please help use using work works working difference between vs from into there have has get'.split(' '))
const words = (s: string) => (s.toLowerCase().match(/[a-z0-9.]+/g) ?? []).map((w) => w.replace(/\.$/, '')).filter((w) => w && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1') : w))
const PAIRS: [RegExp, Reply][] = [
  [/(git\b.*github|github.*\bgit\b)/i, { text: ['Git is a tool on your computer that saves versions. GitHub is a website that stores Git projects online so you can share them.', 'You can use Git without GitHub. GitHub without Git makes much less sense.'], links: [{ label: 'GitHub academy', route: 'github' }] }],
  [/(chat.*claude code|claude code.*chat|claude and claude code)/i, { text: ['Claude chat gives you words. Claude Code can open, change and check the files in your project, and asks first unless you allow it.'], links: [{ label: 'Lesson: Claude and Claude Code', route: 'lesson-bv-1' }] }],
  [/(clone.*fork|fork.*clone)/i, { text: ['Clone downloads a copy to your computer. Fork makes your own copy on GitHub.', 'To contribute to someone else\'s project you often do both: fork it, then clone your fork.'] }],
  [/(clear.*compact|compact.*clear)/i, { text: ['/clear starts a new conversation with nothing in it. /compact keeps the conversation but squeezes it into a summary.', 'Different job: clear. Same job, running out of room: compact.'], links: [{ label: 'Lesson: Sessions and memory', route: 'lesson-bv-8' }] }],
  [/(pull request.*pull|pull.*pull request|push.*pull|pull.*push)/i, { text: ['Push sends your commits up to GitHub. Pull brings commits down. A pull request is different: it asks people to review and merge your branch.'] }],
  [/\b(cost|price|free|pay|plan do i need)\b/i, { text: ['Claude Code needs a paid Claude plan, a Claude Console account, or a supported cloud provider. The free claude.ai plan does not include it.', 'This academy is free and needs no account. Prices change, so check the official site before paying.'], links: [{ label: 'Lesson: Install and launch', route: 'lesson-bv-6' }] }],
  [/\b(stuck|confused|lost|too hard|don'?t (get|understand))\b/i, { text: ['That is a normal part of learning this. Try the smallest next step.', 'In an exercise, press "Give me a clue": the first clue is small and the third shows the solution. In a terminal, pwd and ls tell you where you are.', 'Or tell me the exact word that lost you, and I will explain it.'] }],
]
export function answer(q: string, p: Progress, route: string): Reply {
  const here = route.startsWith('lesson-') ? lessonById(route.slice(7)) : undefined
  if (/\b(what|where).*(next|now|study)|recommend|what should i (do|learn)/i.test(q)) {
    const w = weakConcepts(p)[0], n = nextStop(p)
    return { text: [w ? `"${w.concept}" has been tricky: ${w.right} right and ${w.wrong} missed so far. A quick review would help.` : 'You have no weak spots on record, so keep moving.', n ? `Your next stop is "${n.stop.title}" in ${n.region.name}.` : 'You have finished everything built so far. Go for three stars.'], links: [...(w ? [{ label: 'Review', route: 'review' }] : []), ...(n ? [{ label: n.stop.title, route: n.stop.route }] : [])] }
  }
  if (/\b(this lesson|summar|recap|the point)\b/i.test(q) && here) return { text: [here.recap, here.intro] }
  if (/\b(mistake|wrong|missed)\b/i.test(q)) { const j = p.journal.filter((x) => !x.fixed).slice(0, 3); return j.length ? { text: ['Your most recent slips, and why the answer is what it is:', ...j.map((x) => `${x.ask} ${x.explain}`)], links: [{ label: 'Review them', route: 'review' }] } : { text: ['You have no open mistakes. When you miss a question, it will appear here with the reason.'] } }
  for (const [re, r] of PAIRS) if (re.test(q)) return r
  const want = words(q), low = ` ${q.toLowerCase().replace(/[?!,"]/g, ' ').replace(/\s+/g, ' ')} `
  const terms = GLOSSARY.map((g) => { let s = 0; for (const n of [g.term, ...(g.also ?? [])].map((x) => x.toLowerCase())) if (low.includes(` ${n} `) || low.includes(` ${n}s `)) s = Math.max(s, 10 + n.length); if (!s) { const t = words(g.term); s = t.filter((x) => want.includes(x)).length / t.length * 4 } return { g, s } }).filter((x) => x.s >= 4).sort((a, b) => b.s - a.s)
  const cards = ALL_LESSONS.flatMap((l) => l.cards.map((c) => { const t = new Set(words(c.title + ' ' + c.body.join(' '))), title = words(c.title + ' ' + l.title); return { l, c, s: want.reduce((a, w) => a + (t.has(w) ? 1 : 0) + (title.includes(w) ? 1 : 0), 0) + (here === l ? .5 : 0) } })).sort((a, b) => b.s - a.s)
  if (terms.length) { const g = terms[0].g, other = terms.find((x) => x.g !== g && x.s >= 12)?.g, less = cards[0].s >= 3 ? cards[0].l : g.lesson ? lessonById(g.lesson) : undefined; return { text: [`${g.term}: ${g.plain}`, ...(g.like ? [g.like] : []), ...(other ? [`${other.term}: ${other.plain}`] : [])], links: less ? [{ label: `Lesson: ${less.title}`, route: 'lesson-' + less.id }] : undefined } }
  if (want.length && cards[0].s >= 2) return { text: [`From "${cards[0].l.title}":`, ...cards[0].c.body], links: [{ label: `Open the lesson`, route: 'lesson-' + cards[0].l.id }] }
  return { text: ['I could not find that in the course. I am a search over the lessons, not a live AI, so I only know what is written here.', 'Try a single term, such as "branch" or "permission mode". For anything else, the official docs are at code.claude.com/docs.'], ask: ['What is a repository?', 'What should I do next?'] }
}
export const starters = (route: string) => { const l = route.startsWith('lesson-') ? lessonById(route.slice(7)) : undefined; return l ? ['What is the point of this lesson?', ...[...new Set(l.cards.flatMap((c) => c.terms ?? []))].slice(0, 3).map((t) => `What is ${/^[A-Z]{2}|\.md/.test(t) ? t : t.toLowerCase()}?`)] : ['What should I do next?', 'What is the difference between Git and GitHub?', 'What is an agent?', 'Explain my mistakes'] }
