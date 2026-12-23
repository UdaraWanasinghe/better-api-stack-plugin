This repository builds `<app>`, the product `SPEC.md` describes, on better-api and its UI kits. `@<scope>/<app>-plugin` holds its rules, `@<scope>/<app>-ui` its screens, and `apps/<app>-app` hosts both. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, and `<scope>` is the product's npm scope, as `SPEC.md`'s header gives them. This file is the agent notes' entry point.

## Agent notes

| File | Read it |
| --- | --- |
| `SPEC.md` | Before writing code in `packages/`: §5.0 (shared record rules) and §9 (architecture) at least. It's the design, and the decisions behind it (§13.5). |
| `TODO.md` | Before starting any work: where the build stands, whether a round is waiting for the user's approval, and what comes next ([Rounds](#rounds)) |
| `BACKLOG.md` | Before starting a task, and when you find an issue whose fix needs the user ([Backlog](#backlog)) |

`knowledge/` holds the rules, one subject per file. Each line says what a file covers and what to read or use before the work it covers:

- `knowledge/architecture.md` — how the code is shaped: the layers, where a piece goes, inside the plugin (what the product's design adds to a better-api plugin: modules in layers, policies, `createOperation`, ports, secrets and the generated suites), inside the UI package, and the packages' entries. Read it before a new file, folder, module or package, or a new dependency between pieces.
- `knowledge/code-standard.md` — how every file is written: style, structure, names and functions, comments, types, untangled code, and "Before it ships". Read the sections a change touches (`rg -n '^## ' knowledge/code-standard.md`) and its "Before it ships" before writing code anywhere in the repository. The `write-code` skill applies it, with the rules for each kind of file, and the `unslop` skill trims a diff to its comment rules.
- `knowledge/plugin-writing.md` — how any better-api plugin is laid out and written: the package, the layout, the plugin, options, startup, constants, errors and schema, activity, access, data, endpoints, validators and types, utilities, the client plugin, tests, adding an endpoint, and "Before it ships". `knowledge/architecture.md`'s "Inside the plugin" says what `<app>-plugin` adds to it. Before adding or changing anything in `<app>-plugin`, use the `plugin-writing` skill, which applies both.
- `knowledge/ui-writing.md` — how `<app>-ui`'s components are built: reuse before you build, ui-kit's primitives, where components live, component groups, pages, sheets and dialogs, data, composition and API, web standards and accessibility, usability, styling, text and locales, rendering on the server, React, re-renders, performance, tests, and "Before it ships". Read it before adding or changing a component in `<app>-ui`.
- `knowledge/ui-design.md` — how a screen is designed: the bar, the direction, what to settle before building, the craft, every state, the kits' screens, the screenshot passes, and "Before it ships". Read it before designing or changing a screen, a layout or the navigation.
- `knowledge/ui-copy.md` — how the product's words are written, in every language: the voice, each kind of text, what never appears, the glossary, other languages, the kits' words, and "Before it ships". Read it before adding or changing any text a user sees, emails included.
- `knowledge/landing-page.md` — how the landing page at `/` is designed and built: the bar, the patterns, the message, showing the product, the design, where it lives, fast, accessible and found, the screenshot passes, and "Before it ships". SPEC §5's landing page subsection holds this product's choices. Read both before adding or changing anything on the landing page, which every round updates.
- `knowledge/docs-writing.md` — how the docs are written: voice and tone, writing inclusively, formatting, the API reference and TSDoc, deprecations, commands, the host app's docs, the site, the page templates, previews, code examples, and "Before it ships". Read it before writing an export's TSDoc, a host app doc or a docs page, and use the `write-docs` skill, which applies it.
- `knowledge/testing.md` — what earns a test, tools and layout, assertions, testing the plugin and the UI package, docs examples, browser tests, running tests, and "Before it ships". Read it before writing or changing a test.
- `knowledge/security-practices.md` — how secure code is written: the principals, the boundaries and where they're enforced, the practices, where a fix goes, and the checklist before a security-relevant change ships. Read it before changing a path that guards a boundary: sign-in, sessions, policies, tenants, impersonation, secrets, files, webhooks. For a security review or audit, use the `security-auditing` skill.

Skills live in `.agents/skills/`; `.claude/skills` is a link to it. Before writing or changing code outside `<app>-plugin`, use the `write-code` skill; for TSDoc, a host app doc or a docs page, the `write-docs` skill. Write code unslopped from the start: the `unslop` skill's "What goes" list is a rule for writing, and running `unslop` before a commit is the check. Subagents live in `.claude/agents/`: `log-reader` reads long logs, and `react-expert` answers React questions and reviews React code, from its notes in `.agents/experts/react/`. The root `CLAUDE.md` only points here, and no folder has a `CLAUDE.md` of its own: a folder's notes go in `knowledge/`, and a UI component folder's in `knowledge/ui-components.md`, as `knowledge/ui-writing.md` §3 says.

## Workflow

- Use Bun, not Node.js: `bun <file>`, `bun test`, `bun install`, `bun run <script>`, `bunx <package> <command>`. Bun loads `.env` itself, so no dotenv.
- Run `bun run validate` green before each commit.
- Run the `unslop` skill on the diff being committed before every commit, and commit only once it finds nothing.
- Work in a worktree and merge it into main, as [Rounds](#rounds) says. Never commit on main directly, and never open a pull request.
- Never add `Co-Authored-By` or other attribution lines to commits.

## Rounds

The product is built in rounds: Phase 0, Phase 1, each slice of Phase 2, then each slice of a later phase. A round is built in its own worktree, merged into main as a working app, tried by the user, and approved before the next one starts. `<round>` is its name in `TODO.md`: `phase-0`, `phase-1`, `phase-2.1`, `phase-2.2`.

1. **Start** only when the user has approved the round before it. When `TODO.md` says one is waiting, ask what they thought of it instead of starting the next. Then, from the repository's main checkout:

   ```bash
   git worktree add .claude/worktrees/<round> -b build/<round> main
   cd .claude/worktrees/<round> && bun install    # from Phase 0's workspace on
   ```

   The approval goes under `TODO.md`'s "Where things stand" in the round's first commit.
2. **Build** in the worktree only, in small commits on its branch. Give a subagent the worktree's path. Run its servers on ports of their own (`E2E_PORT=<port>`), so they never collide with an app the user has open, and never test against that app by mistake.
3. **Check:** the round's **Done when** holds, `bun run validate` and the browser tests are green, and the screens it touches pass `knowledge/ui-design.md` §8 and `knowledge/ui-copy.md` §8. Nothing on a screen is a dead end: what isn't built yet isn't shown. When the spec has a landing page, it's updated with what the round built or changed, and passes `knowledge/landing-page.md` §9 for what it holds so far.
4. **Merge.** In the round's last commit, set "Where things stand" to waiting for the user's approval. If main has moved, merge it into the branch and check again. Then, from the main checkout, once `git status` shows it clean:

   ```bash
   git merge --no-ff build/<round> && git tag <round> && bun install
   git worktree remove .claude/worktrees/<round> && git branch -d build/<round>
   ```

   Merging a finished round is part of the work, so don't ask first. When the main checkout holds changes that aren't yours, leave them and ask. Push only when the user has asked for it. Start the app from main and see it work before handing it over.
5. **Hand over, and stop.** Tell the user, briefly: the command that starts the app and its URL, the accounts to sign in with, three to five things to try, what isn't built yet, any check you couldn't run, and what you'd like their opinion on. Then ask whether they approve it or want changes. Don't start the next round, not even its worktree.
6. **Take the feedback.** Changes are made the same way, in a worktree named `<round>-r2`, then `-r3`, merged, tagged and handed over again. One that changes what `SPEC.md` decides updates it, with a row in §13.5, in the same commit. One that belongs to a later round goes into that round in `TODO.md`, and you say so. Only the user's clear yes approves a round; silence or a question doesn't.

A task outside the plan takes the same route, in a worktree named after it.

## Untangled code

Every structural choice answers one question: **should these pieces change together?** Pieces that change together live together, pieces that change for different reasons stay untied, and everything depends on what changes less. `knowledge/code-standard.md` §5 says how to spot a tangle and fix it.

## Naming

Follow SOLID. Code is open for extension and closed for modification: adding a model or a feature adds new names and never renames existing ones. So name each function, method and type after the model or thing it handles, even when it's the only one today: `findOrderById`, not `findById`; `listOrders`, not `list`. When what a name stands for changes, rename it and update every use in the same change.

## Dependencies

- Every version lives in the root `catalog`, referenced as `catalog:`. The UI takes the UI kits' `zod` from the named `ui` catalog.
- better-api, the UI kits and the plugins install from the local Verdaccio registry (`http://localhost:4873`). `bun install` fails with `ConnectionRefused` while it's down, and a change upstream reaches this repository only once it's republished there. `bun run refresh-local-deps` picks a republish up, which a bare `bun install` doesn't, and `bun run local-registry` publishes this repository's packages there. The `local-registry` skill says how to use both.
- A gap in better-api or a UI kit goes upstream, as one of SPEC §13.3's dependencies. This repository never carries a copy that works around it.

## Backlog

When you find an issue, in the current task or along the way, first ask: **can I fix it without the user?**

- **Yes: fix it now, in place.** The cause is confirmed, one fix is clearly right, and applying it takes no guess and no question. Its size and whether the current task caused it don't matter. Test it as any change, commit it apart from the task's own change when the two are unrelated, and tell the user what you fixed. It never goes in the backlog.
- **No: add it to `BACKLOG.md`.** The fix needs the user to read something, decide or answer: more than one reasonable fix, a change to what `SPEC.md` decides or to behavior users rely on, a fact or an access only the user has, or a cause you can't confirm. When in doubt, it's this one: never guess a fix. When the current task can't go on without the answer, ask right away.

`BACKLOG.md` holds only those, most severe first: High (broken behavior, a failing check or anything a security review records), Medium (costs time or tokens on every run), Low (the rest). Add an item under its severity, keeping that order: where it is, how you saw it, the question for the user, and the options with the one you recommend. Once the user answers, fix it, and remove the item in the same change.

## Keeping output small

The everyday commands, in their quiet forms (`$log` is a temporary file). Tests have their own in `knowledge/testing.md`.

```bash
bun run typecheck                                        # quiet when it passes
bun run build --logLevel error 2>&1 | sd '\x1b\[[0-9;]*m' '' | rg -v '^\s+at '; echo "exit=${pipestatus[1]}"
bunx biome check --write --reporter=github <path>         # one line per diagnostic
git log --oneline -20; git --no-optional-locks status --short; git diff --stat   # before a full diff
```

Print the exit code of any command piped through a filter. Hand noisy, read-heavy jobs, such as a full test log, build output or a search with hundreds of hits, to the `log-reader` agent (`.claude/agents/log-reader.md`): pass it the log's path, or the command, and what you're looking for, and keep only its summary.

## Compact instructions

When compacting, keep: the current task's goal and the user's latest instructions; every file being edited and its state; decisions made, with the user's answers and the reasons; open problems, with the exact failing command and error line; commits made or pending. Drop raw tool output, file dumps and passing test output.

## Shell

Check the shell once before running commands: `echo $0`. It's usually zsh, so write zsh-safe commands:
- Quote globs and patterns (`'*.ts'`, `--include='*.ts'`); an unmatched glob is an error in zsh.
- Unquoted `$var` doesn't word-split; use an array.
- No `shopt`, `read -a` (use `read -A`) or `$BASH_SOURCE`.
- For bash-only syntax, run `bash -c '...'`.

Prefer these tools, and fall back when one is missing:
- `rg` over grep: `rg -n 'pat' src -g '*.ts'`
- `fd` over find: `fd -e ts 'pat' src`
- `sd` over sed for replacing: `sd 'old' 'new' file`
- `ast-grep` for code-structure search and rewrite
- `jq` / `yq` for JSON / YAML
