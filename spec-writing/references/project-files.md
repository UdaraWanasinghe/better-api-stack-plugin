# The other project files

Templates for `TODO.md` and `BACKLOG.md`, and the rules for the files copied as they are: `CLAUDE.md`, `DOCS.md`, `DESIGN.md`, `PLUGINS.md`, `REVIEW.md`, `SECURITY.md`, `TEST.md` and `UNTANGLE.md`. In a template, replace every `<placeholder>`. For a part that's out of scope, drop what names it, as [architecture.md](architecture.md)'s introduction says: a tagged line, or the tagged clause in a line. Remove the tags from what stays. The section numbers they cite are the ones [spec-template.md](spec-template.md) fixes.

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

Every phase follows `CLAUDE.md`.

## Planned work

### Phase 0: foundations

- **Upstream dependencies** from SPEC §13.3 that block later phases, each with its repository and status.
- **The folder tree** of SPEC §9.2.
- **The workspace:** the root `package.json` (workspaces, catalog), `biome.json` (with `noRestrictedImports` for the package rules), `tsconfig.base.json`, `bunfig.toml`, and the scripts already in `scripts/`, wired in: `local-registry`, `refresh-local-deps` and `release` in the root's `scripts` (`bun run ./scripts/<name>.ts`), and `preload = ["./scripts/test-preload.ts"]` under `[test]` in `bunfig.toml`.
- **`deps:check`:** the dependency-graph check over SPEC §9.3's arrows and module layers.
- **The plugin shell**, laid out as `PLUGINS.md` says:
  - `plugin.ts`, `client.ts`, `init.ts` with the composition checks, and `resolve-options.ts` with the ports;
  - the constants, `error-codes.ts`, `schema.ts`, `domain/` with the lifecycle, `policies/`, and `access/` with the role table;
  - `api/create-endpoint.ts`, and `api/create-operation.ts` with enforcement;
  - `utils/entitlements.ts`, the entitlements service *(if billing)*;
  - the generated suites in `src/suites/` (SPEC §9.5).
- **The host app** composed with the building blocks, in `<framework>`. The kits' auth and organization pages, and admin's *(if platform admin)*, are on routes.

**Done when:**
- a tenant can be created, and staff invited with the product's roles;
- *(if billing)* a plan is bought in the billing simulator and allowances are enforced;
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

Open issues, most severe first. `CLAUDE.md` says what each severity means and what an item holds.

## High

## Medium

## Low
````

Add the items the [readiness review](readiness-review.md) sends here, each under its severity, as the project's `CLAUDE.md` says.

## The copied files

Eight files are kept in this skill and copied byte for byte, never written by hand. Each uses `<app>`, `<App>`, `<scope>` and `<tenant>` for the names `SPEC.md` gives, so nothing in them changes from one project to the next:
- `CLAUDE.md`, kept as [CLAUDE.project.md](CLAUDE.project.md), is what agents read on every turn: the files to read when, the workflow, the one question, code style, naming, doc comments and dependencies. It's named apart here so Claude Code doesn't load it as this repository's own instructions.
- `DOCS.md`, kept as [DOCS.md](DOCS.md), is the documentation rules: better-api's and ui-kit's rules turned toward a product. TSDoc, the host app's docs and the writing rules always apply. The docs site's sections apply only when the spec has one.
- `DESIGN.md`, kept as [DESIGN.md](DESIGN.md), is the component rules for `<app>-ui`: ui-kit's rules turned toward a product, with the kits reused, a folder per component group and per page, lists on `QueryPaginator`, sheets for create and update, and dialogs only to confirm.
- `PLUGINS.md`, kept as [PLUGINS.md](PLUGINS.md), is the plugin conventions for `<app>-plugin`, taken from better-api's own plugins: `plugin.ts`, `client.ts` and `init.ts`, one endpoint per file in `api/routes/` built by `createOperation`, a long handler's steps in `api/routes/helpers/`, and the records reached only through `adapter/`.
- `UNTANGLE.md`, kept as [UNTANGLE.md](UNTANGLE.md), is the rules that keep the code untangled, on top of better-api's conventions: where each kind of change goes, the tangles to spot in code and the fix each has, special cases as design signals, comments, and how to fix a tangle.
- `SECURITY.md`, kept as [SECURITY.md](SECURITY.md), is the security review and audit rules, adapted to better-api from Cloudflare's security-audit skill: what counts as a finding, safety while reviewing, the map of principals and boundaries, what to check, a full audit, validation, severity, and fixing and recording.
- `REVIEW.md`, kept as [REVIEW.md](REVIEW.md), is the instructions for Claude Code's Code Review on a pull request: what's Important and what's a Nit in this stack, the evidence a finding needs, a cap on Nits, what to skip, and the checks every pull request gets. Code Review reads it from the default branch, and applies its skip list, Nit cap and lowered severities only when that branch is protected. The local `/code-review` command reads `CLAUDE.md` but not `REVIEW.md`, so `CLAUDE.md` points reviews at it.
- `TEST.md`, kept as [TEST.md](TEST.md), is the test rules: what earns a test, the plugin's test instance and generated suites, the UI package's cases and fake API, and the browser tests.

So are the workspace scripts, kept in [scripts/](scripts/) and copied into the project's `scripts/`:
- `local-registry.ts` publishes the project's packages to the local registry, and `refresh-local-deps.ts` picks up a package republished there;
- `release.ts` builds the source releases, which leave the eight files above, as Recipes, out of the `standard` tier;
- `test-preload.ts` is the tests' preload;
- `dist-only-packages.ts` and `local-scopes.ts` are what they share.

They name no package of the project's: the project's own scopes are read from `packages/*/package.json`, and only `local-scopes.ts` names the scopes better-api and the UI kits publish under. Phase 0 wires them in ([TODO.md](#todomd)).

Copy them all, and check them:

```bash
skill=<this skill's directory>/references
cp "$skill/CLAUDE.project.md" <project>/CLAUDE.md
cp "$skill/DOCS.md" "$skill/DESIGN.md" "$skill/PLUGINS.md" "$skill/REVIEW.md" "$skill/SECURITY.md" "$skill/TEST.md" "$skill/UNTANGLE.md" <project>/
mkdir -p <project>/scripts && cp "$skill"/scripts/*.ts <project>/scripts/
cmp "$skill/CLAUDE.project.md" <project>/CLAUDE.md && cmp "$skill/DOCS.md" <project>/DOCS.md && cmp "$skill/DESIGN.md" <project>/DESIGN.md && cmp "$skill/PLUGINS.md" <project>/PLUGINS.md && cmp "$skill/REVIEW.md" <project>/REVIEW.md && cmp "$skill/SECURITY.md" <project>/SECURITY.md && cmp "$skill/TEST.md" <project>/TEST.md && cmp "$skill/UNTANGLE.md" <project>/UNTANGLE.md && diff -rq "$skill/scripts" <project>/scripts
```

A change to any of them is made in this skill's copy, never in the project.
