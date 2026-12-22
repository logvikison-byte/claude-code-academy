import type { PromptSpec } from '../engine/prompt'
import type { AppTest } from '../engine/runner'
/**
 * Feature Builder: two small apps that grow one request at a time.
 * Claude's side is scripted, but each version is a complete page that really runs and is really tested.
 */
export type Version = 'good' | 'weak' | 'slip'
export interface Feature {
  id: string; title: string; who: string; facts: string[]; spec: PromptSpec; tests: AppTest[]
  /** What goes wrong when the request was vague. */ weak: string
  /** Even with a clear request, Claude's first try can miss something. */ slip?: { why: string; tell: RegExp; nudge: string }
  done: string
}
export interface Kit { id: string; title: string; learn: string; story: string; xp: number; build: (v: Partial<Record<string, Version>>) => string; base: AppTest[]; features: Feature[]; own?: boolean; recap: string }

const STYLE = `    body { font-family: Georgia, serif; background: #fdf3e3; color: #3b2a1d; padding: 20px; }
    input, select, button { font: inherit; padding: 8px 10px; margin: 4px 0; }
    button { background: #a0522d; color: white; border: 0; border-radius: 8px; }`
const page = (title: string, style: string, body: string, script: string) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
${STYLE}${style}
  </style>
</head>
<body>
  <h1>${title}</h1>
${body}
  <script>
${script}
  </script>
</body>
</html>
`

/* ---------- Market calculator ---------- */
const calculator: Kit['build'] = (v) => page('Market calculator', '', `  <input id="first" type="number" aria-label="First number">
  <select id="sign" aria-label="Sum">
    <option>+</option>
${v.times === 'weak' ? '' : '    <option>-</option>\n'}${v.times ? '    <option>×</option>\n    <option>÷</option>\n' : ''}  </select>
  <input id="second" type="number" aria-label="Second number">
  <button id="go">Work it out</button>
  <p id="answer"></p>
${v.past ? '  <h2>Last answers</h2>\n  <ol id="past"></ol>\n' : ''}`.replace(/\n$/, ''), `    function work(a, sign, b) {
${v.zero === 'slip' ? '      if (b === 0) return "You cannot divide by zero"\n' : v.zero === 'good' ? '      if (sign === "÷" && b === 0) return "You cannot divide by zero"\n' : v.zero === 'weak' ? '      if (sign === "÷" && b === 0) return "Error"\n' : ''}      if (sign === "+") return a + b
${v.times === 'weak' ? '' : '      if (sign === "-") return a - b\n'}${v.times ? '      if (sign === "×") return a * b\n      if (sign === "÷") return a / b\n' : ''}    }

    const box = (id) => document.getElementById(id)
${v.past ? '    const answers = []\n' : ''}    box("go").onclick = () => {
      const a = Number(box("first").value)
      const b = Number(box("second").value)
      const sign = box("sign").value
      const result = work(a, sign, b)
      box("answer").textContent = result
${v.past === 'good' ? `      answers.unshift(a + " " + sign + " " + b + " = " + result)
      box("past").innerHTML = ""
      for (const line of answers.slice(0, 3)) {
        const row = document.createElement("li")
        row.textContent = line
        box("past").append(row)
      }
` : v.past === 'weak' ? `      const row = document.createElement("li")
      row.textContent = a + " " + sign + " " + b + " = " + result
      box("past").append(row)
` : ''}    }`)
const sum = (a: string, sign: string, b: string) => `type("#first", "${a}"); type("#sign", "${sign}"); type("#second", "${b}"); press("#go");`
const says = (a: string, sign: string, b: string, out: string): AppTest => ({ name: `${a} ${sign} ${b} shows ${out}`, code: `${sum(a, sign, b)} expect(text("#answer")).toBe("${out}")` })

/* ---------- Task list ---------- */
const tasks: Kit['build'] = (v) => page('Task list', v.tick ? '\n    .done { text-decoration: line-through; opacity: .6; }' : '', `  <input id="new" aria-label="New task" placeholder="Water the beans">
  <button id="add">Add</button>
  <ul id="list"></ul>
