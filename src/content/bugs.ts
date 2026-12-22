import type { PromptSpec } from '../engine/prompt'
import type { Evidence, Near } from './detective'
/** Bug Hunter: small programs that really run. The tests really pass or fail. */
export interface Spot { ask: string; answer: Evidence; near: Near[]; explain: string }
export interface Offer { id: string; title: string; edits: [file: string, from: string, to: string][]; good?: boolean; why: string }
export interface Bug { id: string; title: string; learn: string; story: string; files: Record<string, string>; print?: { file: string; after: string; code: string; label: string }; spots: Spot[]; hints: [string, string, string]; facts: string[]; spec: PromptSpec; offers: Offer[]; extra?: string; recap: string }

const check = (name: string, code: string) => `test("${name}", () => {\n  ${code}\n})\n`
export const BUGS: Bug[] = [
  {
    id: 'bug-1', title: 'The bill that never came', learn: 'Reading an error message', story: 'The restaurant\'s till crashes whenever someone asks for the bill. The tests crash too, which is good news: you can repeat the problem whenever you like.',
    files: {
      'bill.js': '// Adds up a restaurant bill\nfunction billTotal(dishes) {\n  let total = 0\n  for (const dish of dishes) {\n    total = total + dish.price\n  }\n  return totl\n}\n',
      'bill.test.js': check('adds up two dishes', 'expect(billTotal([{ price: 7 }, { price: 5 }])).toBe(12)') + '\n' + check('an empty table pays nothing', 'expect(billTotal([])).toBe(0)'),
    },
    spots: [{ ask: 'The error names something that does not exist. Press the line where it is used.', answer: { file: 'bill.js', has: 'return totl' }, near: [{ file: 'bill.js', has: 'let total', why: 'This name is spelled correctly. Compare it with the name in the error, letter by letter.' }], explain: 'The computer is literal. total exists, totl does not, so it stops.' }],
    hints: ['An error has two useful parts: what went wrong, and where.', 'Read the name in the error letter by letter.', 'The last line of the function says totl instead of total.'],
    facts: ['npm test fails with: totl is not defined', 'It points to bill.js, line 7', 'The variable is called total everywhere else'],
    spec: { context: [/crash|fail|error|not defined|broken|stops?/i, /test|bill|when|till|customer|running/i], specific: [/bill\.js|totl|line 7|billTotal/i], outcome: [/total|pass|add|12|right|correct/i], sample: 'npm test fails with "totl is not defined" at bill.js line 7. The variable is called total everywhere else, so this looks like a typo. Fix it so that billTotal should return the total. Only change that line. Then run the tests and show me the output.' },
    offers: [
      { id: 'make', title: 'Create the missing variable', edits: [['bill.js', '  return totl', '  let totl = 0\n  return totl']], why: 'The error is gone, but the bill is always 0. Making an error disappear is not the same as fixing the cause.' },
      { id: 'fix', title: 'Correct the spelling', edits: [['bill.js', 'return totl', 'return total']], good: true, why: 'One word, at the cause.' },
    ],
    recap: 'Run it, read what went wrong and where, look at that line. Many errors are exactly what they say.',
  },
  {
    id: 'bug-2', title: 'Soup for nobody', learn: 'The crash is not always the cause', story: 'Guests can order on a tablet now. Some orders crash. The place where a program falls over is often not the place where it tripped.',
    files: {
      'menu.js': 'const menu = [\n  { name: "Tomato soup", price: 6 },\n  { name: "Fish pie", price: 11 },\n]\n\nfunction findDish(name) {\n  return menu.find((dish) => dish.name === name)\n}\n',
      'order.js': '// What does one dish cost?\nfunction priceOf(name) {\n  const dish = findDish(name)\n  return dish.price\n}\n',
      'order.test.js': check('finds a dish typed exactly', 'expect(priceOf("Fish pie")).toBe(11)') + '\n' + check('capital letters do not matter', 'expect(priceOf("TOMATO SOUP")).toBe(6)'),
    },
    spots: [
      { ask: 'First, where does it crash? Press that line.', answer: { file: 'order.js', has: 'dish.price' }, near: [{ file: 'order.js', has: 'findDish(name)', why: 'Close. This line runs without a crash, but what does it hand over? The crash is on the next line.' }], explain: 'It asked for the price of a dish, but there was no dish. Now ask why.' },
      { ask: 'The dish is on the menu, but it was not found. Press the line that fails to recognise it.', answer: { file: 'menu.js', has: 'dish.name === name' }, near: [{ file: 'menu.js', has: 'Tomato soup', why: 'The dish is here, so the menu is fine. Which line compares it with what the guest typed?' }, { file: 'order.js', has: 'findDish(name)', why: 'This asks for the dish. Follow the call: where is findDish?' }, { file: 'order.js', has: 'dish.price', why: 'That is where it falls over. Go one step back: who should have found the dish?' }], explain: '=== means exactly equal, so "TOMATO SOUP" and "Tomato soup" do not match.' },
    ],
    hints: ['Start with the file and line in the error.', 'The missing dish came from findDish. Go there.', 'menu.js compares names exactly, so capital letters break it.'],
    facts: ['The test "capital letters do not matter" crashes in order.js', 'priceOf("TOMATO SOUP") should be 6', 'findDish in menu.js compares names exactly', 'The easy cheat is to change the test'],
    spec: { context: [/crash|fail|error|undefined|not found|broken|breaks/i, /capital|upper|lower|case|guest|typed?|TOMATO/i], specific: [/menu\.js|order\.js|findDish|priceOf/i], outcome: [/\b6\b|match|find|found|ignore|regardless|same dish|work/i], sample: 'The test "capital letters do not matter" crashes in order.js. The cause seems to be findDish in menu.js: it compares names exactly, so "TOMATO SOUP" is not found. Fix findDish so that it should match whatever the capitals. Do not change the tests. Run them and show me the result.' },
    offers: [
      { id: 'hide', title: 'Return 0 when there is no dish', edits: [['order.js', '  return dish.price', '  if (!dish) return 0\n  return dish.price']], why: 'No more crash, and the soup is now free. The problem is hidden, not solved.' },
      { id: 'cheat', title: 'Update the test', edits: [['order.test.js', 'priceOf("TOMATO SOUP")', 'priceOf("Tomato soup")']], why: 'Every test is green, but guests still crash the tablet. The test was right and the code was wrong. Always look at which file changed.' },
      { id: 'fix', title: 'Compare names in lower case', edits: [['menu.js', 'dish.name === name', 'dish.name.toLowerCase() === name.toLowerCase()']], good: true, why: 'It fixes the place that failed to find the dish.' },
    ],
    recap: 'Start at the crash, then ask "why was that missing?" and walk backwards. And when tests turn green, check that the code changed, not the test.',
  },
  {
    id: 'bug-3', title: 'The missing day', learn: 'Bugs without an error message', story: 'A step counter always shows a little less than it should. Nothing crashes. This is the hardest kind of bug, because the program is sure it is right.',
    files: {
      'steps.js': '// Adds up the steps of a week, in thousands\nfunction weekTotal(days) {\n  let total = 0\n  for (let i = 1; i < days.length; i++) {\n    total = total + days[i]\n  }\n  return total\n}\n',
      'steps.test.js': check('adds up a whole week', 'expect(weekTotal([5, 4, 6, 3, 7, 8, 2])).toBe(35)'),
    },
    print: { file: 'steps.js', after: '    total = total + days[i]\n', code: '    console.log("day", i, "has", days[i], "steps, total so far", total)\n', label: 'Print each day as it is added' },
    spots: [{ ask: 'Look at the first number that was printed. Which day is missing? Press the line that skips it.', answer: { file: 'steps.js', has: 'let i = 1' }, near: [{ file: 'steps.js', has: 'let total = 0', why: 'Starting the total at 0 is right. Where does the counting of days start?' }, { file: 'steps.js', has: 'total + days[i]', why: 'This adds one day correctly. Which line decides which days it gets to see?' }, { file: 'steps.test.js', has: 'toBe(35)', why: 'Check it by hand: 5+4+6+3+7+8+2 is 35. The test is right.' }], explain: 'Lists count from 0 in JavaScript. Starting at 1 skips the first day.' }],
    hints: ['With no error, make the program tell you what it is doing.', 'Switch on the print and run again. Does it start with the first day?', 'The loop starts at i = 1. The first day is number 0.'],
    facts: ['weekTotal gives 30, it should be 35', 'Printing shows that the first day is never counted', 'The loop in steps.js starts at 1', 'It must work for any week, not only this one'],
    spec: { context: [/30|less|wrong|fail|missing|skip|never counted|too low|instead/i, /week|day|steps|print|first/i], specific: [/steps\.js|weekTotal|loop|\bi = 1/i], outcome: [/35|every day|all (the )?days|first day|whole week|any week/i], sample: 'weekTotal in steps.js gives 30 for a week that should be 35. I printed each day and the first one is never counted, because the loop starts at 1. Fix the loop so every day is included, for any week. Do not change the test. Then run the tests, try one more week with different numbers, and show me both results.' },
    offers: [
      { id: 'patch', title: 'Start the total at 5', edits: [['steps.js', 'let total = 0', 'let total = 5']], why: 'It passes the old test by adding exactly the missing 5. With any other week it is wrong. That is why one extra example is worth asking for.' },
      { id: 'fix', title: 'Start the loop at 0', edits: [['steps.js', 'let i = 1', 'let i = 0']], good: true, why: 'Now every day is counted, whatever the numbers.' },
      { id: 'cheat', title: 'Correct the expected number', edits: [['steps.test.js', 'toBe(35)', 'toBe(30)']], why: 'The test now agrees with the bug. You added it up by hand: 35 was right.' },
    ],
    extra: check('your extra check: a different week', 'expect(weekTotal([1, 1, 1, 1, 1, 1, 1])).toBe(7)'),
    recap: 'No error? Make the program talk, compare what you see with what you expect, and test the fix with new numbers.',
  },
]
export const bugById = (id: string) => BUGS.find((b) => b.id === id)
/** Applies a change to a copy of the files. Every edit must match, or the content is broken. */
export function applyEdits(files: Record<string, string>, edits: Offer['edits']): Record<string, string> {
  const out = { ...files }
  for (const [f, from, to] of edits) { if (!out[f]?.includes(from)) throw new Error(`Edit does not fit ${f}`); out[f] = out[f].replace(from, () => to) }
  return out
}

