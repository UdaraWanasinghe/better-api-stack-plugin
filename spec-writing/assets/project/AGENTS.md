This repository builds `<app>`, the product `SPEC.md` describes, on better-api and its UI kits. `@<scope>/<app>-plugin` holds its rules, `@<scope>/<app>-ui` its screens, and `apps/<app>-app` hosts both. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, and `<scope>` is the product's npm scope, as `SPEC.md`'s header gives them. This file is the agent notes' entry point.

## Agent notes

| File | Read it |
| --- | --- |
| `SPEC.md` | Before writing code in `packages/`: §5.0 (shared record rules) and §9 (architecture) at least. It's the design, and the decisions behind it (§13.5). |
| `TODO.md` | Before starting any work: where the build stands, whether a goal is set or a round is waiting for the user's approval, and what comes next ([Rounds](#rounds)) |
| `BACKLOG.md` | Before starting a task, and when you find an issue whose fix needs the user ([Backlog](#backlog)) |

`knowledge/` holds the rules, one subject per file. Read a file before the work it covers: list its sections with `rg -n '^## ' <file>`, read the ones the change touches, and always the checklist it ends on, when it has one.

| File | Holds | Read it before |
| --- | --- | --- |
| `knowledge/architecture.md` | How the code is shaped: the layers, where a piece goes, inside the plugin and the UI package, and the packages' entries | A new file, folder, module or package, or a new dependency between pieces |
| `knowledge/code-standard.md` | How every file is written, and how to spot a tangle | Writing code anywhere |
| `knowledge/plugin-writing.md` | The conventions of any better-api plugin. `knowledge/architecture.md`'s "Inside the plugin" says what `<app>-plugin` adds | Changing anything in `<app>-plugin` |
| `knowledge/state-machines.md` | How business logic with steps is written as XState 5 state machines, drawn from their code, and what gets one | Adding or changing anything that has states: a record's lifecycle, or a flow that waits, retries or goes offline |
| `knowledge/ui-writing.md` | How `<app>-ui`'s components are built | Adding or changing a component |
| `knowledge/ui-design.md` | How a screen is designed and judged | Designing or changing a screen, a layout or the navigation |
| `knowledge/ui-copy.md` | How the product's words are written, in every language | Adding or changing any text a user sees, emails included |
| `knowledge/landing-page.md` | How the landing page at `/` is designed and built. SPEC §5's landing page subsection holds this product's choices: read both | Changing the landing page, which every round updates |
| `knowledge/docs-writing.md` | How the docs are written: the TSDoc, the host app's docs and the writing rules | Writing an export's TSDoc or a host app doc |
| `knowledge/docs-site.md` | The docs site's pages, previews and code examples, only when the spec has a docs site | Writing a docs page, a preview or an example |
| `knowledge/testing.md` | What earns a test, and how each kind is written and run | Writing or changing a test |
| `knowledge/security-practices.md` | How secure code is written: the principals, the boundaries and the practices | Changing a path that guards a boundary: sign-in, sessions, policies, tenants, impersonation, secrets, files, webhooks |
| `knowledge/round-review.md` | How finished work is reviewed when the build runs toward a goal | Merging a round during such a run, and a batch's review |

Skills live in `.agents/skills/`, which `.claude/skills` links to, and apply those rules:

| Skill | Use it for |
| --- | --- |
| `plugin-writing` | Any change in `<app>-plugin` |
| `write-code` | Any code outside `<app>-plugin` |
| `write-docs` | TSDoc, a host app doc or a docs page |
| `unslop` | The diff, before every commit. Its "What goes" list is a rule for writing too: write code unslopped from the start |
| `security-auditing` | A security review or audit |
| `local-registry` | Publishing this repository's packages locally, or picking up a republished one |

Subagents live in `.claude/agents/`: `log-reader` reads long logs, and `react-expert` answers React questions and reviews React code, from its notes in `.agents/experts/react/`.

The root `CLAUDE.md` only points here, and no folder has a `CLAUDE.md` of its own: a folder's notes go in `knowledge/`, and a UI component folder's in `knowledge/ui-components.md`, as `knowledge/ui-writing.md` §3 says.

## Workflow

- Use Bun, not Node.js: `bun <file>`, `bun test`, `bun install`, `bun run <script>`, `bunx <package> <command>`. Bun loads `.env` itself, so no dotenv.
- Before each commit, run Biome, the typecheck and the tests the change touches. Run `bun run validate` green once before a round merges, except where `knowledge/round-review.md` §1 gives a round built toward a goal the shorter list. Commit after every finished step: a usage limit or a restart can stop the work at any moment.
- Run the `unslop` skill on the diff being committed before every commit, and commit only once it finds nothing.
- Work in a worktree and merge it into main, as [Rounds](#rounds) says. Never commit on main directly, and never open a pull request.
- Never add `Co-Authored-By` or other attribution lines to commits.

## Rounds

The product is built in rounds: Phase 0, Phase 1, each slice of Phase 2, then each slice of a later phase. A round is built in its own worktree, merged into main as a working app, tried by the user, and approved before the next one starts. When the user has set a goal, [Working toward a goal](#working-toward-a-goal) says what changes. `<round>` is its name in `TODO.md`: `phase-0`, `phase-1`, `phase-2.1`, `phase-2.2`.

1. **Start** only when the user has approved the round before it. When `TODO.md` says one is waiting, ask what they thought of it instead of starting the next. Then, from the repository's main checkout:

   ```bash
   git worktree add .claude/worktrees/<round> -b build/<round> main
   cd .claude/worktrees/<round> && bun install    # from Phase 0's workspace on
   ```

   A fresh worktree, and the main checkout after a merge, may keep older copies of the local packages, whose version doesn't change: `bun run refresh-local-deps` picks up the current ones. If a page still misses an export, the dev server's own cache is old: `bun --bun vite optimize --force`, where the host app runs on Vite.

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

## Working toward a goal

The user can set a goal, such as "complete the app" or "finish Phase 2", and leave you to it. Setting it is their go-ahead for every round up to the goal, so you make the decisions, and reviews take the place of their approval between rounds. Nothing else about [Rounds](#rounds) is relaxed.

1. **Before the first round, ask everything you can foresee,** in one go. Go through SPEC §13.3 and §13.4, `TODO.md`'s "Decisions to make", `BACKLOG.md` and every round up to the goal, and look for what only the user can settle ([Deciding and asking](#deciding-and-asking)): a choice with no reason either way, a fact, an account, a key. Ask before building, since a question found halfway stops the work while nobody is there. Note the goal and the answers under "Where things stand".
2. **Build each round** as Rounds says, making the open decisions as you go, and side by side where [Building in parallel](#building-in-parallel) allows it.
3. **Check it, merge it, and review it when `knowledge/round-review.md` §1 says:** at once for the rounds everything rests on and those that touch money, safety, privacy or sign-in, and in batches for the rest, of the size SPEC §13.2 gives. A round merged before its review is marked "built on" the date, and one whose review is through "reviewed on" it.
4. **Finish a review before going on.** Fix every confirmed finding and check it again before the next batch starts. Nothing reaches real users before its review is through.
5. **Don't stop to hand over.** Go straight on to the next round, with a line or two on what was built and what a review changed.
6. **At the goal, review what isn't reviewed yet, then hand over the whole of it** as Rounds' step 5 says, with the decisions you made and why, what the reviews found, and what's still open. The user's feedback and approval then cover every round since their last one. A built or a reviewed round isn't an approved one, so never record it as such.

When a question does come up on the way, ask it as soon as you see it, not when the work reaches it. Until it's answered, build only what doesn't depend on it. If nothing is left that doesn't, stop and say so.

## Building in parallel

Where subagents are available, more than one can build at once. Within a round, this holds whenever it's worth it. Building several rounds at once is only for a goal, since otherwise each waits for the user's approval.

- **Agree on the contract first.** The round's first commit holds what the others build against: the policies with an endpoint for each operation, the schema, the constants, the error codes and the types, and the rules in `domain/` with their tests. It's green before anyone else starts.
- **Then the parts, side by side:** the plugin, the screens and the host app with its browser tests, each in a worktree of its own (`<round>`, `<round>-ui`, `<round>-app`) and merged into the round's branch. Someone who finds the contract wrong says so to the agent who started them, instead of working around it.
- **Research ahead.** While a round is built, another agent writes the brief of the next ones, in `.claude/worktrees/briefs/<round>.md`, which git ignores: each operation with its input, result and refusals, the data, what could go wrong with the test that proves it can't, the screens with the kits' components they use, and every gap in SPEC with options and a choice. You accept or change each choice before the round starts, and what shapes the design goes in SPEC §13.5.
- **One file of rules for every builder,** `.claude/worktrees/briefs/builders.md`: what's checked and when, what never to touch, what main holds now, and each lesson as it's learned. A message then only says what's new. Have reports in under 120 words: the commit, what differs from the brief, what wasn't checked, what's still wrong. Give each round its own block of SPEC §13.5's decision numbers and its own ports before it starts.
- **Shared files grow at the end of a group.** The schema, the policies, the locales and the seed get lines from every round, so each adds its own after the last. What comes in kinds takes another kind of the one shape, not a field of its own.
- **The next round needn't wait for the screens.** Once the plugin part of a round it needs is done, it starts from that round's branch, unless that round is one reviewed at once (`knowledge/round-review.md` §1): then it waits for the review. Rounds still merge into main in order.
- **Rounds of different tracks run side by side** when SPEC §12 says they can. Run no more tracks than the computer can test at once: past that, the agents only wait for each other, however fast they write. An agent that finishes takes the next round, on top of its own unmerged branch when that round needs it.
- **Merge through one queue.** Only the agent leading the build merges into main, one round at a time:
  - Say which rounds are next. One takes main in when its turn comes, not each time main moves, settles what both changed, generates its migration again, runs the merge's checks once and sends the commit.
  - The one after it can take in that candidate's branch before it lands, so that both go in back to back. A round that needs nothing from those ahead doesn't wait for them: whichever is ready first goes first.
  - Look at a round's screens and its report while its checks run, so that the merge waits for neither. Put a round's captures on one or two sheets, a row of screens each, instead of opening them one by one.
  - Before merging, look for conflict markers (`git grep -nE '^(<<<<<<<|>>>>>>>)'`), a decision number used twice, broken links in `SPEC.md`, and the round's row in `TODO.md`.
- **Share the computer.** When more than one agent works on it, run every command through a lane, from inside your own worktree: `bash scripts/run-lane.sh light <command>` for one test file, one package's typecheck and Biome, and `heavy` for an install, a build, a suite, `validate`, a browser, a server or a database. Name the worktrees whose merge is next in the lanes' `turn` file, as the script says, and theirs go first. When a job has held a lane much longer than such jobs take, find out whether it still progresses. Never use a port SPEC §13.2 keeps for the user.
- **After a merge,** remove the round's worktree: each holds an install of its own, and a full disk stops everyone. When the lockfile or a local package changed, bring the main checkout up to date and see that it starts, before telling the user it's ready.

## Deciding and asking

**Never guess, and never take a path without a reason.** For each decision `SPEC.md` leaves open:

1. **Understand the situation:** what the user is trying to achieve, SPEC's principles (P1…) and constraints, and what the code already does.
2. **Start from the industry's standard:** the published standard, the platform's or the library's documented way, or what established products do. Look it up rather than trusting memory when it matters.
3. **Fit it to this product.** A standard answers a common situation. Check that this is one, and adapt it where the product differs.
4. **Write the reason in a sentence** that names the situation, not only the habit: "invoices are numbered without gaps because tax offices require it", not "it's best practice". If you can't write it, you haven't decided yet.
5. **Record it** in SPEC §13.5, with what was rejected, when it shapes the design or the user would notice it. Smaller ones need no record.

**Ask the user when reason can't settle it:** the options are equally sound and the difference matters to them, it takes a fact, an account or a key only they have, it changes something they decided, or it spends money, reaches real people or can't be undone. Ask early, before work is built on the answer.

**Explain the background in every question.** Write for someone who barely knows the subject and hasn't seen the code, since a user who doesn't understand a question can't answer it:

- **The background first:** what this part of the product does, and why the question comes up now, in everyday words.
- **Every term explained** where it first appears, or left out.
- **What each option means in practice:** what they or their customers would see, what it costs, and what's hard to change later, with a small example.
- **Your recommendation and its reason.** When you have none, say what the answer depends on.
- **All of it in the question itself.** The dialog may hide what you wrote before it.

Not "Should webhooks be idempotent by event id?" but: "When a customer pays, the payment company sends our app a message. Sometimes it sends the same one twice. …"

A subagent doesn't ask the user or settle a decision like these: it returns the question, with its background, to the agent that started it.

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

- **Yes: fix it now, in place.** The cause is confirmed, one fix is clearly right, by a reason you can state, and applying it takes no guess and no question. Its size and whether the current task caused it don't matter. Test it as any change, commit it apart from the task's own change when the two are unrelated, and tell the user what you fixed. It never goes in the backlog.
- **No: add it to `BACKLOG.md`.** The fix needs the user to read something, decide or answer: more than one reasonable fix with no reason that settles it ([Deciding and asking](#deciding-and-asking)), a change to what `SPEC.md` decides or to behavior users rely on, a fact or an access only the user has, or a cause you can't confirm. When in doubt, it's this one: never guess a fix. When the current task can't go on without the answer, ask right away.

`BACKLOG.md` holds only those, most severe first: High (broken behavior, a failing check or anything a security review records), Medium (costs time or tokens on every run), Low (the rest). Add an item under its severity, keeping that order: where it is, how you saw it, the question for the user with its background, and the options with the one you recommend. Once the user answers, fix it, and remove the item in the same change.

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

When compacting, keep: the current task's goal and the user's latest instructions; every file being edited and its state; the goal the user set, if any, and the round it has reached; decisions made, with the user's answers and the reasons; open problems, with the exact failing command and error line; commits made or pending. Drop raw tool output, file dumps and passing test output.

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
