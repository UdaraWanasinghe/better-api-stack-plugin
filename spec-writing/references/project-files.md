# The other project files

Templates for `TODO.md` and `BACKLOG.md`, and the rules for the files copied as they are: `AGENTS.md`, the rules in `knowledge/` and the skills in `.agents/skills/` and the agents in `.claude/agents/`, with `CLAUDE.md` and `.claude/skills` created beside them. In a template, replace every `<placeholder>`. For a part that's out of scope, drop what names it, as [architecture.md](architecture.md)'s introduction says: a tagged line, or the tagged clause in a line. Remove the tags from what stays. The section numbers they cite are the ones [spec-template.md](spec-template.md) fixes.

## Contents
- [TODO.md](#todomd)
- [BACKLOG.md](#backlogmd)
- [The copied files](#the-copied-files)

## TODO.md

The plan for building what the spec describes: the phases and build steps of SPEC §12, in its order and with its numbers, each listing its files, its tests and a **Done when** line. Phase 0's contents below are what every project's foundations hold.

````markdown
# To do

The plan for building <Product>, as [SPEC.md](SPEC.md) specifies it.

## Where things stand

<YYYY-MM-DD>: the spec is written and reviewed. No code exists yet. Start at Phase 0.

Every phase follows `AGENTS.md`.

## Planned work

### Phase 0: foundations

- **Upstream dependencies** from SPEC §13.3 that block later phases, each with its repository and status.
- **The folder tree** of SPEC §9.2.
- **The workspace:** the root `package.json` (workspaces, `examples/*` among them *(if example app)*, and the catalog), `biome.json` (with `noRestrictedImports` for the package rules), `tsconfig.base.json`, `bunfig.toml`, and the scripts already in `scripts/`, wired in: `local-registry` and `refresh-local-deps` in the root's `scripts` (`bun run ./scripts/<name>.ts`).
- **`deps:check`:** the dependency-graph check over SPEC §9.3's arrows and module layers.
- **The plugin shell**, laid out as `knowledge/architecture.md`'s "Inside the plugin" says, on top of `knowledge/plugin-writing.md`:
  - `plugin.ts`, `client.ts`, `init.ts` with the composition checks, and `resolve-options.ts` with the ports;
  - the constants, `error-codes.ts`, `schema.ts`, `domain/` with the lifecycle, `policies/`, and `access/` with the role table;
  - `api/create-endpoint.ts`, and `api/create-operation.ts` with enforcement;
  - `utils/entitlements.ts`, the entitlements service *(if billing)*;
  - the generated suites in `src/suites/` (SPEC §9.5).
- **The host app** composed with the building blocks in one `compose<App>API` (SPEC §9.4), in `<framework>`. The kits' auth and organization pages, and admin's *(if platform admin)*, are on routes.
- **The packages from source:** each package's `exports` lead with the `@<app>/source` condition, and the host app turns it on.
- **The e2e mode and `e2e/`:** the host app's e2e API over memory and fakes, seeded at startup and served by its `dev:e2e` script, and a Playwright config whose `webServer` starts it, with one journey signing in a seeded account.

**Done when:**
- a tenant can be created, and staff invited with the product's roles;
- *(if billing)* a plan is bought in the billing simulator and allowances are enforced;
- a seeded account signs in under `dev:e2e`, and an edit in `packages/` reaches the host app with no build;
- SPEC §12's Phase 0 exit criteria hold;
- `bun run validate`, including `deps:check`, is green.

### Phase 1, step 1: <the first build step of SPEC §12>
- <files>
- <tests>

**Done when:** <a checkable condition>.

<…one section per remaining build step of SPEC §12, then any later phase…>

## Decisions to make

<The spec's open questions that block a phase, each naming the phase it blocks.>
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
- `AGENTS.md`, kept as [project/AGENTS.md](project/AGENTS.md), is the agent notes' entry point, what agents read on every turn: the files to read when, the workflow, the one question, naming and dependencies.
- `knowledge/architecture.md`, kept as [project/knowledge/architecture.md](project/knowledge/architecture.md), is how the code is shaped in every product on the stack: the layers from the building blocks to the host app, where a piece goes, the plugin's design on top of `knowledge/plugin-writing.md` (its layout, its two import checks, ports, policies and commands, secrets as vault ids, the operation factory, the generated suites and adding an operation), the UI package's folders, and the packages' entries. SPEC §9 holds the product's own tables, and wins where the two differ.
- `knowledge/code-standard.md`, kept as [project/knowledge/code-standard.md](project/knowledge/code-standard.md), is how every file is written: ui-kit's code standard turned toward a product, with style, structure, names and functions, comments, types, untangled code and the checklist. Its UI-only sections (accessibility, usability, styling, locales, server rendering, React, re-renders, performance) live in `knowledge/ui-writing.md`, so it doesn't repeat them.
- `knowledge/docs-writing.md`, kept as [project/knowledge/docs-writing.md](project/knowledge/docs-writing.md), is the documentation rules: better-api's and ui-kit's rules turned toward a product. TSDoc, the host app's docs and the writing rules always apply. The docs site's sections apply only when the spec has one.
- `knowledge/ui-writing.md`, kept as [project/knowledge/ui-writing.md](project/knowledge/ui-writing.md), is the component rules for `<app>-ui`: ui-kit's rules turned toward a product, with the kits reused, a folder per component group and per page, lists on `QueryPaginator`, sheets for create and update, and dialogs only to confirm.
- `knowledge/landing-page.md`, kept as [project/knowledge/landing-page.md](project/knowledge/landing-page.md), is how the landing page is designed and built: the bar it must clear (the five-second test, about this product only, designed rather than assembled, convincing, true), the hero, content, business-model and style patterns the interview picks from, the message, showing the real product, the design direction, its place in the host app, speed, accessibility and search, the screenshot-and-improve passes, and the checklist. SPEC §5 holds the product's choices. When the spec has no landing page, it doesn't apply.
- `knowledge/plugin-writing.md`, kept as [project/knowledge/plugin-writing.md](project/knowledge/plugin-writing.md), is the conventions of any better-api plugin, adapted from better-api's own `knowledge/plugin-writing.md`, with admin-plugin as the reference: `plugin.ts`, `client.ts` and `init.ts`, one endpoint per file in `api/routes/` named from its path, a long handler's steps in `api/routes/helpers/`, permissions through guards, and the records reached only through an adapter. It names no product: what `<app>-plugin` adds is in `knowledge/architecture.md`.
- `knowledge/security-practices.md`, kept as [project/knowledge/security-practices.md](project/knowledge/security-practices.md), is how secure code is written: the principals, the boundaries and where they're enforced, the practices, where a fix goes, and the checklist before a security-relevant change ships.
- `knowledge/testing.md`, kept as [project/knowledge/testing.md](project/knowledge/testing.md), is the test rules: what earns a test, the plugin's test instance and generated suites, the UI package's cases and fake API, and the browser tests.
- `.agents/skills/plugin-writing/`, kept as [project/.agents/skills/plugin-writing/](project/.agents/skills/plugin-writing/), is the skill that writes a better-api plugin: better-api's plugins as twins, `knowledge/plugin-writing.md` and the repository's own notes as the rules, then Biome, the tests, the typecheck, the build and a cold read. It names no product either.
- `.agents/skills/security-auditing/`, kept as [project/.agents/skills/security-auditing/](project/.agents/skills/security-auditing/), is the security review and audit procedure, adapted to better-api from Cloudflare's security-audit skill. Its `SKILL.md` holds what counts as a finding, the modes, safety while reviewing, validation, severity, recording and the anti-patterns, and its `references/full-audit.md` a full audit.
- `.agents/skills/write-code/`, kept as [project/.agents/skills/write-code/](project/.agents/skills/write-code/), is the skill that writes the code outside the plugin: the UI package's components, hooks, lib, locales and tests, the host app's wiring, e2e mode and landing page, the example app when the spec has one, the browser tests and the workspace scripts. Its twins are the repository's own files once they exist, and organization-ui's until then. It reads `knowledge/code-standard.md` and the rules for the change's kind, writes in React 19's idiom, runs Biome, the typecheck, the tests and the build, and walks the checklists. It hands plugin work to `plugin-writing` and docs to `write-docs`.
- `.agents/skills/write-docs/`, kept as [project/.agents/skills/write-docs/](project/.agents/skills/write-docs/), is the skill that writes or reviews the docs to `knowledge/docs-writing.md`: the TSDoc and OpenAPI text the reference is generated from, the host app's docs and, only when the spec has a docs site, its pages, previews and examples, with better-api's, ui-kit's and organization-ui's docs as twins until the repository has its own. It checks each claim against the code before it ships.
- `.agents/skills/unslop/`, kept as [project/.agents/skills/unslop/](project/.agents/skills/unslop/), is the skill `write-code`, `write-docs` and `plugin-writing` each end on, run on the diff before every commit: it removes comments that restate the code, filler TSDoc and JSDoc, defensive checks for impossible cases, one-caller helpers and vague names from a diff, by `knowledge/code-standard.md` §3 and `knowledge/docs-writing.md` §4, without changing behavior.
- `.agents/skills/local-registry/`, kept as [project/.agents/skills/local-registry/](project/.agents/skills/local-registry/), is the skill for the workspace scripts below: publishing the project's packages to the local Verdaccio with `local-registry`, what it stages and needs (a built `dist`, a token), and picking up a republished package with `refresh-local-deps`, including in an app of another repository.
- `.claude/agents/react-expert.md`, kept as [project/.claude/agents/react-expert.md](project/.claude/agents/react-expert.md), is the subagent `write-code` asks to review a change to React code: `<app>-ui`'s components, hooks and providers, the host app's React code, the example app when the spec has one, and docs-examples. It answers React questions too, and changes nothing unless told to fix. Its instructions, its knowledge and its settled decisions are in `.agents/experts/react/`, kept as [project/.agents/experts/react/](project/.agents/experts/react/): `expert.md`, `knowledge.md` (React 19 as the docs write it, how the product is built on it, and the review checklist) and `decisions.md`, which starts with what the rules settle and grows as reviews settle more.
- `.claude/agents/log-reader.md`, kept as [project/.claude/agents/log-reader.md](project/.claude/agents/log-reader.md), is the subagent `AGENTS.md`'s "Keeping output small" hands noisy output to: a full test log, build, typecheck, lint or browser-test output. It runs on Haiku with only Read and Bash, knows the patterns of bun test, the typecheck, the build, Biome and Playwright, and reports the result, each failure with its `file:line` and exact error, and nothing else. It's kept here, unlike `.claude/skills`, because Claude Code reads subagents only from the `.claude/agents/` of the folder it starts in, never a nested one.

So are the workspace scripts, kept in [project/scripts/](project/scripts/) and copied into the project's `scripts/`:
- `local-registry.ts` publishes the project's packages to the local registry, from the staged copies `stage-package.ts` makes;
- `refresh-local-deps.ts` picks up a package republished there, in the scopes `local-scopes.ts` names.

They name no package of the project's: the project's own scopes are read from `packages/*/package.json`, and only `local-scopes.ts` names the scopes better-api and the UI kits publish under. Phase 0 wires them in ([TODO.md](#todomd)).

Two entries are created when copying, not kept here:
- `CLAUDE.md` holds one line, `@AGENTS.md`, so Claude Code, which reads `CLAUDE.md`, loads `AGENTS.md`. It's the project's only `CLAUDE.md`. If this skill kept it, Claude Code would load it as this repository's own instructions.
- `.claude/skills` is a symbolic link to `../.agents/skills`, so Claude Code finds the skills there. It's made in the project for the same reason: Claude Code also picks up a `.claude/skills` folder nested below where it works, so a link kept here would offer the project's skills as this repository's own.

`UNTANGLE.md` and `REVIEW.md`, which earlier versions of this skill copied, are no longer generated. `AGENTS.md` keeps a short "Untangled code" section that states the one question, and `knowledge/code-standard.md` §5 says how to spot a tangle and fix it.

Copy them all and create the two entries. The commands run the same in bash and zsh, and `"$skill/."` copies the folder's contents, its dotfolders included:

```bash
skill=<this skill's directory>/references/project
project=<project>
cp -R "$skill/." "$project/"
printf '@AGENTS.md\n' > "$project/CLAUDE.md"
mkdir -p "$project/.claude" && ln -s ../.agents/skills "$project/.claude/skills"
```

Then check them. The check prints `copy check failed` and exits non-zero when a copied file isn't byte for byte the skill's (`diff` names it), when `CLAUDE.md` holds anything but `@AGENTS.md`, or when `.claude/skills` isn't the link or doesn't reach the skills:

```bash
diff -q "$skill/AGENTS.md" "$project/AGENTS.md" &&
  diff -rq "$skill/knowledge" "$project/knowledge" &&
  diff -rq "$skill/.agents" "$project/.agents" &&
  diff -rq "$skill/.claude/agents" "$project/.claude/agents" &&
  diff -rq "$skill/scripts" "$project/scripts" &&
  [ "$(cat "$project/CLAUDE.md")" = '@AGENTS.md' ] &&
  [ "$(readlink "$project/.claude/skills")" = '../.agents/skills' ] &&
  diff -rq "$skill/.agents/skills" "$project/.claude/skills" &&
  echo 'copy check passed' || { echo 'copy check failed'; false; }
```

A change to any of them is made in this skill's copy, never in the project.