${v.count ? '  <p id="left"></p>\n' : ''}${v.clear ? '  <button id="clear">Clear done</button>\n' : ''}`.replace(/\n$/, ''), `    const box = (id) => document.getElementById(id)
    let tasks = []

    function draw() {
      box("list").innerHTML = ""
      for (const task of tasks) {
        const row = document.createElement("li")
${v.tick === 'good' ? `        const label = document.createElement("label")
        const tick = document.createElement("input")
        tick.type = "checkbox"
        tick.checked = task.done
        row.classList.toggle("done", task.done)
        tick.onchange = () => {
          task.done = tick.checked
          row.classList.toggle("done", task.done)
${v.count === 'good' ? '          countLeft()\n' : ''}        }
        label.append(tick, " " + task.text)
        row.append(label)
` : v.tick === 'weak' ? `        const tick = document.createElement("input")
        tick.type = "checkbox"
        tick.onchange = () => {
          tasks = tasks.filter((t) => t !== task)
          draw()
        }
        row.append(tick, " " + task.text)
` : '        row.textContent = task.text\n'}        box("list").append(row)
      }
${v.count ? '      countLeft()\n' : ''}    }
${v.count ? `
    function countLeft() {
      const left = tasks.filter((t) => ${v.count === 'weak' ? 'true' : '!t.done'}).length
      box("left").textContent = left + " left"
    }
` : ''}
    box("add").onclick = () => {
${v.empty === 'good' ? '      const text = box("new").value.trim()\n      if (text === "") return\n' : v.empty === 'weak' ? '      const text = box("new").value\n      if (text === "") return\n' : '      const text = box("new").value\n'}      tasks.push({ text: text, done: false })
      box("new").value = ""
      draw()
    }
