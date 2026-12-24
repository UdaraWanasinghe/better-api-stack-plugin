# The other project files

Templates for `TODO.md` and `BACKLOG.md`, and the rules for the files copied as they are: `AGENTS.md`, the rules in `knowledge/` and the skills in `.agents/skills/` and the agents in `.claude/agents/`, with `CLAUDE.md`, `.claude/skills` and `.gitignore` created beside them. In a template, replace every `<placeholder>`. For a part that's out of scope, drop what names it, as [architecture.md](architecture.md)'s introduction says: a tagged line, or the tagged clause in a line. Remove the tags from what stays. The section numbers they cite are the ones [spec-template.md](spec-template.md) fixes.

## Contents
- [TODO.md](#todomd)
- [BACKLOG.md](#backlogmd)
- [The copied files](#the-copied-files)

## TODO.md

The plan for building what the spec describes: the phases and slices of SPEC §12, in its order and with its numbers, each listing its files, its tests and a **Done when** line. Phase 0's and Phase 1's contents below are what every project holds, so SPEC §12 doesn't repeat them.

Each phase, and each slice of Phase 2 and later, is one **round**: built in a worktree, merged into main as a working app, and approved by the user before the next starts. When the user sets a goal and leaves the build to run, reviews replace the approvals, some at once and some in batches. The project's `AGENTS.md` says how, under Rounds, Working toward a goal and Building in parallel. So every round ends on something the user can open, with a **Try it** line saying what.

````markdown
# To do

The plan for building <Product>, as [SPEC.md](SPEC.md) specifies it.

## Where things stand

<YYYY-MM-DD>: the spec is written and reviewed. No code exists yet. Start at Phase 0.

| Round | Track | Needs | State |
| --- | --- | --- | --- |
| `phase-0` | | | Not started |
| `phase-1` | | `phase-0` | Not started |
| `phase-2.1` | Groundwork | `phase-1` | Not started |
<…one row per remaining slice, with its track and what it needs, as SPEC §12 gives them…>

A round is not started, in progress, built on a date, waiting for the user's approval, reviewed on a date, or approved on a date. Built means merged and checked, with its review still to come. Each follows `AGENTS.md`'s Rounds: a worktree, a merge into main, a hand-over, and the user's approval before the next one starts. When the user has set a goal, it's written here, and `AGENTS.md`'s Working toward a goal applies: rounds are built side by side where their tracks allow it, reviewed at once or in batches as `knowledge/round-review.md` §1 says, and approved by the user at the end.

## Planned work

### Phase 0: structure

The directory structure and the tooling, with an app that starts and the first version of its landing page *(if landing page)*.

- **Upstream dependencies** from SPEC §13.3 that block later rounds, each with its repository, its status and the round it blocks.
- **The folder tree** of SPEC §9.2, and `.gitignore` completed with what the tools write (`node_modules`, `dist`, `.env`, `e2e/.screens/`…).
- **The workspace:** the root `package.json` (workspaces, `examples/*` among them *(if example app)*, and the catalog, with `fast-check` for the property tests), `biome.json` (with `noRestrictedImports` for the package rules), `tsconfig.base.json`, `bunfig.toml`, and the scripts already in `scripts/`, wired in: `local-registry` and `refresh-local-deps` in the root's `scripts` (`bun run ./scripts/<name>.ts`). `run-lane.sh` needs no wiring.
- **`deps:check`:** the dependency-graph check over SPEC §9.3's arrows and module layers.
- **The packages, empty but real:** `<app>-plugin` and `<app>-ui` with their entries, `exports` and build. `<app>-ui` holds its locales, `use<App>Translation` and its provider. The plugin's own shell comes with Phase 2.
- **The packages from source:** each package's `exports` lead with the `@<app>/source` condition, and the host app turns it on.
- **The host app**, in `<framework>`, with the building blocks composed in one `compose<App>API` (SPEC §9.4), the product's plugin not yet among them, and the chosen skin loaded. It has these screens:
  - auth-ui's sign-in page;
  - *(if landing page)* the landing page at `/`, in its first version;
  - *(if no landing page)* no home page: `/` sends a visitor to sign in;
  - a signed-in page with the account's name and "Sign out", until Phase 1's shell replaces it.
- **The landing page's first version** *(if landing page)*, designed and built to `knowledge/landing-page.md`, not a placeholder:
  - the design direction of SPEC §9, set in the theme's tokens in light and dark, and written in `src/landing/README.md` with what the page adds to it;
  - the hero, with SPEC §5's headline and subhead, a visual drawn from the domain rather than an imitation of screens that don't exist yet, and "Sign in" as its action until sign-up exists;
  - only the sections that are already true, as `knowledge/landing-page.md` §6's "How it grows" says.
- **The e2e mode and `e2e/`:** the host app's e2e API over memory and fakes, seeded at startup and served by its `dev:e2e` script, a Playwright config whose `webServer` starts it, one journey signing in a seeded account, and `bun run screens` (SPEC §9's e2e subsection).

**Try it:** open the app, say what you think of the landing page and its look *(if landing page)*, and sign in with a seeded account.

**Done when:**
- a seeded account signs in under `dev:e2e` and can sign out, and an edit in `packages/` reaches the host app with no build;
- `bun run screens` captures every screen, in both themes and at both widths;
- *(if landing page)* the landing page passes `knowledge/landing-page.md` §9, for what it holds so far;
- SPEC §12's Phase 0 exit criteria hold;
- `bun run validate`, including `deps:check`, and the browser tests are green.

The user's approval of this round is a first look at the design direction *(if landing page)*. The final one comes with Phase 1, on the app's own screens.

### Phase 1: the basic UI

Every screen the kits provide, set up and wired as one well-designed product, with no product feature yet. `knowledge/ui-design.md` §6 and `knowledge/ui-copy.md` §6 say what that takes.

- **The design direction** of SPEC §9 across the host app: the theme's token values in light and dark, the type and the density, with what the user said of Phase 0's first look *(if landing page)*.
- **The shell:** the navigation, the page header, the account menu, the organization switcher and the layout on a phone.
- **auth-ui's pages:** sign-up, email verification, password reset, and the account page with its sessions, and linked accounts *(if social sign-in)*.
- **organization-ui's pages:** onboarding that creates a <tenant>, the <tenant>'s details, members, invitations and roles, in the product's words.
- **admin-ui's pages** *(if platform admin)*, guarded.
- **vault-ui's `SecretsPage`**, on each route SPEC §9 gives it: `/admin/secrets` *(if platform admin)*, `/account/secrets` *(if user secrets)*.
- **billing-ui's pages** *(if billing)*: the pricing table, checkout against billing's fake payment provider, the current plan, changing and canceling it, and invoices.
- **The activity page** *(if audit)*, showing the building blocks' own entries.
- **The emails** the building blocks send, such as the verification and the invitation, in the product's words and look.
- **Every language** SPEC §3 names, across all of it.
- **The kits' own default roles.** The product's roles and permissions, and `billing({ organizationRoles: false })` *(if billing)*, come with the plugin in Phase 2. Until then billing's plans can be bought and limit nothing, and the hand-over says so.
- **The landing page, updated** *(if landing page)*: its primary action leads where SPEC §5 says, and it gains the sections this round makes true, such as pricing *(if billing)*.
- **The seed and the journeys:** a <tenant> with an account per default role, and a browser test per flow above.

**Try it:** sign up, create a <tenant>, invite someone, change the plan *(if billing)*, switch to dark mode, and do it again on a phone.

**Done when:**
- a new user can sign up, create a <tenant> and invite a member, who can accept;
- *(if billing)* a plan is bought, changed and canceled against billing's fake payment provider;
- every page in the navigation works, and nothing in it leads nowhere;
- every screen passes `knowledge/ui-design.md` §8 and `knowledge/ui-copy.md` §8;
- `bun run validate` and the browser tests are green.

The user's approval of this round also approves the design direction, since every later screen is built on it.

### Phase 2: the product

The product's plugin, screens and business logic, one slice at a time. A slice is one thing a user can do from start to finish: its operations, its rules, its screens, its words in every language, its seed records and its tests, and what it adds to or changes on the landing page *(if landing page)*.

#### Phase 2, slice 1: the groundwork

What every other slice is built on, and nothing they don't all need.

- **The plugin shell**, laid out as `knowledge/architecture.md`'s "Inside the plugin" says, on top of `knowledge/plugin-writing.md`:
  - `plugin.ts`, `client.ts`, `init.ts` with the composition checks, and `resolve-options.ts` with the ports;
  - the constants, `error-codes.ts`, `schema.ts`, `domain/` with the lifecycle, `policies/`, and `access/` with the role table;
  - `api/create-endpoint.ts`, and `api/create-operation.ts` with enforcement;
  - `utils/entitlements.ts`, the entitlements service *(if billing)*;
  - the generated suites in `src/suites/` (SPEC §9.5).
- **The plugin composed** into `compose<App>API`, in SPEC §9.4's order, with `billing({ organizationRoles: false })` *(if billing)*. The seed moves from the kits' default roles to the product's.
- **One small thing to try,** which proves the whole path from the screen to the database: <the <tenant>'s own settings, as SPEC §12 gives them>, with its files, its tests, its journey and its seed records.

**Try it:** invite someone with one of the product's roles, sign in as them, and <see and change the small thing, or be refused, as the role allows>.

**Done when:**
- staff can be invited with the product's roles, and each role sees and does only what SPEC §4 grants it;
- *(if billing)* allowances are enforced;
- <a checkable condition for the small thing>;
- its screens pass `knowledge/ui-design.md` §8 and `knowledge/ui-copy.md` §8;
- `bun run validate` and the browser tests are green.

#### Phase 2, slice 2: <the next slice of SPEC §12>

**Track:** <its track>. **Needs:** <the slices whose operations or records it uses>. **Beside:** <the slices it can be built at the same time as, or none>.

- <files>
- <tests, with a property test for each rule in `domain/`, journey and seed records>
- <what it adds to or changes on the landing page> *(if landing page)*

**Try it:** <what the user does with it>.

**Done when:** <a checkable condition>, its screens pass both checklists, and the checks are green.

<…one section per remaining slice of SPEC §12, then any later phase's, in the same form…>

## Decisions to make

<The spec's open questions that block a round, each naming the round it blocks, with enough background for the user to answer it.>
````

## BACKLOG.md

````markdown
# Backlog

Open issues that need the user, most severe first. `AGENTS.md` says what belongs here, what each severity means and what an item holds.

## High

## Medium

## Low
````

It starts empty: what the [readiness review](readiness-review.md) leaves for the user is an open question in SPEC §13.4.

## The copied files

The agent notes are kept in this skill's [project/](project/) folder, laid out as they sit in the project, and copied byte for byte, never written by hand. Each uses `<app>`, `<App>`, `<scope>` and `<tenant>` for the names `SPEC.md` gives, so nothing in them changes from one project to the next:
- `AGENTS.md`, kept as [project/AGENTS.md](project/AGENTS.md), is the agent notes' entry point, what agents read on every turn: the files to read when, the workflow, the rounds (a worktree, a merge, a hand-over and the user's approval), working toward a goal without the user, building in parallel, deciding and asking, the one question, naming and dependencies.
- `knowledge/architecture.md`, kept as [project/knowledge/architecture.md](project/knowledge/architecture.md), is how the code is shaped in every product on the stack: the layers from the building blocks to the host app, where a piece goes, the plugin's design on top of `knowledge/plugin-writing.md` (its layout, its two import checks, ports, policies and commands, secrets as vault ids, `createOperation`, the generated suites and adding an operation), the UI package's folders, and the packages' entries. SPEC §9 holds the product's own tables, and wins where the two differ.
- `knowledge/code-standard.md`, kept as [project/knowledge/code-standard.md](project/knowledge/code-standard.md), is how every file is written: ui-kit's code standard turned toward a product, with style, structure, names and functions, comments, types, untangled code and the checklist. Its UI-only sections (accessibility, usability, styling, locales, server rendering, React, re-renders, performance) live in `knowledge/ui-writing.md`, so it doesn't repeat them.
- `knowledge/docs-writing.md`, kept as [project/knowledge/docs-writing.md](project/knowledge/docs-writing.md), is the documentation rules: better-api's and ui-kit's rules turned toward a product. TSDoc, the host app's docs and the writing rules always apply. The docs site's sections apply only when the spec has one.
- `knowledge/ui-writing.md`, kept as [project/knowledge/ui-writing.md](project/knowledge/ui-writing.md), is the component rules for `<app>-ui`: ui-kit's rules turned toward a product, with the kits reused, a folder per component group and per page, lists on `QueryPaginator`, sheets for create and update, and dialogs only to confirm.
- `knowledge/ui-design.md`, kept as [project/knowledge/ui-design.md](project/knowledge/ui-design.md), is how every screen is designed: the bar, the product's design direction, what to settle before building, hierarchy, space, type, color and motion, every state, the kits' screens made one product, the screenshot-and-improve passes, and the checklist. SPEC §9 holds the direction itself.
- `knowledge/ui-copy.md`, kept as [project/knowledge/ui-copy.md](project/knowledge/ui-copy.md), is how every word a user reads is written: the voice, the rule for each kind of text with an example, what never appears, the glossary, writing each language naturally and having a native speaker read it, the kits' words, and the checklist. SPEC §9 holds the glossary itself.
- `knowledge/landing-page.md`, kept as [project/knowledge/landing-page.md](project/knowledge/landing-page.md), is how the landing page is designed and built: the bar it must clear (the five-second test, about this product only, designed rather than assembled, convincing, true), the hero, content, business-model and style patterns the interview picks from, the message, showing the real product, the design direction, its place in the host app, speed, accessibility and search, the screenshot-and-improve passes, and the checklist. SPEC §5 holds the product's choices. When the spec has no landing page, it doesn't apply.
- `knowledge/plugin-writing.md`, kept as [project/knowledge/plugin-writing.md](project/knowledge/plugin-writing.md), is the conventions of any better-api plugin, adapted from better-api's own `knowledge/plugin-writing.md`, with admin-plugin as the reference: `plugin.ts`, `client.ts` and `init.ts`, one endpoint per file in `api/routes/` named from its path, a long handler's steps in `api/routes/helpers/`, permissions through guards, and the records reached only through an adapter. It names no product: what `<app>-plugin` adds is in `knowledge/architecture.md`.
- `knowledge/security-practices.md`, kept as [project/knowledge/security-practices.md](project/knowledge/security-practices.md), is how secure code is written: the principals, the boundaries and where they're enforced, the practices, where a fix goes, and the checklist before a security-relevant change ships.
- `knowledge/testing.md`, kept as [project/knowledge/testing.md](project/knowledge/testing.md), is the test rules: what earns a test, the plugin's test instance and generated suites, property tests for its rules, the UI package's cases and fake API, and the browser tests.
- `knowledge/round-review.md`, kept as [project/knowledge/round-review.md](project/knowledge/round-review.md), is how finished work is reviewed when the build runs toward a goal: which rounds are reviewed at once and which in a batch, the logic and its algorithms, the tests and which to prune, the flow, the screens and the effort they take, the speed, the words and their translations, and the checklist.
- `.agents/skills/plugin-writing/`, kept as [project/.agents/skills/plugin-writing/](project/.agents/skills/plugin-writing/), is the skill that writes a better-api plugin: better-api's plugins as twins, `knowledge/plugin-writing.md` and the repository's own notes as the rules, then Biome, the tests, the typecheck, the build and a cold read. It names no product either.
- `.agents/skills/security-auditing/`, kept as [project/.agents/skills/security-auditing/](project/.agents/skills/security-auditing/), is the security review and audit procedure, adapted to better-api from Cloudflare's security-audit skill. Its `SKILL.md` holds what counts as a finding, the modes, safety while reviewing, validation, severity, recording and the anti-patterns, and its `references/full-audit.md` a full audit.
- `.agents/skills/write-code/`, kept as [project/.agents/skills/write-code/](project/.agents/skills/write-code/), is the skill that writes the code outside the plugin: the UI package's components, hooks, lib, locales and tests, the host app's wiring, e2e mode and landing page, the example app when the spec has one, the browser tests and the workspace scripts. Its twins are the repository's own files once they exist, and organization-ui's until then. It reads `knowledge/code-standard.md` and the rules for the change's kind, writes in React 19's idiom, runs Biome, the typecheck, the tests and the build, and walks the checklists. It hands plugin work to `plugin-writing` and docs to `write-docs`.
- `.agents/skills/write-docs/`, kept as [project/.agents/skills/write-docs/](project/.agents/skills/write-docs/), is the skill that writes or reviews the docs to `knowledge/docs-writing.md`: the TSDoc and OpenAPI text the reference is generated from, the host app's docs and, only when the spec has a docs site, its pages, previews and examples, with better-api's, ui-kit's and organization-ui's docs as twins until the repository has its own. It checks each claim against the code before it ships.
- `.agents/skills/unslop/`, kept as [project/.agents/skills/unslop/](project/.agents/skills/unslop/), is the skill `write-code`, `write-docs` and `plugin-writing` each end on, run on the diff before every commit: it removes comments that restate the code, filler TSDoc and JSDoc, defensive checks for impossible cases, one-caller helpers and vague names from a diff, by `knowledge/code-standard.md` §3 and `knowledge/docs-writing.md` §4, without changing behavior.
- `.agents/skills/local-registry/`, kept as [project/.agents/skills/local-registry/](project/.agents/skills/local-registry/), is the skill for the workspace scripts below: publishing the project's packages to the local Verdaccio with `local-registry`, what it stages and needs (a built `dist`, a token), and picking up a republished package with `refresh-local-deps`, including in an app of another repository.
- `.claude/agents/react-expert.md`, kept as [project/.claude/agents/react-expert.md](project/.claude/agents/react-expert.md), is the subagent `write-code` asks to review a change to React code, wherever it is in the repository. It proves every claim, considers every change's performance impact, answers React questions too, and changes nothing unless told to fix. Its instructions, its knowledge and its settled decisions are in `.agents/experts/react/`, kept as [project/.agents/experts/react/](project/.agents/experts/react/): `expert.md`, `knowledge.md` (React 19 as the docs write it, how the product is built on it, and the review checklist) and `decisions.md`, which starts with what the rules settle and grows as reviews settle more.
- `.claude/agents/log-reader.md`, kept as [project/.claude/agents/log-reader.md](project/.claude/agents/log-reader.md), is the subagent `AGENTS.md`'s "Keeping output small" hands noisy output to: a full test log, build, typecheck, lint or browser-test output. It runs on Haiku with only Read and Bash, knows the patterns of bun test, the typecheck, the build, Biome and Playwright, and reports the result, each failure with its `file:line` and exact error, and nothing else. It's kept here, unlike `.claude/skills`, because Claude Code reads subagents only from the `.claude/agents/` of the folder it starts in, never a nested one.

So are the workspace scripts, kept in [project/scripts/](project/scripts/) and copied into the project's `scripts/`:
- `local-registry.ts` publishes the project's packages to the local registry, from the staged copies `stage-package.ts` makes;
- `refresh-local-deps.ts` picks up a package republished there, in the scopes `local-scopes.ts` names;
- `run-lane.sh` lets several agents share one computer: a lane for small commands and one for heavy ones, each running one at a time, across every worktree. It needs `flock`, which Linux has and macOS gets from Homebrew.

They name no package of the project's: the project's own scopes are read from `packages/*/package.json`, and only `local-scopes.ts` names the scopes better-api and the UI kits publish under. Phase 0 wires them in ([TODO.md](#todomd)).

Three entries are created when copying, not kept here:
- `CLAUDE.md` holds one line, `@AGENTS.md`, so Claude Code, which reads `CLAUDE.md`, loads `AGENTS.md`. It's the project's only `CLAUDE.md`. If this skill kept it, Claude Code would load it as this repository's own instructions.
- `.claude/skills` is a symbolic link to `../.agents/skills`, so Claude Code finds the skills there. It's made in the project for the same reason: Claude Code also picks up a `.claude/skills` folder nested below where it works, so a link kept here would offer the project's skills as this repository's own.
- `.gitignore` holds `.claude/worktrees/`, where each round's worktree goes, from the first commit, since Phase 0 is itself built in one. The line is added to a `.gitignore` that's already there. Phase 0 adds the rest.

`UNTANGLE.md` and `REVIEW.md`, which earlier versions of this skill copied, are no longer generated. `AGENTS.md` keeps a short "Untangled code" section that states the one question, and `knowledge/code-standard.md` §5 says how to spot a tangle and fix it.

Copy them all and create the three entries. The commands run the same in bash and zsh, and `"$skill/."` copies the folder's contents, its dotfolders included:

```bash
skill=<this skill's directory>/references/project
project=<project>
cp -R "$skill/." "$project/"
printf '@AGENTS.md\n' > "$project/CLAUDE.md"
mkdir -p "$project/.claude" && ln -s ../.agents/skills "$project/.claude/skills"
grep -qxF '.claude/worktrees/' "$project/.gitignore" 2>/dev/null || printf '\n.claude/worktrees/\n' >> "$project/.gitignore"
```

Then check them. The check prints `copy check failed` and exits non-zero when a copied file isn't byte for byte the skill's (`diff` names it), when `CLAUDE.md` holds anything but `@AGENTS.md`, when `.gitignore` doesn't list the worktrees, or when `.claude/skills` isn't the link or doesn't reach the skills:

```bash
diff -q "$skill/AGENTS.md" "$project/AGENTS.md" &&
  diff -rq "$skill/knowledge" "$project/knowledge" &&
  diff -rq "$skill/.agents" "$project/.agents" &&
  diff -rq "$skill/.claude/agents" "$project/.claude/agents" &&
  diff -rq "$skill/scripts" "$project/scripts" &&
  [ "$(cat "$project/CLAUDE.md")" = '@AGENTS.md' ] &&
  grep -qxF '.claude/worktrees/' "$project/.gitignore" &&
  [ "$(readlink "$project/.claude/skills")" = '../.agents/skills' ] &&
  diff -rq "$skill/.agents/skills" "$project/.claude/skills" &&
  echo 'copy check passed' || { echo 'copy check failed'; false; }
```

A change to any of them is made in this skill's copy, never in the project.
