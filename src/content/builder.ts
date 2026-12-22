import type { Lesson } from './types'

const D = 'https://code.claude.com/docs/en/'
const doc = (label: string, page: string) => ({ label, url: D + page })

/** Region 4, Project Builder. Facts checked against the official docs in December 2026. */
export const BUILDER_LESSONS: Lesson[] = [
  {
    id: 'pl-1', title: 'Reading a project you did not write', minutes: 6,
    intro: 'Nobody reads a whole project. You follow one thread.',
    cards: [
      { title: 'Start with three files', body: ['README tells people what the project is. package.json (in JavaScript projects) lists its commands. The start command tells you the first file, called the entry point.', 'From there you follow the calls that matter to your question, and ignore the rest.'], visual: 'project-map', terms: ['Entry point', 'package.json', 'README'] },
      { title: 'Let Claude guide, then check', body: ['Claude Code is good at this. Start broad: "give me an overview of this codebase". Then narrow down: "find the files that handle fines", "trace what happens at checkout".', 'Ask for file names and lines. Then you can open them and see for yourself.'], terms: ['Codebase'] },
    ],
    exercises: [
      { id: 'pl-1-a', type: 'terminal', concept: 'Exploring a project', ask: 'You are in the folder of an unknown project. Find its first file.', setup: (s) => { s.write('~/bakery-app/README.md', '# Bakery app\n\nTakes orders for bread.\nStart it: npm start\n'); s.write('~/bakery-app/package.json', '{\n  "name": "bakery-app",\n  "scripts": {\n    "start": "node src/orders.js"\n  }\n}\n'); s.write('~/bakery-app/src/orders.js', '// Orders arrive here\nconst ovens = 2\n'); s.write('~/bakery-app/src/prices.js', 'const loaf = 3\n'); s.run('cd bakery-app'); s.ran = [] },
        goals: [{ text: 'See what is in the folder', check: (s) => s.ran.some((r) => !r.code && /^(ls|tree)/.test(r.cmd)) }, { text: 'Read package.json', check: (s) => s.ran.some((r) => !r.code && /^(cat|head|grep).*package\.json/.test(r.cmd)) }, { text: 'Read the file that npm start runs', check: (s) => s.ran.some((r) => !r.code && /^(cat|head)\b.*orders\.js/.test(r.cmd) || !r.code && /^cat orders\.js/.test(r.cmd)) }],
        hints: ['ls shows the files, cat prints one.', 'cat package.json, then look at the line "start".', 'ls, then cat package.json, then cat src/orders.js'], explain: 'package.json said that npm start runs src/orders.js, so that is the entry point.' },
      { id: 'pl-1-b', type: 'match', concept: 'What project files are for', ask: 'Which file answers which question?', pairs: [['What is this project?', 'README.md'], ['Which commands does it have?', 'package.json'], ['What should Claude know here?', 'CLAUDE.md'], ['What is it supposed to do, exactly?', 'The tests']], hints: ['One is written for newcomers.', 'Commands live in package.json. Notes for Claude live in CLAUDE.md.', 'Project: README. Commands: package.json. Claude: CLAUDE.md. Exact behaviour: tests.'], explain: 'Tests are a surprisingly good description: each one is an example of what should happen.' },
      { id: 'pl-1-c', type: 'choice', concept: 'Asking about code', ask: 'You want to know how a shop calculates postage. Which question gives you an answer you can check?', options: [
        { text: '"Trace how postage is calculated, from checkout to the final number. Name each file and line. Do not change anything."', right: true, why: 'A clear question, evidence you can open, and no surprise edits.' },
        { text: '"Is the postage code good?"', why: 'Good for what? You will get an opinion, not a map.' },
        { text: '"Read every file and tell me everything."', why: 'That buries the answer and fills up the context.' } ],
        hints: ['You want to be able to check it.', 'Files and lines are evidence.', 'The one that asks for each file and line.'], explain: 'Asking for files and lines turns an explanation into something you can verify in a minute.' },
    ],
    docs: [doc('Common workflows', 'common-workflows'), doc('Memory and CLAUDE.md', 'memory')],
    recap: 'README, commands, entry point, then follow one thread. Ask for files and lines so you can check.',
  },
  {
    id: 'pl-2', title: 'When code breaks', minutes: 6,
    intro: 'An error message is not a scolding. It is a clue with an address on it.',
    cards: [
      { title: 'What, and where', body: ['Most errors tell you two things: what went wrong, and the file and line where the program stopped.', 'Below that there may be a list of calls, called a stack trace. It shows how the program got there.'], visual: 'error-parts', terms: ['Error', 'Stack trace'] },
      { title: 'Repeat it, then trace it', body: ['First make it happen again. If you can repeat a bug, you can prove that it is fixed.', 'Then walk backwards. The line that crashes is where the program fell over. The cause can be earlier. When there is no error at all, print values along the way and look for the first one that surprises you.'], terms: ['Bug', 'Root cause'] },
    ],
    exercises: [
      { id: 'pl-2-a', type: 'fill', concept: 'Reading an error', ask: 'The message says: ReferenceError: prise is not defined, at shop.js:12:9. Fill in the report.', template: 'The program does not know the name ___ . It stopped in the file ___ on line ___ .', blanks: [{ accept: ['prise'], label: 'Unknown name' }, { accept: ['shop.js'], label: 'File' }, { accept: ['12'], label: 'Line' }], hints: ['Read it slowly: name first, then address.', 'The address is written file:line:position.', 'prise, shop.js, 12'], explain: 'The last number, 9, is the position in the line. You will rarely need it.' },
      { id: 'pl-2-b', type: 'order', concept: 'Debugging steps', ask: 'Put a calm bug hunt in order.', items: ['Make the problem happen again', 'Read what went wrong and where', 'Walk back to the cause', 'Fix the cause', 'Run it again and check the rest still works'], hints: ['You cannot prove a fix for something you cannot repeat.', 'Reading comes before fixing.', 'Repeat, read, walk back, fix, run again.'], explain: 'Skipping the first step is the most common mistake: then you never know whether the fix worked.' },
      { id: 'pl-2-c', type: 'choice', concept: 'Reporting a bug to Claude', ask: 'npm test fails. Which message helps Claude most?', options: [
        { text: '"npm test fails with: prise is not defined, shop.js line 12. Find the cause, fix it, and run the tests again."', right: true, why: 'The command, the exact error, and a way to know when it is done.' },
        { text: '"The tests are red, please make them green."', why: 'The quickest way to green is to change the test. Ask for the cause instead.' },
        { text: '"Something is wrong with the shop, I think it was working yesterday."', why: 'It is a start, but Claude has to find everything out again.' } ],
        hints: ['What would you want to know?', 'The command and the exact words.', 'The one that quotes the error.'], explain: 'The docs suggest the same: tell Claude the command that shows the problem, and share the error.' },
    ],
    docs: [doc('Common workflows: fix bugs', 'common-workflows'), doc('Best practices', 'best-practices')],
    recap: 'Repeat it, read what and where, walk back to the cause, fix, run again.',
  },
  {
    id: 'pl-3', title: 'Small steps, green tests', minutes: 5,
    intro: 'How to change working code without holding your breath.',
    cards: [
      { title: 'A test is an example with an alarm', body: ['A test says: with this input, I expect this result. Green means it matched, red means it did not.', 'Claude tends to stop when the work looks done. A test gives it something to check against, and gives you evidence.'], visual: 'green-loop', terms: ['Test', 'Regression'] },
      { title: 'Two kinds of change', body: ['A feature changes what a program does. Refactoring changes how the code is written, while everything it does stays the same.', 'Do not mix them. If tests go red during refactoring, the change was not as harmless as it looked.'], terms: ['Refactoring', 'Feature'] },
    ],
    exercises: [
      { id: 'pl-3-a', type: 'sort', concept: 'Refactoring or feature', ask: 'Does it change what the program does?', buckets: ['Refactoring', 'New behaviour'], items: [{ text: 'Give a variable a clearer name', in: 0 }, { text: 'Add a dark theme', in: 1 }, { text: 'Move repeated lines into one function', in: 0 }, { text: 'Round prices to whole numbers', in: 1 }], hints: ['Imagine using the app before and after.', 'Would you notice? Then it is new behaviour.', 'Names and moved lines are refactoring. A theme and rounding can be seen.'], explain: 'Rounding prices looks like tidying up, yet customers would pay something else. That is behaviour.' },
      { id: 'pl-3-b', type: 'choice', concept: 'Trusting green tests', ask: 'Claude says: "All tests pass now." The list of changed files shows only cart.test.js. What does that mean?', options: [
        { text: 'The test was changed, not the code. The bug is probably still there.', right: true, why: 'Nothing in the program itself changed, so it behaves as before.' },
        { text: 'Good, green means finished.', why: 'Green means the tests match the code. Here the test was bent to match.' },
        { text: 'The tests were wrong all along.', why: 'It happens, but someone must explain why. Ask before you accept it.' } ],
        hints: ['Which file changed?', 'cart.test.js is a test, not the cart.', 'If only the test changed, the program did not.'], explain: 'Always look at which files changed. It takes two seconds and catches the most common shortcut.' },
      { id: 'pl-3-c', type: 'order', concept: 'Building a feature safely', ask: 'Order the steps for adding one feature.', items: ['Run the tests: all green before you start', 'Ask for one small feature', 'Read the change', 'Run the old and new tests', 'Save a version with Git'], hints: ['Know where you stand before you move.', 'Read before you test, save at the end.', 'Tests, ask, read, tests again, save.'], explain: 'Starting green matters. Otherwise you cannot tell which red light is yours.' },
    ],
    docs: [doc('Best practices', 'best-practices'), doc('Common workflows: tests and refactoring', 'common-workflows')],
    recap: 'One small change at a time, with green tests before and after. Then save.',
  },
]