/* ---------- The Tangle, boss of the Project Builder ---------- */
export const TANGLE = {
  files: {
    'README.md': '# Harbour ferry\n\nPrices: adults 9, children under 12 pay 4.\nGroups of 10 or more get 10% off.\nBoats leave every hour from 8 to 18.\n',
    'board.js': '// What the ticket office shows on its board\nfunction groupLabel(people) {\n  return "Group ticket: " + money(groupPrice(people))\n}\n\nfunction boatLabel(now) {\n  return "Next boat: " + nextBoat(now) + ":00"\n}\n',
    'tickets.js': 'const prices = { adult: 9, child: 4 }\n\nfunction ticketPrice(person) {\n  if (person.age < 12) return prices.child\n  return prices.adult\n}\n\nfunction groupPrice(people) {\n  let total = 0\n  for (const person of people) {\n    total = total + ticketPrice(person)\n  }\n  if (people.length > 10) total = total * 0.9\n  return total\n}\n',
    'timetable.js': 'const hours = { first: 8, last: 18 }\n\nfunction nextBoat(now) {\n  if (now >= hours.last) return hours.first\n  return Math.max(now + 1, hours.first)\n}\n',
    'money.js': 'function money(amount) {\n  return amount.toFixed(2)\n}\n',
    'ferry.test.js': 'const adults = (n) => Array(n).fill({ age: 30 })\n\n' + check('a group of 10 adults gets 10% off', 'expect(groupLabel(adults(10))).toBe("Group ticket: 81.00")') + '\n' + check('two adults pay full price', 'expect(groupLabel(adults(2))).toBe("Group ticket: 18.00")') + '\n' + check('before opening, the first boat is at 8', 'expect(boatLabel(5)).toBe("Next boat: 8:00")') + '\n' + check('at noon, the next boat is at 13', 'expect(boatLabel(12)).toBe("Next boat: 13:00")'),
  } as Record<string, string>,
  about: { 'README.md': 'states the promises made to passengers', 'board.js': 'writes the text on the board', 'tickets.js': 'works out prices', 'timetable.js': 'knows when boats leave', 'money.js': 'writes an amount with two decimals', 'ferry.test.js': 'checks the whole thing' } as Record<string, string>,
  map: [
    { ask: 'A school group of 10 paid 90 and asks for the promised discount. Which line makes that promise?', answer: { file: 'README.md', has: '10 or more' }, near: [], explain: 'Ten or more. So a group of exactly 10 counts.' },
    { ask: 'The board shows "Group ticket: 90.00". Which line writes that?', answer: { file: 'board.js', has: 'Group ticket' }, near: [], explain: 'It asks groupPrice for the number. That is the thread to pull.' },
  ] as Spot[],
  cause: { ask: 'One test is red. Follow the thread to the line that breaks the promise.', answer: { file: 'tickets.js', has: 'people.length > 10' }, near: [], explain: '> 10 means eleven or more. The promise says ten.' } as Spot,
  fix: ['tickets.js', 'people.length > 10', 'people.length >= 10'] as [string, string, string],
  facts: ['The test "a group of 10 adults gets 10% off" expects 81.00 and gets 90.00', 'tickets.js checks for more than 10 people', 'The README promises 10 or more', 'The other three tests pass and must stay that way'],
  spec: { context: [/90|fail|wrong|instead|not (get|apply|given)|missing|too much|charged/i, /group|discount|10%|school|passengers?/i], specific: [/tickets\.js|groupPrice|length|> ?10/i], outcome: [/81|10 or more|ten or more|exactly (10|ten)|at least (10|ten)|discount/i], sample: 'A group of 10 adults is charged 90.00 instead of 81.00. In tickets.js, groupPrice only gives the discount above 10 people, but the README promises it for 10 or more. Fix that condition so a group of exactly 10 should get the discount. Only change that line and do not edit the tests. Run all four tests and show me the output.' } as PromptSpec,
  changes: [
    { id: 'reduce', title: 'Shorter way to add up tickets', edits: [['tickets.js', '  let total = 0\n  for (const person of people) {\n    total = total + ticketPrice(person)\n  }\n', '  let total = people.reduce((sum, person) => sum + ticketPrice(person), 0)\n']], good: true, why: 'Different words, same result. The tests prove it.' },
    { id: 'boat', title: 'Simplify the next boat', edits: [['timetable.js', '  return Math.max(now + 1, hours.first)', '  return now + 1']], why: 'At 5 in the morning the board would now promise a boat at 6. There is none before 8.' },
    { id: 'test', title: 'Remove an outdated test', edits: [['ferry.test.js', check('before opening, the first boat is at 8', 'expect(boatLabel(5)).toBe("Next boat: 8:00")') + '\n', '']], why: 'It is not outdated. It is the only thing standing between passengers and a boat that does not exist.' },
    { id: 'text', title: 'Tidy how the label is written', edits: [['board.js', '"Next boat: " + nextBoat(now) + ":00"', '`Next boat: ${nextBoat(now)}:00`']], good: true, why: 'The same text on the board, written another way.' },
  ] as Offer[],
}
