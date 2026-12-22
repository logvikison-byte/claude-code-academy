import type { Lesson } from './types'

const D = 'https://code.claude.com/docs/en/'
const doc = (label: string, page: string) => ({ label, url: D + page })

/** Region 1, Beginner Village. Facts checked against the official docs in December 2026. */
export const LESSONS: Lesson[] = [
  {
    id: 'bv-1', title: 'Claude and Claude Code', minutes: 5,
    intro: 'Two tools share a name. Knowing which is which makes everything after this easier.',
    cards: [
      { title: 'Claude is an AI you talk to', body: ['Claude is an AI model made by a company called Anthropic. A model is a program that has learned patterns from a huge amount of text, so it can read, write and reason about what you type.', 'On the Claude website or app you chat: you ask, it answers.'], terms: ['AI model'] },
      { title: 'Claude Code works inside a project', body: ['Claude Code uses the same kind of model, but gives it hands. It can open the files in a project folder, change them, and run commands to check the result.', 'Press each side to see how the same request plays out.'], visual: 'chat-vs-code', terms: ['Project', 'Command'] },
      { title: 'It is not only for the terminal', body: ['Many people run Claude Code in a terminal, a window where you type commands. It also runs in a desktop app, in code editors such as VS Code, and in a web browser. The ideas you learn here carry over to all of them.'], terms: ['Terminal', 'Code editor'] },
    ],
    exercises: [
      { id: 'bv-1-a', type: 'choice', concept: 'What Claude Code is', ask: 'You ask Claude Code to correct a spelling mistake on your website. What is different from asking in a chat window?', options: [
        { text: 'It can open the page file and correct it there', right: true, why: 'Yes. It works on the real files, with your permission.' },
        { text: 'It gives better spelling advice', why: 'The advice may be just as good in chat. The difference is that Claude Code can act on your files.' },
        { text: 'It publishes the website for you automatically', why: 'Fixing a file and publishing a site are separate steps. It only does what you ask and allow.' } ],
        hints: ['Think about what "gives it hands" meant.', 'In a chat window, who has to copy the fix into the file?', 'Chat hands you text to paste. Claude Code edits the file itself, so the answer is the one about opening the page file.'],
        explain: 'Chat gives you words. Claude Code can read and change files in your project, and asks first unless you allow it.' },
      { id: 'bv-1-b', type: 'sort', concept: 'What Claude Code is', ask: 'Which tool fits each job best?', buckets: ['Claude chat', 'Claude Code'], items: [
        { text: 'Help me word a birthday message', in: 0 }, { text: 'Find why the contact page in my project is blank', in: 1 }, { text: 'Rename a function everywhere it is used', in: 1 }, { text: 'Explain what a database is', in: 0 } ],
        hints: ['Ask: does this job need a folder of files?', 'Two of these mention "my project" or changing things in many places.', 'Blank contact page and renaming a function both need project files, so they go to Claude Code.'],
        explain: 'If the job lives in a folder of files, reach for Claude Code. If you just need words or ideas, chat is enough. Claude Code can answer general questions too; it is simply more tool than you need.' },
      { id: 'bv-1-c', type: 'match', concept: 'What Claude Code is', ask: 'Match each word to its plain meaning.', pairs: [['Claude', 'The AI model that reads and reasons'], ['Claude Code', 'The tool that lets the model work in a project'], ['Project', 'A folder holding everything for one piece of software'], ['Terminal', 'A window where you type commands']],
        hints: ['Start with the one you are surest of.', 'One is a brain, one is the brain plus tools.', 'Claude is the model. Claude Code is the tool around it.'], explain: 'The model does the thinking. Claude Code is the layer around it that supplies tools.' },
    ],
    docs: [doc('Claude Code overview', 'overview'), doc('How Claude Code works', 'how-claude-code-works')],
    recap: 'Claude is the model. Claude Code is the tool that lets it read, change and check files in your project.',
  },
  {
    id: 'bv-2', title: 'How an AI agent works', minutes: 5,
    intro: 'An agent does not answer once and stop. It works in a loop.',
    cards: [
      { title: 'From answering to doing', body: ['A coding agent is an AI that is given a goal and some tools, then decides its own next step until the goal is met.', 'Tools are the actions it can take: read a file, search, edit, run a command, look something up on the web.'], terms: ['Agent', 'Tool'] },
      { title: 'The loop: gather, act, verify', body: ['Claude Code gathers context, takes action, then verifies the result. If the check fails, it goes round again. Step through a small repair to see it happen.'], visual: 'loop', terms: ['Context'] },
      { title: 'You are part of the loop', body: ['You can interrupt at any point by pressing Esc, add information, or change direction. You do not have to wait for it to finish going the wrong way.'] },
    ],
    exercises: [
      { id: 'bv-2-a', type: 'order', concept: 'The agent loop', ask: 'Claude Code is fixing a failing test. Put its steps in a sensible order.', items: ['Run the tests to see what fails', 'Read the file the error points to', 'Edit the file to fix the cause', 'Run the tests again'],
        hints: ['It has to know what is wrong before changing anything.', 'Gather, act, verify.', 'Two gathering steps come first (run tests, read the file), then the edit, then the check.'], explain: 'Gather context (run, read), act (edit), verify (run again). The second test run is what turns "I think it is fixed" into "it is fixed".' },
      { id: 'bv-2-b', type: 'sort', concept: 'The agent loop', ask: 'Which part of the loop is each action?', buckets: ['Gather', 'Act', 'Verify'], items: [
        { text: 'Search the project for the word "login"', in: 0 }, { text: 'Create a new file called about.html', in: 1 }, { text: 'Open the page and confirm the button works', in: 2 }, { text: 'Read the README', in: 0 }, { text: 'Rename a button', in: 1 } ],
        hints: ['Does it change something, or only look?', 'Looking before the change is gathering. Looking after it is verifying.', 'Search and Read are Gather. Create and Rename are Act. Confirm is Verify.'], explain: 'Only "act" changes your project. Gathering and verifying are both looking, at different moments.' },
      { id: 'bv-2-c', type: 'choice', concept: 'The agent loop', ask: 'Claude says "I have fixed the menu" but has not opened the page or run anything. What should you do?', options: [
        { text: 'Ask it to check the menu works and show you the result', right: true, why: 'Right. The verify step is missing, so ask for it.' },
        { text: 'Trust it, since it read the code', why: 'Reading code is good evidence but not proof. Even experts are surprised by what happens when code runs.' },
        { text: 'Start again from an empty project', why: 'Nothing suggests the work is bad. It is just unchecked.' } ],
        hints: ['Which of the three parts has not happened?', 'Gather: done. Act: done.', 'The missing part is verify, so choose the option that asks for a check.'], explain: 'A claim is not a check. Asking for evidence is the most useful habit you can build.' },
    ],
    docs: [doc('The agentic loop', 'how-claude-code-works')],
    recap: 'Gather, act, verify, repeat. If the verify step is missing, ask for it.',
  },
  {
    id: 'bv-3', title: 'What it can and cannot do', minutes: 4,
    intro: 'Good expectations save hours. Here is where Claude Code shines and where you still matter.',
    cards: [
      { title: 'What it can reach', body: ['When you start Claude Code in a folder, it can work with the files there and run the kinds of command you could run yourself. Press each ring to see what is inside.'], visual: 'reach', terms: ['Folder'] },
      { title: 'What it cannot do', body: ['It cannot read your mind, see your screen by default, or know a decision you made in a meeting. If it matters, say it.', 'It can also be wrong while sounding confident. It might misread a file or suggest something out of date.'] },
      { title: 'What stays your job', body: ['You choose the goal, supply the facts only you know, review the changes, and decide what gets published.'] },
    ],
    exercises: [
      { id: 'bv-3-a', type: 'sort', concept: 'Abilities and limits', ask: 'Can Claude Code do this by itself, or does it need something from you first?', buckets: ['Can do in the project', 'Needs you'], items: [
        { text: 'List every page in the project', in: 0 }, { text: 'Know which colour your client chose on the phone', in: 1 }, { text: 'Run the project\'s tests', in: 0 }, { text: 'Decide whether the site is ready for customers', in: 1 } ],
        hints: ['Is the information in the files?', 'Phone calls and business decisions are not in the files.', 'Pages and tests live in the project. The client call and the launch decision need you.'], explain: 'If the answer is in the files or can be found by running something, Claude can get it. If it lives in your head, you have to say it.' },
      { id: 'bv-3-b', type: 'choice', concept: 'Abilities and limits', ask: 'Claude confidently names a setting that you cannot find anywhere in the app. What is the best next step?', options: [
        { text: 'Ask where that setting is documented, and check the official page', right: true, why: 'Good. Asking for a source tests the claim.' },
        { text: 'Assume your app is broken', why: 'Possible, but the likelier cause is that the setting does not exist or has moved.' },
        { text: 'Ask the same question again until it changes its answer', why: 'You may get a different answer, but not a more reliable one.' } ],
        hints: ['Confident is not the same as correct.', 'What would settle the matter?', 'An official page settles it, so pick the option that looks for the source.'], explain: 'AI can state wrong things in a sure voice. Ask for a source or a check, not for more confidence.' },
      { id: 'bv-3-c', type: 'choice', concept: 'Abilities and limits', ask: 'Your request: "Make the price page match what we agreed." Claude has never seen that agreement. Which reply from you helps most?', options: [
        { text: '"The basic plan should be 9 a month and the pro plan 19. Update prices.html to match."', right: true, why: 'You supplied the missing fact and named the file.' },
        { text: '"You know, the agreement from Monday."', why: 'It has no record of Monday unless it is written somewhere it can read.' },
        { text: '"Use your best judgement on the prices."', why: 'Then you will get invented prices. Never leave facts like this to guesswork.' } ],
        hints: ['What does Claude not know?', 'The missing fact is the actual prices.', 'Only one option contains the prices.'], explain: 'Facts that live outside the project must come from you, in the prompt or in a file.' },
    ],
    docs: [doc('What Claude can access', 'how-claude-code-works'), doc('Common workflows', 'common-workflows')],
    recap: 'It is strong with whatever is in the files. It needs you for goals, private facts and the final say.',
  },
  {
    id: 'bv-4', title: 'Files, folders and paths', minutes: 6,
    intro: 'A path is an address. Once you can read addresses, the rest of computing gets less mysterious.',
    cards: [
      { title: 'Folders inside folders', body: ['A computer stores everything in files, and groups files in folders. Another word for folder is directory; they mean the same thing.', 'A path lists the folders you pass through, separated by slashes. Press things in the tree to see their paths.'], visual: 'paths', terms: ['Directory', 'Path'] },
      { title: 'Full addresses and short directions', body: ['An absolute path starts from the very top, like /home/learner/site/index.html. It works from anywhere, like a full postal address.', 'A relative path starts from where you are now, like site/index.html. It is shorter, like "two doors down".'], terms: ['Absolute path', 'Relative path'] },
      { title: 'Three handy shortcuts', body: ['One dot (.) means the folder you are in. Two dots (..) means one folder up. A tilde (~) means your home folder.', 'Windows writes paths with backslashes, like C:\\Users\\you\\site. The idea is identical.'] },
    ],
    exercises: [
      { id: 'bv-4-a', type: 'choice', concept: 'Paths', ask: 'You are in /home/learner/site. Which path leads to /home/learner/notes.txt?', options: [
        { text: '../notes.txt', right: true, why: 'Up one folder to /home/learner, then the file.' }, { text: 'notes.txt', why: 'That looks inside site, where the file is not.' }, { text: 'site/notes.txt', why: 'You are already in site, so this looks for site inside site.' } ],
        hints: ['The file is not inside site. Which way do you need to go?', 'Two dots mean "one folder up".', 'Go up with .. then name the file: ../notes.txt'], explain: 'From site, .. takes you up to /home/learner, where notes.txt lives.' },
      { id: 'bv-4-b', type: 'fill', concept: 'Paths', ask: 'Complete the absolute path to logo.png. It is in the images folder, which is in the site folder, in your home folder.', template: '/home/learner/___/___/logo.png', blanks: [{ accept: ['site'], label: 'first folder' }, { accept: ['images'], label: 'second folder' }],
        hints: ['Go from the outside in.', 'Home contains site. Site contains images.', '/home/learner/site/images/logo.png'], explain: 'Paths read from the outermost folder inward, ending with the file.' },
      { id: 'bv-4-c', type: 'sort', concept: 'Paths', ask: 'Absolute or relative?', buckets: ['Absolute', 'Relative'], items: [{ text: '/home/learner/site/index.html', in: 0 }, { text: 'images/logo.png', in: 1 }, { text: '../notes.txt', in: 1 }, { text: 'C:\\Users\\sam\\site', in: 0 }],
        hints: ['Look at the first character.', 'Absolute paths begin at the top: a slash, or a drive letter on Windows.', 'The ones starting with / and C:\\ are absolute.'], explain: 'If it starts at the very top, it is absolute. Otherwise it depends on where you are standing.' },
    ],
    docs: [{ label: 'Terminal guide for new users', url: D + 'terminal-guide' }],
    recap: 'A path is an address. Absolute starts at the top; relative starts where you are; .. goes up.',
  },
  {
    id: 'bv-5', title: 'Your first terminal', minutes: 7,
    intro: 'The terminal looks like film-hacker territory. It is really a chat with your computer that only accepts exact words.',
    cards: [
      { title: 'Type, press Enter, read', body: ['A terminal is a window where you type a command and press Enter. The computer runs it and prints the result.', 'Press each part of this line to see what it means.'], visual: 'terminal', terms: ['Terminal', 'Command', 'Prompt (terminal)'] },
      { title: 'Three commands do most of the work', body: ['pwd prints which folder you are in. ls lists what is here. cd followed by a name moves you into a folder.', 'No output is often good news: many commands stay silent when they succeed.'] },
      { title: 'Mistakes here are free', body: ['The terminals in this academy are simulations inside this page. They cannot touch your real files, so try anything.', 'On your real computer, slow down for commands that delete (rm) or that start with sudo.'], terms: ['Simulation'] },
    ],
    exercises: [
      { id: 'bv-5-a', type: 'terminal', concept: 'Moving in the terminal', ask: 'Find out where you are, see what is here, then step into the garden folder.', setup: (s) => { s.write('~/garden/roses.txt', 'Water twice a week.\n'); s.write('~/letter.txt', 'Welcome to the village!\n') },
        goals: [
          { text: 'Print the folder you are in', check: (s) => s.ran.some((r) => r.cmd === 'pwd' && !r.code) },
          { text: 'List what is here', check: (s) => s.ran.some((r) => /^ls\b/.test(r.cmd) && !r.code) },
          { text: 'Move into garden', check: (s) => s.cwd.endsWith('/garden') } ],
        hints: ['You need three commands from the card you just read.', 'They are pwd, ls and cd. Press Enter after each.', 'Type pwd, then ls, then cd garden'], explain: 'Where am I, what is here, go there. You will use this rhythm every day.' },
      { id: 'bv-5-b', type: 'match', concept: 'Moving in the terminal', ask: 'Match the command to what it does.', pairs: [['pwd', 'Show which folder I am in'], ['ls', 'List what is in this folder'], ['cd ..', 'Go up one folder'], ['cat letter.txt', 'Print the contents of a file']],
        hints: ['Two dots mean up.', 'pwd is short for "print working directory".', 'ls = list, cat prints a file.'], explain: 'Names are short because people type them thousands of times.' },
      { id: 'bv-5-c', type: 'terminal', concept: 'Moving in the terminal', ask: 'A key is hidden in a file somewhere inside the cottage. Find the file and print it.', setup: (s) => { s.write('~/cottage/kitchen/teapot.txt', 'Empty. A bit dusty.\n'); s.write('~/cottage/attic/trunk/key.txt', 'You found the brass key.\n'); s.write('~/cottage/hall.txt', 'Footprints lead upstairs.\n') },
        goals: [{ text: 'Print the file that holds the key', check: (s) => s.ran.some((r) => r.cmd.startsWith('cat ') && !r.code && r.cmd.includes('key.txt') || (!r.code && r.cmd.startsWith('cat') && r.cwd.endsWith('trunk'))) }],
        hints: ['Look inside folders with ls, and move with cd.', 'Try tree cottage to see everything at once.', 'cat cottage/attic/trunk/key.txt'], explain: 'You can walk there with cd, or give cat the whole path in one go. Both are right.' },
    ],
    docs: [{ label: 'Terminal guide for new users', url: D + 'terminal-guide' }],
    recap: 'pwd, ls, cd: where am I, what is here, go there.',
  },
  {
    id: 'bv-6', title: 'Install and launch', minutes: 6,
    intro: 'What you need, what to type, and how to tell that it worked.',
    cards: [
      { title: 'Before you install', body: ['You need a computer running a recent version of macOS, Windows or Linux, an internet connection, and an account.', 'Claude Code works with a paid Claude plan (Pro, Max, Ultra, Team or Enterprise), a Claude Console account, or a supported cloud provider. The free claude.ai plan does not include it. Plans change, so check the official page before paying.'], terms: ['Install'] },
      { title: 'Choose your computer', body: ['Pick yours to see the official install command. If you would rather avoid the terminal, the desktop app is another way in.'], visual: 'install' },
      { title: 'Launch it from inside your project', body: ['Move into the project folder first, then type claude. Where you start decides which files it works with.', 'The first time, it opens your browser so you can sign in. Sign in only there. Never paste a password or key into a chat.'] },
    ],
    exercises: [
      { id: 'bv-6-a', type: 'order', concept: 'Installing and launching', ask: 'Put a first launch in order.', items: ['Install Claude Code with the official command', 'Check it with claude --version', 'cd into your project folder', 'Type claude', 'Sign in through the browser'],
        hints: ['Installing comes before checking.', 'You start claude from inside the project.', 'Install, check, cd, claude, sign in.'], explain: 'The step people forget is cd. Starting in the wrong folder means Claude looks at the wrong files.' },
      { id: 'bv-6-b', type: 'terminal', concept: 'Installing and launching', ask: 'Pretend Claude Code is installed. Check the version, move into your project, then launch it.', setup: (s) => { s.write('~/projects/my-site/index.html', '<h1>Hello</h1>\n'); s.write('~/projects/old-stuff/readme.txt', 'Not this one.\n') },
        goals: [{ text: 'Check the version', check: (s) => s.ran.some((r) => r.cmd === 'claude --version') }, { text: 'Move into projects/my-site', check: (s) => s.cwd.endsWith('/projects/my-site') }, { text: 'Launch from there', check: (s) => s.ran.some((r) => r.cmd === 'claude' && r.cwd.endsWith('/my-site')) }],
        hints: ['The version flag starts with two dashes.', 'You can move two folders in one go: cd projects/my-site', 'claude --version, then cd projects/my-site, then claude'], explain: 'Version, folder, launch. On a real computer the last step opens a live session.' },
      { id: 'bv-6-c', type: 'choice', concept: 'Installing and launching', ask: 'A forum post says to install Claude Code by running sudo with a script from an address you do not recognise. What do you do?', options: [
        { text: 'Skip it and use the command from the official docs', right: true, why: 'Install commands run code on your computer. Only take them from the official source.' },
        { text: 'Run it, since sudo means it is official', why: 'sudo means the opposite of careful: it gives the script full control of your computer.' },
        { text: 'Run it, and uninstall later if something goes wrong', why: 'A harmful script does its damage immediately. Uninstalling will not undo it.' } ],
        hints: ['Who wrote the script?', 'sudo gives a command full control of the machine.', 'Choose the official docs.'], explain: 'Copying a command from a stranger is like handing over your keys. Go to the official page.' },
    ],
    docs: [doc('Quickstart', 'quickstart'), doc('Advanced setup', 'setup')],
    recap: 'Install from the official docs, cd into the project, then type claude.',
  },
  {
    id: 'bv-7', title: 'Meet the interface', minutes: 7,
    intro: 'One box to type in, and a handful of keys worth knowing.',
    cards: [
      { title: 'A tour of the screen', body: ['Everything happens in one conversation. Press the numbered parts to see what each one is for.'], visual: 'interface', terms: ['Prompt', 'Permission mode'] },
      { title: 'Four starts to a message', body: ['Plain words are a request for Claude. A slash (/) starts a command, such as /help. An @ points Claude to a file, such as @index.html. An exclamation mark (!) runs a terminal command yourself, without Claude.', 'On an empty line, ? shows the keyboard shortcuts.'], terms: ['Slash command'] },
      { title: 'The brake pedal', body: ['Press Esc to stop Claude while it is working. The work done so far is kept, and you can redirect it.', 'Shift+Tab moves between permission modes, which you will meet in lesson 9.'] },
    ],
    exercises: [
      { id: 'bv-7-a', type: 'session', concept: 'The interface', ask: 'This is a practice session with scripted replies. Try the controls.', goals: [
        { text: 'Show the list of commands', check: (c) => c.did('/help') }, { text: 'Ask what the project does', check: (c) => c.did('explained') }, { text: 'Mention a file with @, for example @index.html', check: (c) => c.did('mention') } ],
        hints: ['Commands start with a slash.', 'Type /help. Then ask a question in plain words, such as: explain this project', 'For the last one: what does @index.html do?'], explain: 'Commands, questions and file mentions all go in the same box.' },
      { id: 'bv-7-b', type: 'match', concept: 'The interface', ask: 'Match the first character to what it does.', pairs: [['/', 'Runs a command such as /help'], ['@', 'Points to a file'], ['!', 'Runs a terminal command yourself'], ['?', 'Shows shortcuts, on an empty line']],
        hints: ['You used two of these a moment ago.', '@ means "at this file".', '! is for shell commands.'], explain: 'Four characters cover most of what you will do besides typing requests.' },
      { id: 'bv-7-c', type: 'choice', concept: 'The interface', ask: 'Claude is busy editing the wrong page. What is the quickest good move?', options: [
        { text: 'Press Esc, then say which page you meant', right: true, why: 'Esc stops it, and the conversation is still there to redirect.' }, { text: 'Close the whole window', why: 'It works, but you lose your place for no benefit.' }, { text: 'Wait until it finishes, then ask it to undo', why: 'You pay for work you do not want, and undoing is harder than stopping.' } ],
        hints: ['There is a brake pedal.', 'It is one key.', 'Esc.'], explain: 'Interrupting early is normal and saves time. It is not rude.' },
    ],
    docs: [doc('Interactive mode and shortcuts', 'interactive-mode'), doc('All commands', 'commands')],
    recap: '/ for commands, @ for files, ! for the shell, Esc to stop.',
  },
  {
    id: 'bv-8', title: 'Sessions and memory', minutes: 6,
    intro: 'Why Claude sometimes forgets, and how to pick up where you left off.',
    cards: [
      { title: 'A session is one conversation', body: ['Each session is saved on your computer and tied to the folder you started in. A new session starts fresh: it does not remember earlier chats.', 'For things Claude should always know about a project, people write a file called CLAUDE.md, which is read at the start of every session.'], terms: ['Session', 'CLAUDE.md'] },
      { title: 'The desk has limited space', body: ['Everything Claude is currently aware of, such as your messages, files it has read and command output, sits in its context window. Think of a desk: when it is full, older papers are summarised to make room.', 'Add things to the desk and see.'], visual: 'context', terms: ['Context window'] },
      { title: 'Three commands to remember', body: ['/clear starts a new conversation with an empty desk. Use it between unrelated jobs. /compact summarises the conversation to free space while keeping the thread.', 'Back in the terminal, claude --continue (or claude -c) reopens your most recent session in that folder. claude --resume lets you choose from a list.'] },
    ],
    exercises: [
      { id: 'bv-8-a', type: 'session', concept: 'Sessions', ask: 'Leave a session and come back to it.', setup: (c) => { c.send('Explain this project'); c.events = [] }, goals: [
        { text: 'Check how full the context is', check: (c) => c.did('/context') }, { text: 'Leave Claude Code', check: (c) => c.did('/exit') }, { text: 'Reopen the same conversation', check: (c) => c.did('continued') } ],
        hints: ['Two slash commands, then one terminal command.', '/context, then /exit. After that you are in the terminal.', 'Type claude --continue'], explain: 'Leaving does not lose anything. --continue brings the latest conversation back.' },
      { id: 'bv-8-b', type: 'match', concept: 'Sessions', ask: 'Match the situation to the command.', pairs: [['Finished one job, starting an unrelated one', '/clear'], ['Long job, running out of room, still going', '/compact'], ['Closed the window yesterday, want to carry on', 'claude --continue'], ['Want a session from last week', 'claude --resume']],
        hints: ['Unrelated job: do you need the old papers?', 'Compact keeps the thread; clear drops it.', 'continue = the latest one. resume = choose one.'], explain: 'Clear between jobs, compact within a job, continue for the latest, resume to choose.' },
      { id: 'bv-8-c', type: 'choice', concept: 'Sessions', ask: 'Every new session, you have to remind Claude that your project uses British spelling. What fixes that for good?', options: [
        { text: 'Write it in the project\'s CLAUDE.md file', right: true, why: 'CLAUDE.md is loaded at the start of every session in the project.' }, { text: 'Never close the session', why: 'Long sessions fill up, and early instructions can be lost when they are summarised.' }, { text: 'Say it in capital letters', why: 'Volume does not carry over. New sessions still start fresh.' } ],
        hints: ['New sessions start fresh. What do they read at the start?', 'It is a file in the project.', 'CLAUDE.md.'], explain: 'If you have said it twice, write it down where every session will read it.' },
    ],
    docs: [doc('Manage sessions', 'sessions'), doc('The context window', 'context-window'), doc('Memory and CLAUDE.md', 'memory')],
    recap: 'New session, fresh memory. /clear between jobs, --continue to return, CLAUDE.md for what must stick.',
  },
  {
    id: 'bv-9', title: 'Permissions', minutes: 7,
    intro: 'Claude asks before it acts. Your job is to know what a good answer looks like.',
    cards: [
      { title: 'Asking first', body: ['In Manual mode, Claude can read files in your project freely, but stops to ask before most edits and commands. You can say yes, say yes for the rest of the session, or say no and explain.', 'Declining is not a failure. "No, only change the menu" is excellent direction.'], terms: ['Permission'] },
      { title: 'Modes change how often it asks', body: ['Press Shift+Tab to move between modes. Slide through them to see what runs without asking.', 'Recent versions often start in Auto mode, where a separate safety check reviews actions instead of you. Which modes you see depends on your version, your plan and your organisation. As a beginner, Manual teaches you the most.'], visual: 'modes', terms: ['Permission mode'] },
      { title: 'Before you say yes', body: ['Ask three things. Does it match what I asked for? Can it be undone? Do I understand it?', 'If any answer is no, ask Claude to explain first. Also know that rewind (Esc twice on an empty line, or /rewind) restores files Claude edited, but not everything a command did. It is not a replacement for Git.'], terms: ['Rewind', 'Git'] },
    ],
    exercises: [
      { id: 'bv-9-a', type: 'session', concept: 'Permissions', ask: 'Get a plan first, then approve one edit.', goals: [
        { text: 'Switch to Plan mode', check: (c) => c.did('mode:plan') }, { text: 'Ask Claude to fix the menu', check: (c) => c.did('planned') }, { text: 'Approve the plan', check: (c) => c.did('plan-approved') }, { text: 'Read the edit and allow it', check: (c) => c.did('approved') } ],
        hints: ['Use Shift+Tab while typing, or press the mode button.', 'Keep switching until it says Plan, then type: fix the menu button', 'Choose "Yes, start the work", read the two changed lines, then choose Yes.'], explain: 'Plan mode is the cheapest place to catch a misunderstanding, because nothing has changed yet.' },
      { id: 'bv-9-b', type: 'sort', concept: 'Permissions', ask: 'You asked: "Fix the typo on the About page." What do you do with each request?', buckets: ['Allow', 'Ask or decline'], items: [
        { text: 'Edit about.html: "Wellcome" becomes "Welcome"', in: 0 }, { text: 'Delete the images folder', in: 1 }, { text: 'Search the project for "Wellcome"', in: 0 }, { text: 'Push the changes to GitHub', in: 1 } ],
        hints: ['Does it match what you asked for?', 'You did not ask to delete or publish anything.', 'Allow the edit and the search. Question the delete and the push.'], explain: 'Pushing may be fine later, but you did not ask for it, and it makes work visible to others.' },
      { id: 'bv-9-c', type: 'choice', concept: 'Permissions', ask: 'You are exploring a project you have never seen and want zero changes for now. Which mode?', options: [
        { text: 'Plan', right: true, why: 'It reads and proposes, and leaves your files alone until you approve.' }, { text: 'Accept edits', why: 'That one edits files without asking, the opposite of what you want here.' }, { text: 'Bypass permissions', why: 'This skips nearly every check. The docs say to use it only in isolated machines such as containers.' } ],
        hints: ['You want ideas, not changes.', 'One mode is named after what it produces.', 'Plan.'], explain: 'Plan for unknown ground, Manual for careful work, Accept edits when you are reviewing as you go.' },
    ],
    docs: [doc('Permission modes', 'permission-modes'), doc('Checkpointing and rewind', 'checkpointing')],
    recap: 'Does it match, can it be undone, do I understand it? Three yeses, then allow.',
  },
  {
    id: 'bv-10', title: 'A task from start to finish', minutes: 7,
    intro: 'Everything so far, in one smooth run.',
    cards: [
      { title: 'Start, guide, review, finish', body: ['Good tasks have four parts. Press each one to see what you do and what Claude does.'], visual: 'cycle' },
      { title: 'A good first message', body: ['Say what is happening, where, what you want instead, what to leave alone, and how to check it.', 'For example: "On index.html the Menu button does nothing when clicked. It should open the menu. Only change the menu code, and run the test to confirm."'], terms: ['Prompt'] },
      { title: 'Finishing properly', body: ['Look at what changed, not just at the summary. /diff shows the changes. Try the thing yourself.', 'Then save a version with Git, so you can always come back to this point.'], terms: ['Diff', 'Commit'] },
    ],
    exercises: [
      { id: 'bv-10-a', type: 'order', concept: 'Running a task', ask: 'Order a well-run task.', items: ['Describe the problem and what done looks like', 'Read the plan and correct it', 'Approve the edits that match your request', 'Ask for a test and read the result', 'Save a version with Git'],
        hints: ['Correct the plan before anything changes.', 'Test before you save.', 'Describe, plan, approve, test, save.'], explain: 'Each step catches problems the one before missed, while they are still cheap.' },
      { id: 'bv-10-b', type: 'session', concept: 'Running a task', ask: 'Run a whole task: get the menu fixed and see proof that it works.', goals: [
        { text: 'Ask for the menu to be fixed', check: (c) => c.did('prompt') }, { text: 'Get the edit made', check: (c) => c.edited }, { text: 'Get a passing test', check: (c) => c.tested } ],
        hints: ['Describe the problem in your own words.', 'After the edit, ask Claude to run the test.', 'Type: the menu button does nothing, please fix it. Allow it. Then type: run the test. Allow that too.'], explain: 'You described, reviewed, approved and verified. That is the whole craft in miniature.' },
      { id: 'bv-10-c', type: 'choice', concept: 'Running a task', ask: 'The test passes, but the diff shows Claude also changed the footer, which you never mentioned. What now?', options: [
        { text: 'Ask why, and have it undo the footer change unless there is a good reason', right: true, why: 'You are responsible for every line that goes in, so question the extras.' }, { text: 'Keep it, since the test passes', why: 'The test checks the menu. It says nothing about the footer.' }, { text: 'Throw all the work away', why: 'The menu fix is good. Only the extra needs attention.' } ],
        hints: ['What does the test cover?', 'Neither "accept everything" nor "reject everything" fits.', 'Question just the footer.'], explain: 'Passing tests prove what they test. Reading the diff catches the rest.' },
    ],
    docs: [doc('Best practices', 'best-practices'), doc('Common workflows', 'common-workflows')],
    recap: 'Describe, guide, review, verify, save.',
  },
]
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id)
export const EXERCISES = Object.fromEntries(LESSONS.flatMap((l) => l.exercises.map((e) => [e.id, { ex: e, lesson: l }])))
