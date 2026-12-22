/**
 * Rule-based prompt checker. It looks for signals a good prompt usually contains and shows
 * the learner exactly which words it matched. It is not an AI and does not claim to be.
 */
export type CriterionId = 'clarity' | 'context' | 'specific' | 'limits' | 'outcome' | 'proof'
export const CRITERIA: { id: CriterionId; name: string; ask: string }[] = [
  { id: 'clarity', name: 'Clarity', ask: 'Is there one clear request, in full sentences?' },
  { id: 'context', name: 'Context', ask: 'Do you say what is happening now, or why it matters?' },
  { id: 'specific', name: 'Specifics', ask: 'Do you name the file, button, page or error?' },
  { id: 'limits', name: 'Limits', ask: 'Do you say what must not change?' },
  { id: 'outcome', name: 'Outcome', ask: 'Do you say what "done" looks like?' },
  { id: 'proof', name: 'Proof', ask: 'Do you ask Claude to check its work?' },
]
export interface PromptSpec { context: RegExp[]; specific: RegExp[]; outcome: RegExp[]; sample: string }
export interface Mark { id: CriterionId; score: 0 | 0.5 | 1; evidence: string[]; tip: string }
export interface PromptResult { marks: Mark[]; total: number; words: number; copied: boolean }

const VERB = /\b(fix|add|create|build|make|change|update|find|explain|investigate|write|refactor|rename|remove|move|show|look|check|help|describe|summari[sz]e|read|trace|tell|walk|figure|repair|implement|replace|convert)\b/i
const LIMIT = /\b(don['’]?t|do not|without (?:chang|touch|break|add|edit|modif|install)\w*|only (?:change|edit|touch|modify|update|the|in|this)|keep\b[^.]{3,}|avoid|leave\b[^.]{3,}|no new \w+|must not|shouldn['’]?t|nothing else|no (?:edits|changes|code changes)|before (?:chang|edit)\w*)/i
const OUTCOME = /\b(should|so that|expected?|instead of|result|must|when (?:i|you|someone|a user|the user)|done when|want)\b/i
const PROOF = /\b(tests?|verify|double[- ]check|check (?:that|it|your|the)|confirm|run (?:the|it|npm)|prove|screenshot|show me (?:that|the)|make sure|try it)\b/i

const words = (s: string) => s.toLowerCase().match(/[a-z0-9'’.#-]+/g) ?? []

export function scorePrompt(text: string, spec: PromptSpec): PromptResult {
  const w = words(text), uniq = new Set(w)
  const hits = (list: RegExp[]) => list.map((r) => text.match(r)?.[0]).filter((x): x is string => !!x)
  const level = (n: number, full: number): 0 | 0.5 | 1 => (n >= full ? 1 : n > 0 ? 0.5 : 0)
  // Keyword lists are not prompts: ask for joining words and little repetition.
  const joined = w.filter((x) => /^(the|a|an|is|are|it|to|when|and|that|in|on|of|for|my|but|so|with|this|i|not|does|do)$/.test(x)).length
  const prose = w.length >= 8 && joined / w.length > 0.15 && uniq.size / w.length > 0.45
  const verb = text.match(VERB)?.[0]
  const ctx = hits(spec.context), sp = hits(spec.specific), out = hits(spec.outcome)
  const gen = text.match(OUTCOME)?.[0], lim = text.match(LIMIT)?.[0], pr = text.match(PROOF)?.[0]
  const clar = !prose || !verb ? 0 : w.length >= 15 && w.length <= 220 ? 1 : 0.5
  const m = (id: CriterionId, score: 0 | 0.5 | 1, evidence: (string | undefined)[], tip: string): Mark => ({ id, score: prose || id === 'clarity' ? score : (Math.min(score, 0.5) as 0 | 0.5), evidence: evidence.filter((x): x is string => !!x), tip })
  const marks = [
    m('clarity', clar, [verb], !verb ? 'Start with an action: fix, add, explain, find…' : !prose ? 'Write full sentences, as if to a new colleague. A list of keywords leaves Claude guessing.' : w.length > 220 ? 'This is long. Cut it to the one task that matters.' : 'Add a little more detail so nobody has to guess.'),
    m('context', level(ctx.length, Math.min(2, spec.context.length)), ctx, 'Describe what happens now, or who is affected. Claude cannot see what you saw.'),
    m('specific', level(sp.length, 1), sp, 'Name the exact file, element or error from the briefing.'),
    m('limits', lim ? 1 : 0, [lim], 'Add a boundary, such as "only change the menu" or "do not add new libraries".'),
    m('outcome', out.length ? (gen ? 1 : 0.5) : gen ? 0.5 : 0, [gen, ...out], 'Say what someone will see when it works: "clicking it should open the menu".'),
    m('proof', pr ? 1 : 0, [pr], 'Ask for evidence: "run the tests and show me the result".'),
  ]
  const sample = new Set(words(spec.sample))
  const shared = [...uniq].filter((x) => sample.has(x)).length
  const copied = uniq.size > 12 && shared / new Set([...uniq, ...sample]).size > 0.8
  return { marks, total: Math.round((marks.reduce((a, b) => a + b.score, 0) / 6) * 100), words: w.length, copied }
}
