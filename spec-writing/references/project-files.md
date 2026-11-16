# The other project files

Templates for `TODO.md` and `BACKLOG.md`, and the rules for the files copied as they are: `CLAUDE.md`, `DOCS.md`, `COMPONENTS.md` and `TEST.md`. In a template, replace every `<placeholder>`. For a part that's out of scope, drop what names it, as [architecture.md](architecture.md)'s introduction says: a tagged line, or the tagged clause in a line. Remove the tags from what stays. The section numbers they cite are the ones [spec-template.md](spec-template.md) fixes.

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

<YYYY-MM-DD>: the spec is written and audited. No code exists yet. Start at Phase 0.

Every phase follows `CLAUDE.md`.

## Planned work

### Phase 0: foundations

- **Upstream dependencies** from SPEC §13.3 that block later phases, each with its repository and status.
- **The folder tree** of SPEC §9.2.
- **The workspace:** the root `package.json` (workspaces, catalog), `biome.json` (with `noRestrictedImports` for the package rules), `tsconfig.base.json`, `bunfig.toml`, and the scripts copied from a sibling repository (`local-registry.ts`, `refresh-local-deps.ts`, `release.ts`, `test-preload.ts`).
- **`deps:check`:** the dependency-graph check over SPEC §9.3's arrows and module layers.
- **The plugin shell:**
  - `constants/`, `domain/`, `policies/`, `history/`;
  - `kernel/`: `createOperation`, enforcement, the role table, entitlements, ports;
  - the generated suites (SPEC §9.5);
  - `init`'s composition checks.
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

Open issues, most severe first. High: broken behaviour or a failing check. Medium: costs time or tokens on every run. Low: the rest.

## High

## Medium

## Low
````

Add the items [audit-prompts.md](audit-prompts.md) sends here, each under its severity. For each item, give where it is, how it was found, and a suggested fix.

## The copied files

Four files are kept in this skill and copied byte for byte, never written by hand. Each uses `<app>`, `<App>` and `<scope>` for the names `SPEC.md` gives, so nothing in them changes from one project to the next:
- `CLAUDE.md`, kept as [CLAUDE.project.md](CLAUDE.project.md), is the rules agents follow while building: where each change goes, special cases as design signals, endpoint route files, code style, comments, and the workflow. It's named apart here so Claude Code doesn't load it as this repository's own instructions.
- `DOCS.md`, kept as [DOCS.md](DOCS.md), is the documentation rules: better-api's and ui-kit's rules turned toward a product. TSDoc, the host app's docs and the writing rules always apply. The docs site's sections apply only when the spec has one.
- `COMPONENTS.md`, kept as [COMPONENTS.md](COMPONENTS.md), is the component rules for `<app>-ui`: ui-kit's rules turned toward a product, with the kits reused, a folder per component group and per page, lists on `QueryPaginator`, sheets for create and update, and dialogs only to confirm.
- `TEST.md`, kept as [TEST.md](TEST.md), is the test rules: what earns a test, the plugin's test instance and generated suites, the UI package's cases and fake API, and the browser tests.

Copy them, and check them:

```bash
skill=<this skill's directory>/references
cp "$skill/CLAUDE.project.md" <project>/CLAUDE.md
cp "$skill/DOCS.md" "$skill/COMPONENTS.md" "$skill/TEST.md" <project>/
cmp "$skill/CLAUDE.project.md" <project>/CLAUDE.md && cmp "$skill/DOCS.md" <project>/DOCS.md && cmp "$skill/COMPONENTS.md" <project>/COMPONENTS.md && cmp "$skill/TEST.md" <project>/TEST.md
```

A change to any of them is made in this skill's copy, never in the project.
