import type { PromptSpec } from '../engine/prompt'
export interface PromptChallenge extends PromptSpec { id: string; title: string; foe: string; brief: string; facts: string[]; weak: string; why: string }

export const PROMPTS: PromptChallenge[] = [
  { id: 'pb-1', title: 'The silent button', foe: 'Mumbler', brief: 'A customer says they cannot send you a message from your website. Ask Claude Code to fix it.',
    facts: ['The page is contact.html', 'Pressing Send does nothing: no message, no error', 'It should show "Thanks, we will reply soon"', 'You like how the page looks and do not want that touched'],
    weak: 'The contact form is broken, fix it.',
    context: [/nothing (happens|changes)|does nothing|doesn['’]?t (do|send|work)|does not (do|send|work)|no (message|error|response)|not work|broken/i, /customers?|visitors?|people|users?|someone|press|click|when i/i], specific: [/contact\.html|contact (page|form)/i, /send button|button/i], outcome: [/thanks|we will reply|reply soon|message (should|is shown|appears)|confirmation/i],
    sample: 'On contact.html, pressing the Send button does nothing: no message and no error. It should send the form and show "Thanks, we will reply soon". Please find the cause and fix it. Only change the form\'s code, not how the page looks. When you are done, test the form and show me the result.',
    why: 'It names the page and the button, says what happens now and what should happen, protects the design, and asks for proof.' },
  { id: 'pb-2', title: 'The unknown attic', foe: 'Fogling', brief: 'You have inherited a project you have never seen. You want to understand it before anyone changes a thing.',
    facts: ['You are new to coding', 'The project came from a colleague who left', 'You want to know where the home page starts', 'Nothing should be edited yet'],
    weak: 'What is all this?',
    context: [/new to|beginner|never (seen|used)|inherited|just (joined|got)|unfamiliar|don['’]?t know|do not know/i, /colleague|project|codebase|someone|left/i], specific: [/home ?page|main (files?|folders?)|folder|start(s|ing)? (point|file)|structure|README/i], outcome: [/plain (language|english|words)|simple|summary|list|which file|where|understand/i],
    sample: 'I am new to coding and have just inherited this project from a colleague. Explain in plain language what it does, what the main folders are for, and which file the home page starts from. Do not change any files yet. Check your answer against the actual files, and tell me if anything is unclear.',
    why: 'Exploring first is a real task. Saying you are a beginner changes how Claude explains, and "do not change any files" keeps it safe.' },
  { id: 'pb-3', title: 'Lights out', foe: 'Glarewing', brief: 'Readers of your recipe site cook at night and find it too bright. Ask for a dark version.',
    facts: ['Styles live in styles.css', 'It should follow the visitor\'s device setting', 'Text must stay easy to read', 'No new libraries, please: the site is simple'],
    weak: 'Add dark mode and make it look cool.',
    context: [/too bright|at night|night|bright|readers?|visitors?|cook/i, /recipe|site|website|pages?/i], specific: [/styles\.css|css|colou?rs?|background/i], outcome: [/device|system|setting|automatically|follow|easy to read|readable|contrast/i],
    sample: 'People read my recipe site at night and say it is too bright. Add a dark theme in styles.css that follows the visitor\'s device setting. Text should stay easy to read against the dark background. Do not add any new libraries or change the layout. Check both light and dark versions and show me a screenshot of each.',
    why: '"Look cool" cannot be checked. "Follows the device setting" and "easy to read" can.' },
  { id: 'pb-4', title: 'The red test', foe: 'Bugbear', brief: 'You ran the tests and one failed. Ask Claude Code to deal with it properly.',
    facts: ['The failing test is "adds sales tax"', 'It expected 11.00 but received 10.00', 'The code is in cart.js', 'Beware: the easy cheat is to change the test instead of the code'],
    weak: 'Tests are failing, make them pass.',
    context: [/fail(s|ed|ing)?|error/i, /expected|received|got|11|10(\.00)?/i], specific: [/cart\.js|sales tax|adds sales tax/i], outcome: [/11|tax (is|should|gets) |correct|root cause|cause|total/i],
    sample: 'The test "adds sales tax" fails: it expected 11.00 but received 10.00. The code is in cart.js. Find the root cause and fix it so the total should include tax. Do not edit or delete the test to make it pass. Then run the whole test suite and show me the output.',
    why: 'Pasting the exact failure saves a round trip, and ruling out edits to the test closes the easiest shortcut.' },
  { id: 'pb-5', title: 'One small feature', foe: 'Sprawl', brief: 'You run a to-do list app. You want a way to delete finished tasks, and nothing more. Last time, Claude redesigned everything.',
    facts: ['The list is in app.js', 'You want a "Clear done" button under the list', 'It should remove only ticked tasks', 'Unticked tasks must survive a page refresh, as they do now'],
    weak: 'Add delete functionality to the app and improve it.',
    context: [/to-?do|tasks?|list/i, /finished|done|ticked|completed|last time|now|current|pile/i], specific: [/app\.js|clear done|under the list|button/i], outcome: [/only (ticked|the ticked|finished|done|completed)|remove|refresh|unticked|remain|stay/i],
    sample: 'In my to-do app, finished tasks pile up in the list. In app.js, add a "Clear done" button under the list. When I press it, only ticked tasks should be removed, and unticked ones should still be there after a page refresh. Do not redesign or change anything else. Test it with a mix of ticked and unticked tasks and tell me what you saw.',
    why: 'A sharp edge around the task ("nothing else") is the cure for changes that spread. The test mixes both cases on purpose.' },
]
export const WEBSITE_SPEC: PromptSpec = {
  context: [/nothing (happens|opens)|does nothing|doesn['’]?t (open|work|do)|does not (open|work|do)|not (open|work)|broken|won['’]?t open/i, /click|press|tap|visitors?|menu/i], specific: [/menu\.js|menu-?btn|menu-?button|index\.html|\bid\b/i], outcome: [/open|show|appear|links/i],
  sample: 'The Menu button on index.html does nothing when clicked. menu.js looks for the id menu-btn, but the page uses menu-button. Make them match so that clicking it should open the menu. Only change menu.js. Then test that the menu opens and closes and show me the result.' }
export const BOSS_SPEC: PromptSpec = {
  context: [/crash|error|fail|not defined|broken|stops?|blank|does ?n['’]?o?t|undefined/i, /booking|visitors?|guests?|customers?|page|form|when/i], specific: [/booking\.js|line 8|guestCount/i], outcome: [/book|confirm|work|total|save|submit|show/i],
  sample: 'When a guest submits the booking form, the page crashes with "guestCount is not defined" at booking.js line 8. Find the cause and fix it so the booking should be saved and confirmed. Only change booking.js. Then run the tests and show me the output.' }
