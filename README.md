# Claude Code Academy

A learning game about Claude Code, the terminal, Git and GitHub, made for complete beginners.

Everything in it is a **safe simulation**. The terminal, the Claude Code sessions and GitHub are all pretend and live inside the web page. Nothing you type can touch your computer, a real GitHub account or a real AI. There is nothing to pay for and no account to create.

This is an independent learning project. It is not made or endorsed by Anthropic or GitHub.

## Run it on your computer

1. Install **Node.js** (version 22.18 or newer) from nodejs.org.
2. Open a terminal in this folder. (Type `cd `, drag the folder onto the terminal window, then press Enter.)
3. Download the building blocks the app needs. You only do this once.

   ```bash
   npm install
   ```

4. Start the app.

   ```bash
   npm run dev
   ```

5. Open the address it prints, usually `http://localhost:5173`.

To stop it, press `Ctrl + C` in the terminal.

## Check that it works

| Command | What it does |
| --- | --- |
| `npm test` | Tests the rules of the game: the pretend terminal, Git, scoring, lessons and progress |
| `npm run build` | Looks for code mistakes, then makes the finished site in `dist` |
| `npm run preview` | Shows the finished site from `dist` |

`e2e/play.mjs` plays the game in a real browser, from the first lesson to the boss. It needs Playwright, which is not included. The first lines of the file say how to run it.

## Your progress

Progress is saved in your browser only. Another browser or device starts from zero, and clearing browser data erases it. Settings has a **backup code** you can copy and restore elsewhere.

## Where things are

| Folder | What is inside |
| --- | --- |
| `src/content` | Lessons, missions, prompts, glossary, the map. **Change words here.** |
| `src/engine` | The rules: pretend terminal, Git, scoring, levels, tutor search |
| `src/pages` | The screens |
| `src/components` | Pieces the screens share |
| `tests` | Automatic checks |

### Change or add a lesson

Lessons are in `src/content/village.ts`. Each has `cards` (short explanations), `exercises` (things to do) and `docs` (links to official documentation). Edit the text, save, and the page updates by itself. `src/content/types.ts` lists every kind of exercise. Run `npm test` afterwards: it catches mistakes such as a question without a right answer.

## Next

See [ROADMAP.md](ROADMAP.md) for what is built, what is missing and known limits.
