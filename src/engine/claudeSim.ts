/** A scripted stand-in for a Claude Code session, for practising the controls. No AI is involved. */
export type Mode = 'default' | 'acceptEdits' | 'plan'
export const MODES: Record<Mode, { label: string; note: string }> = {
  default: { label: 'Manual', note: 'asks before most edits and commands' },
  acceptEdits: { label: 'Accept edits', note: 'edits files without asking; still asks about most commands' },
  plan: { label: 'Plan', note: 'looks around and proposes a plan; changes nothing' },
}
export type Entry = { who: 'you' | 'claude' | 'tool' | 'note'; text: string }
export interface Ask { title: string; body: string[]; options: string[]; kind: 'edit' | 'command' | 'plan' }

export class ClaudeSim {
  mode: Mode = 'default'
  entries: Entry[] = []
  ask: Ask | null = null
  context = 8
  events: string[] = []
  edited = false
  tested = false
  hint = false
  running = true
  did(e: string) { return this.events.includes(e) }
  private say(who: Entry['who'], text: string) { this.entries.push({ who, text }) }

  cycle() {
    if (this.ask) return
    const order: Mode[] = ['default', 'acceptEdits', 'plan']
    this.mode = order[(order.indexOf(this.mode) + 1) % 3]
    this.events.push('mode:' + this.mode)
  }
  interrupt() {
    if (this.ask) { this.ask = null; this.say('note', 'You declined. Claude stopped and is waiting for you.'); this.events.push('declined') }
  }
  send(raw: string) {
    const t = raw.trim()
    if (!t || this.ask) return
    if (!this.running) { if (/^claude\s+(-c|--continue)$/.test(t)) { this.running = true; this.entries = [...this.saved]; this.events.push('continued'); this.say('note', 'Continued your most recent conversation in this folder.') } else if (/^claude\s+(-r|--resume)$/.test(t)) { this.running = true; this.entries = [...this.saved]; this.events.push('continued'); this.say('note', 'Picked the last session from the list and reopened it.') } else if (t === 'claude') { this.running = true; this.entries = []; this.context = 8; this.events.push('fresh'); this.say('note', 'A brand-new session. The earlier one is still saved. Type /exit, then claude --continue, to go back to it.') } else this.say('note', `You are back in the terminal, so "${t}" is a terminal command now. To reopen Claude Code, start with claude.`); return }
    if (t === '?') { this.hint = !this.hint; this.events.push('?'); return }
    if (t.startsWith('/')) return this.command(t.split(/\s+/)[0].toLowerCase())
    if (t.startsWith('!')) { this.say('you', t); this.say('tool', t.slice(1).trim().startsWith('ls') ? 'README.md   index.html   menu.js   styles.css' : 'Ran in the shell. The output is now part of the conversation.'); this.events.push('shell'); this.context += 1; return }
    this.say('you', t)
    this.events.push('prompt')
    if (/@[\w./-]+/.test(t)) this.events.push('mention')
    this.context = Math.min(96, this.context + 9)
    const explain = /\b(explain|what|how|why|describe|tell|summari[sz]e)\b/i.test(t) && !/\b(fix|add|change|make|update|rename)\b/i.test(t)
    this.say('tool', 'Read index.html, menu.js')
    if (explain) { this.events.push('explained'); this.say('claude', 'This is a small site. index.html holds the page, styles.css the look, and menu.js opens the menu. I only read files, so nothing changed.'); return }
    if (/\b(test|check|verify|run)\b/i.test(t) && this.edited) return this.runTests()
    if (this.mode === 'plan') {
      this.say('claude', 'Here is my plan:\n1. Change the id in menu.js so it matches index.html\n2. Leave index.html and styles.css alone\n3. Run the menu test')
      this.ask = { kind: 'plan', title: 'Go ahead with this plan?', body: ['Nothing has been changed yet.'], options: ['Yes, start the work', 'No, keep planning'] }
      this.events.push('planned')
      return
    }
    this.proposeEdit()
  }
  private proposeEdit() {
    if (this.edited) { this.say('claude', 'That fix is already in place. Ask me to run the test if you want proof.'); return }
    if (this.mode === 'acceptEdits') { this.edited = true; this.events.push('auto-edit'); this.say('tool', 'Edited menu.js without asking, because you are in Accept edits mode'); this.say('claude', 'I updated the id in menu.js. Ask me to run the test and I can check it works.'); return }
    this.ask = { kind: 'edit', title: 'Make this edit to menu.js?', body: ['- const button = find("menu-btn")', '+ const button = find("menu-button")'], options: ['Yes', 'Yes, and allow edits for this session', 'No, tell Claude what to do differently'] }
  }
  private runTests() { this.ask = { kind: 'command', title: 'Run this command?', body: ['npm test'], options: ['Yes', 'No'] } }
  answer(i: number) {
    const a = this.ask
    if (!a) return
    this.ask = null
    if (i === a.options.length - 1) { this.events.push(a.kind === 'plan' ? 'plan-rejected' : 'declined'); this.say('claude', a.kind === 'plan' ? 'Still in plan mode. What should I change about the plan?' : 'Understood, I did not do that. What would you like instead?'); return }
    if (a.kind === 'plan') { this.events.push('plan-approved'); this.mode = 'default'; this.proposeEdit(); return }
    if (a.kind === 'edit') { this.edited = true; this.events.push('approved'); if (i === 1) { this.mode = 'acceptEdits'; this.events.push('mode:acceptEdits') } this.say('tool', 'Edited menu.js (1 line)'); this.say('claude', 'Done. The menu button id now matches the page. Want me to run the test?'); return }
    this.tested = true; this.events.push('tested'); this.say('tool', 'npm test   ✓ menu opens   ✓ menu closes'); this.say('claude', 'Both tests pass, so the menu opens and closes again.')
  }
  private saved: Entry[] = []
  private command(c: string) {
    this.events.push(c)
    const note = (s: string) => this.say('note', s)
    switch (c) {
      case '/help': return note('/help  show commands\n/clear  start a new conversation with empty context\n/compact  summarise the conversation to free space\n/context  see how full the context is\n/rewind  go back to an earlier point\n/exit  leave Claude Code')
      case '/clear': case '/new': case '/reset': this.events.push('/clear'); this.saved = this.entries; this.entries = []; this.context = 8; return note('New conversation. Your files have not changed; Claude just starts with an empty memory of the chat.')
      case '/compact': this.context = Math.max(12, Math.round(this.context * 0.35)); return note('Conversation summarised. The important points stay, the word-for-word detail goes.')
      case '/context': return note(`Context is about ${this.context}% full (practice figure).`)
      case '/rewind': case '/undo': case '/checkpoint':
        this.events.push('/rewind')
        if (this.edited) { this.edited = false; this.tested = false; this.events.push('rewound'); return note('Restored code and conversation to before the edit to menu.js.') }
        return note('Nothing to rewind yet. Checkpoints are made as you send prompts.')
      case '/exit': case '/quit': this.events.push('/exit'); this.saved = [...this.entries]; this.running = false; return note('You left Claude Code. This is the ordinary terminal again. Your conversation is saved.')
      default: return note(`${c} is not part of this practice session. Try /help.`)
    }
  }
}
