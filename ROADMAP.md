# Roadmap

## Built so far

- Home page, learning world map, curriculum, skill map, progress, achievements, certificate, settings
- **Beginner Village:** 10 lessons with 30 exercises, Permission Patrol, a story mission, a real HTML project and the Vague Golem boss
- **Terminal Kingdom:** 5 missions
- **Prompting Arena:** 5 prompt battles
- **GitHub Fortress:** 6 quests, from a first commit to a merge conflict
- **Project Builder:** 3 lessons, 2 investigations, 3 bug hunts, 2 app builds and the Tangle boss, plus the Project lab
- Repository explorer, library of 8 repositories, offline tutor, spaced review, daily quests
- Light and dark themes, phone layout, backup code

## Known limits

- **Four of the nine regions are not built:** Claude Toolkit, MCP Dimension, Automation Empire and Professional World. The app says so where they appear.
- **Prompts are scored by rules, not by an AI.** The rules look for a goal, context, limits and a way to check. A good prompt in unusual words can score too low.
- **Claude's replies in Project Builder are written in advance.** The code changes and test results are real, but every player gets the same suggestions.
- **An endless loop can freeze the tab** if you write one in the task list editor. Code there only runs when you press Run, so close the tab and open the game again: your text is still there.
- **The tutor is a search** over the lessons and glossary. It is not a live AI.
- **The pretend terminal knows common commands only.** Pipes and scripts are not included.
- **Progress stays in one browser.**
- **Claude Code changes often.** Lessons were checked against the official documentation in December 2026, and the Git quests against git-scm.com, docs.github.com and Git 2.43. Repository facts in the library are from the same date.
- Not tested with a real screen reader, or in Safari and Firefox.

## Next, in order

1. Claude Toolkit: CLAUDE.md, skills, subagents and hooks
2. MCP Dimension, with safety first
3. Automation Empire, then Professional World
4. Bigger projects: a notes app, an expense tracker, and one with a server and a database
5. More prompt battles, and a boss for every region
