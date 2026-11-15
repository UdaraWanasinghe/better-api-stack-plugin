# The other project files

Templates for `CLAUDE.md`, `TODO.md` and `BACKLOG.md`, and the rules for `DOCS.md` and `COMPONENTS.md`. Replace every `<placeholder>`. For a part that's out of scope, drop what names it, as [architecture.md](architecture.md)'s introduction says: a tagged line, or the tagged clause in a line. Remove the tags from what stays. The section numbers they cite are the ones [spec-template.md](spec-template.md) fixes.

## Contents
- [CLAUDE.md](#claudemd)
- [TODO.md](#todomd)
- [BACKLOG.md](#backlogmd)
- [DOCS.md and COMPONENTS.md](#docsmd-and-componentsmd)

## CLAUDE.md

**Keep it short.** An agent reads it on every turn, so point to the spec rather than restating it. Include the **Comments** and **Tests** sections only if the user chose those additions in the interview. Use the spec's folder names throughout, and replace the regulation and convention examples in Comments with the product's own, or drop those.

````markdown
# <app>

<Product>, <one line on what it is>, built on better-api.
- `SPEC.md` is the design: why it's shaped the way it is, and the decisions behind it (§13.5).

**Read `SPEC.md` §5.0 (shared record rules) and §9 (architecture) before writing code in `packages/`.**
- Route files follow better-api's `packages/CLAUDE.md`.
- Components follow `COMPONENTS.md`.
- Docs and TSDoc follow `DOCS.md`.
- Tests follow better-api's conventions: `bun:test`, `test` not `it`, values and whole refusals asserted, one behaviour per test.

Run `bun run validate` green before each commit. Commit on main. Never open a pull request. Never add `Co-Authored-By` or other attribution lines to commits.

## Untangled from the first line

Every structural choice answers one question: **should these pieces change together?**
- Pieces that change together live together.
- Pieces that change for different reasons stay untied.
- Everything depends on what changes less.

Where each kind of change goes:

| You're adding | It goes |
| --- | --- |
| A business rule | `<app>-plugin`. A screen goes in `<app>-ui`, wiring in `apps/<app>-app`. |
| An operation | Its policy first, in `policies/` (SPEC §9.5), keyed by surface and name, then its route through the kernel's `createOperation`. The policy is the only place its requirement, effect, writes, capability flag, allowance and activity action are written. It holds one fixed requirement: if the requirement would depend on a record's state or type, split the operation. |
| Pure domain logic | `domain/`: imported by both the plugin and `<app>-ui` |
| A fixed value (a threshold, a lifetime, a window, a limit, an enum) | `constants/`, its one home |
| Code that touches a building block | Only the folders SPEC §9.3's folder table lets reach that block |
| Something the kernel needs from a module | A port the kernel declares and `plugin.ts` fills. The kernel never imports a module. |
| A database hook | The module whose rule it enforces, in its `hooks.ts` |
| A read of a lower-layer module | Its `queries.ts`. A module reads only the layers below it (SPEC §9.3). |
| A read spanning modules, or needing a higher layer | An aggregate in `aggregates/` |
| A write changing several modules' records | A workflow in `workflows/`, calling each module's `commands.ts`. Its requirement is computed from the commands it calls. |
| A value other records already determine | Derived when read (SPEC §5.0) |
| A relationship | Stored once, on the child. References point down the layers. |
| A field *(if portal)* | Declared with its `audience` in the schema; customer views follow from it |
| A record type | Classified by its kind (SPEC §5.0). It reuses `history/` for its lifecycle; domain statuses sit beside it. |
| A user-facing word | `<app>-ui`'s `<app>` namespace. The API returns codes and numbers. |
| A design decision that changes SPEC §13.5 | The spec, in the same commit |

Check the imports with `bun run deps:check`, which Phase 0 adds and `validate` runs. It fails on any import against SPEC §9.3's arrows, and on any cycle.

## Special cases are design signals

Each of these marks a requirement the design hasn't absorbed yet:
- an `if` on one role, entity, value or plan;
- a parameter only one caller understands;
- an option or setting for something that never varies;
- a second copy of a list, enum, threshold or rule;
- a retry, a sleep, a swallowed error or a skipped test;
- a check every caller must remember to make.

When code reaches for one, find the general rule that makes it unnecessary, and change the design (and SPEC) to hold it. A special case that genuinely stays goes in SPEC §13.6 (special cases kept), with its reason.

## Comments

Comment the world outside the code: a provider's behaviour, a domain convention, a regulation, the reason a workaround exists. A workaround's comment leaves with the workaround. The code itself says what it does and in what order.

## Tests

A test earns its place by failing on a real regression, and only then.
- **Test behaviour through public surfaces:** operations through the typed client (`getTestInstance`), `./domain` functions, and components through their `*.cases.tsx`.
- **Extend the generated suites** (SPEC §9.5) rather than writing per-endpoint copies.
- **A test that mirrors the implementation, reaches into internals, or passes whatever the code does is deleted.** A test that fails on a correct value is fixed to assert behaviour.
````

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

## DOCS.md and COMPONENTS.md

Both are kept in this skill and copied byte for byte, never written by hand:
- `DOCS.md`, kept as [DOCS.md](DOCS.md), is the documentation rules: better-api's and ui-kit's rules turned toward a product. TSDoc, the host app's docs and the writing rules always apply. The docs site's sections apply only when the spec has one.
- `COMPONENTS.md`, kept as [COMPONENTS.md](COMPONENTS.md), is the component rules for `<app>-ui`: ui-kit's rules turned toward a product, with the kits reused, a folder per component group and per page, lists on `QueryPaginator`, sheets for create and update, and dialogs only to confirm.

Copy them, and check them:

```bash
cp <this skill's directory>/references/DOCS.md <project>/DOCS.md
cp <this skill's directory>/references/COMPONENTS.md <project>/COMPONENTS.md
cmp <this skill's directory>/references/DOCS.md <project>/DOCS.md && cmp <this skill's directory>/references/COMPONENTS.md <project>/COMPONENTS.md
```

A change to either is made in this skill's copy, never in the project.