${v.clear ? `
    box("clear").onclick = () => {
      tasks = ${v.clear === 'good' ? 'tasks.filter((t) => !t.done)' : '[]'}
      draw()
    }
` : ''}${v.count ? '    countLeft()\n' : ''}`.replace(/\n$/, ''))
const add = (...names: string[]) => names.map((n) => `type("#new", "${n}"); press("#add");`).join(' ')
const TICK = 'const tick = (n) => press(all("#list input[type=checkbox]")[n]);'

export const KITS: Kit[] = [
  {
    id: 'project-calc', title: 'Market calculator', learn: 'Three features, one at a time', xp: 70, build: calculator,
    story: 'Rosa sells jam at the market and uses this tiny calculator. She has three wishes. Turn each one into a clear request, check what Claude made, and only keep what works.',
    base: [says('6', '+', '4', '10'), says('9', '-', '2', '7')],
    features: [
      { id: 'times', title: 'Multiply and divide', who: '"I sell 6 jars at 4 each. I have to add 4 six times!"',
        facts: ['It can only add and take away', 'Rosa wants × and ÷ in the same list', '6 × 4 should show 24', 'Adding and taking away must keep working'],
        spec: { context: [/only (add|do|has|can)|can(no|')t|cannot|now|currently|at the moment|rosa|market|jars?|six times|over and over/i, /calculator|sells?|jam|sums?|app|numbers?/i], specific: [/×|÷|multipl|divi|times/i], outcome: [/24|both|same list|choose|pick|show|answer|result/i], sample: 'Rosa\'s calculator can only add and take away right now. Add × and ÷ to the same list, so that 6 × 4 should show 24. Keep + and - working as they do now, and don\'t change how the page looks. Test all four signs and show me the results.' },
        tests: [says('6', '×', '4', '24'), says('9', '÷', '3', '3')],
        weak: 'Your request did not protect what was there. × and ÷ work, but taking away has disappeared from the list.', done: 'Two new signs, and the old ones still work.' },
      { id: 'zero', title: 'Dividing by zero', who: '"I pressed 5 ÷ 0 by mistake and it said Infinity. My customers laughed."',
        facts: ['5 ÷ 0 shows "Infinity"', 'It should say "You cannot divide by zero"', 'All other sums stay the same'],
        spec: { context: [/infinity|shows?|says?|mistake|confus|now/i, /rosa|customers?|calculator|press|someone|when|sum/i], specific: [/zero|÷ ?0|\/ ?0|by 0/i], outcome: [/cannot divide|can['’]?t divide|message|say|show/i], sample: 'When Rosa works out 5 ÷ 0, the calculator shows "Infinity". It should say "You cannot divide by zero" instead. Do not change any other sums. Test 5 ÷ 0, and also check that ordinary sums still work.' },
        tests: [says('5', '÷', '0', 'You cannot divide by zero'), says('5', '+', '0', '5')],
        weak: 'You never said which words you wanted, so Claude picked "Error". That tells Rosa nothing.',
        slip: { why: 'Your request was clear. Claude still missed something: it checks for a zero in every sum, so 5 + 0 is refused too. This is why you test.', tell: /\+ ?0|5 ?\+|add|plus|only (when |for |if )?(you |i |we )?(divi|÷)|other (sums|signs)|÷ ?only|not (when )?divid|every (sum|sign)|all (the )?(sums|signs)/i, nudge: 'Look at the red test. Which sum went wrong, and should the message appear there?' },
        done: 'The message appears for ÷ 0 and nowhere else.' },
      { id: 'past', title: 'The last answers', who: '"I forget what I just worked out. Could it remember a few?"',
        facts: ['Show earlier answers in a list under the calculator', 'Only the last three', 'Newest at the top', 'Written like 6 × 4 = 24'],
        spec: { context: [/forget|remember|lost|disappear|only (shows|the)|now|gone|earlier|previous/i, /rosa|calculator|answers?|sums?/i], specific: [/three|3|list|under|below/i], outcome: [/newest|latest|recent|top|first|last three|like/i], sample: 'Rosa forgets what she just worked out, because the calculator only shows one answer. Add a list under it with the last three answers, newest at the top, written like 6 × 4 = 24. It should drop the oldest one after three. Do not change how the sums work. Try five sums in a row and show me the list.' },
        tests: [
          { name: 'the newest answer is at the top', code: `${sum('6', '×', '4')} ${sum('1', '+', '1')} expect(all("#past li")[0].textContent).toBe("1 + 1 = 2")` },
          { name: 'only three answers are kept', code: `for (let i = 0; i < 5; i++) { ${sum('2', '+', '2')} } expect(all("#past li").length).toBe(3)` } ],
        weak: 'Your request left out how many and in what order, so the list grows forever with the oldest at the top.', done: 'Three answers, newest first.' },
    ],
    recap: 'Three small requests, each one tested before the next. That is how features are really built: small, checked, then on to the next.',
  },
  {
    id: 'project-tasks', title: 'Your own task list', learn: 'Final project: build, test, make it yours', xp: 120, build: tasks, own: true,
    story: 'The final project of this region. A task list that can only add tasks becomes a useful app in four steps. Then you open the code, make it your own, and take it home.',
    base: [{ name: 'a new task appears in the list', code: `${add('Water the beans')} expect(all("#list li").length).toBe(1); expect(text("#list")).toBe("Water the beans")` }],
    features: [
      { id: 'tick', title: 'Tick off a task', who: 'You want to see what you have finished.',
        facts: ['Each task needs a checkbox', 'A ticked task is crossed out', 'It stays in the list', 'You can untick it again'],
        spec: { context: [/can only|only (add|lets)|no way|can(no|')t|cannot|now|right now|at the moment|finished|see what/i, /tasks?|list|app/i], specific: [/checkbox|tick|check (it|them|off)/i], outcome: [/crossed|cross|strike|line through|stay|remain|untick/i], sample: 'My task list can only add tasks, so I cannot see what I have finished. Give each task a checkbox. A ticked task should be crossed out and stay in the list, and unticking brings it back. Do not change how adding works. Test it with two tasks and tell me what you saw.' },
        tests: [
          { name: 'a ticked task is crossed out and stays', code: `${TICK} ${add('Beans', 'Peas')} tick(0); expect(all("#list li").length).toBe(2); expect(getComputedStyle(all("#list li")[0]).textDecorationLine).toBe("line-through")` },
          { name: 'unticking brings it back', code: `${TICK} ${add('Beans')} tick(0); tick(0); expect(all("#list li").length).toBe(1); expect(getComputedStyle(all("#list li")[0]).textDecorationLine).toBe("none")` } ],
        weak: 'You did not say what a tick should do, so Claude guessed: ticked tasks vanish at once.', done: 'Ticked tasks are crossed out and stay where they are.' },
      { id: 'empty', title: 'No empty tasks', who: 'Pressing Add by accident creates a blank line.',
        facts: ['Pressing Add with nothing typed adds a blank task', 'Only spaces should not count either', 'Nothing should happen in that case'],
        spec: { context: [/blank|empty|accident|nothing typed|without typing|mistake|now/i, /tasks?|add|list|press/i], specific: [/add( button)?|input|box|spaces?/i], outcome: [/spaces?|nothing (should )?happens?|ignore|not (be )?added|no (new|blank) (task|line)/i], sample: 'If I press Add with nothing typed, my list gets a blank task. When the box is empty or holds only spaces, nothing should happen. Do not change anything else. Test it with an empty box, with three spaces, and with a normal task.' },
        tests: [
          { name: 'an empty box adds nothing', code: `press("#add"); expect(all("#list li").length).toBe(0)` },
          { name: 'only spaces adds nothing', code: `${add('   ')} expect(all("#list li").length).toBe(0)` } ],
        weak: 'An empty box is handled, but nobody mentioned spaces. Three spaces still make a blank task.', done: 'Blank tasks are gone.' },
      { id: 'count', title: 'How many are left?', who: 'You want a number to look forward to: "2 left".',
        facts: ['Show "2 left" under the list', 'Count only tasks that are not ticked', 'It should always be up to date'],
        spec: { context: [/can(no|')t (see|tell)|cannot|don['’]?t know|know how|want to see|now|hard to|no way|motivat/i, /tasks?|list|app/i], specific: [/left|count|number|how many/i], outcome: [/not (ticked|done|finished)|unticked|unfinished|open tasks|remaining|up to date|update|change/i], sample: 'I cannot see how much I still have to do in my task list. Show a line under the list such as "2 left" that counts only the tasks that are not ticked. It should update whenever I add, tick or untick a task. Do not change the rest. Test all three and show me the results.' },
        tests: [
          { name: 'two new tasks show 2 left', code: `${add('Beans', 'Peas')} expect(text("#left")).toBe("2 left")` },
          { name: 'ticking one shows 1 left', code: `${TICK} ${add('Beans', 'Peas')} tick(0); expect(text("#left")).toBe("1 left")` } ],
        weak: 'The request did not say which tasks to count, so it counts all of them, finished or not.',
        slip: { why: 'A clear request, and still a gap: the number is right after adding, but it does not move when you tick a task.', tell: /\btick|check(ed|box|ing)\b|cross|finish|done|complet/i, nudge: 'Look at the red test. What did it do just before the number was wrong?' },
        done: 'The number follows every tick.' },
      { id: 'clear', title: 'Clear done', who: 'Finished tasks pile up.',
        facts: ['A "Clear done" button under the list', 'It removes ticked tasks only', 'The others must stay'],
        spec: { context: [/pile|too many|finished|full|long|clutter|now/i, /tasks?|list|app/i], specific: [/clear done|button/i], outcome: [/only (the )?(ticked|finished|done|completed)|ticked|stay|remain|keep/i], sample: 'Finished tasks pile up in my list. Add a "Clear done" button under the list that should remove only the ticked tasks. The others must stay. Do not change anything else. Test it with one ticked and one unticked task and tell me what is left.' },
        tests: [{ name: 'only ticked tasks are removed', code: `${TICK} ${add('Beans', 'Peas')} tick(0); press("#clear"); expect(all("#list li").length).toBe(1); expect(text("#list")).toBe("Peas")` }],
        weak: 'The button clears everything, finished or not. One careful sentence would have saved your list.', done: 'The finished ones go. The rest stay.' },
    ],
    recap: 'You asked, reviewed, tested and changed real code without breaking it. That is the everyday loop of building with Claude Code.',
  },
]
export const kitById = (id: string) => KITS.find((k) => k.id === id)
/** Every test that should pass once the first n features are in. */
export const testsUpTo = (k: Kit, n: number) => [...k.base, ...k.features.slice(0, n).flatMap((f) => f.tests)]
export const versionsUpTo = (k: Kit, n: number): Partial<Record<string, Version>> => Object.fromEntries(k.features.slice(0, n).map((f) => [f.id, 'good']))
/** The two things that make the final app the learner's own. */
export const OWN: { name: string; how: string; test: (d: Document) => boolean }[] = [
  { name: 'Your own title', how: 'Change the words between <h1> and </h1>.', test: (d) => { const t = d.querySelector('h1')?.textContent?.trim() ?? ''; return t.length > 1 && t !== 'Task list' } },
  { name: 'Your own colours', how: 'In the <style> part, change background: #fdf3e3 or the button colour #a0522d.', test: (d) => { const s = [...d.querySelectorAll('style')].map((x) => x.textContent).join(); return /background/.test(s) && !(s.includes('#fdf3e3') && s.includes('#a0522d')) } },
]
