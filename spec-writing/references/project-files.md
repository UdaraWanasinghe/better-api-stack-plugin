# The other project files

Templates for `CLAUDE.md`, `TODO.md` and `BACKLOG.md`, and the rules for `DOCS.md` and `COMPONENTS.md`. Replace every `<placeholder>`. Section references (§5.0, §9.3) must match the spec as written, so check them after the spec's final audit round, not before.

## Contents
- [CLAUDE.md](#claudemd)
- [TODO.md](#todomd)
- [BACKLOG.md](#backlogmd)
- [DOCS.md and COMPONENTS.md](#docsmd-and-componentsmd)

## CLAUDE.md

**Keep it short.** An agent reads it on every turn, so point to the spec rather than restating it. Include the **Comments** and **Tests** sections only if the user chose those additions in the interview. Replace the domain examples (`domain/` and the regulation and convention examples in Comments) with the product's own, or drop them.

````markdown
# <app>

<Product>, <one line on what it is>, built on better-api.
- `SPEC.md` is the design: why it's shaped the way it is, and the decisions behind it (§<decisions>).

**Read `SPEC.md` §5.0 (shared record rules) and §9 (architecture) before writing code in `packages/`.**
- Route files follow better-api's `packages/CLAUDE.md`.
- Components follow `COMPONENTS.md`.
- Docs and TSDoc follow `DOCS.md`.

Commit on main. Never open a pull request. Never add `Co-Authored-By` or other attribution lines to commits.

## Untangled from the first line

Every structural choice answers one question: **should these pieces change together?**
- Pieces that change together live together.
- Pieces that change for different reasons stay untied.
- Everything depends on what changes less.

Where each kind of change goes:

| You're adding | It goes |
| --- | --- |
| A business rule | `<app>-plugin`. A screen goes in `<app>-ui`, wiring in `apps/<app>-app`. |
| An operation | Its policy first, in `policies/` (SPEC §<9.5>), keyed by surface and name, then its route through the kernel's `createOperation`. The policy is the only place its requirement, effect, writes, capability flag, allowance and activity action are written. It holds one fixed requirement: if the requirement would depend on a record's state or type, split the operation. |
| Pure domain logic | `domain/`: imported by both the plugin and `<app>-ui` |
| A fixed value (a threshold, a lifetime, a window, a limit, an enum) | `constants/`, its one home |
| Code that touches a building block | Only the folders SPEC §<9.1>'s building-block table names for that block |
| Something the kernel needs from a module | A port the kernel declares and `plugin.ts` fills. The kernel never imports a module. |
| A database hook | The module whose rule it enforces, in its `hooks.ts` |
| A read of a lower-layer module | Its `queries.ts`. A module reads only the layers below it (SPEC §<9.3>). |
| A read spanning modules, or needing a higher layer | An aggregate in `aggregates/` |
| A write changing several modules' records | A workflow in `workflows/`, calling each module's `commands.ts`. Its requirement is computed from the commands it calls. |
| A value other records already determine | Derived when read (SPEC §5.0) |
| A relationship | Stored once, on the child. References point down the layers. |
| A field | Declared with its `audience` in the schema; customer views follow from it |
| A record type | Classified by its kind (SPEC §5.0). It reuses `history/` for its lifecycle; domain statuses sit beside it. |
| A user-facing word | `<app>-ui`'s `<app>` namespace. The API returns codes and numbers. |
| A design decision that changes SPEC §<13> | The spec, in the same commit |

Check the imports with `bun run deps:check`, which Phase 0 adds and `validate` runs. It fails on any import against SPEC §<9.3>'s arrows, and on any cycle.

## Special cases are design signals

Each of these marks a requirement the design hasn't absorbed yet:
- an `if` on one role, entity, value or plan;
- a parameter only one caller understands;
- an option or setting for something that never varies;
- a second copy of a list, enum, threshold or rule;
- a retry, a sleep, a swallowed error or a skipped test;
- a check every caller must remember to make.

When code reaches for one, find the general rule that makes it unnecessary, and change the design (and SPEC) to hold it. A special case that genuinely stays goes in SPEC §<13>'s "Special cases kept", with its reason.

## Comments

Comment the world outside the code: a provider's behaviour, a domain convention, a regulation, the reason a workaround exists. A workaround's comment leaves with the workaround. The code itself says what it does and in what order. TSDoc on exports follows `DOCS.md` §8.

## Tests

A test earns its place by failing on a real regression, and only then.
- **Test behaviour through public surfaces:** operations through the typed client (`getTestInstance`), `./domain` functions, and components through their `*.cases.tsx`.
- **Extend the generated suites** rather than writing per-endpoint copies:
  - the security matrix over every policy;
  - the lifecycle matrix over every entry type (SPEC §5.0);
  - the agreement between `get-<app>-access` and the endpoints.
- **A test that mirrors the implementation, reaches into internals, or passes whatever the code does is deleted.** A test that fails on a correct value is fixed to assert behaviour.
- **better-api's conventions apply:** `bun:test`, `test` not `it`, values and whole refusals asserted, one behaviour per test.
````

## TODO.md

The plan for building what the spec describes, in this shape:
- phases in order;
- each phase listing its files, its tests and a **Done when** line;
- conventions stated once at the top.

Derive the phases from the spec's roadmap.

````markdown
# To do

The plan for building <Product>, as [SPEC.md](SPEC.md) specifies it.

## Where things stand

<YYYY-MM-DD>: the spec is written and audited. No code exists yet. Start at Phase 0.

Conventions for every phase, from `CLAUDE.md`:
- one endpoint per file (`<entity>-<action>.ts`), registered through `createOperation` with its policy;
- one component per folder;
- TSDoc per `DOCS.md` §8;
- tests with `test`, never `it`, asserting values and comparing refusals whole;
- `bun run validate` green before each commit;
- commit on main, never a PR.

## Planned work

### Phase 0: foundations

- **Upstream dependencies** from SPEC §<13.3> that block later phases, each with its repository and status.
- **The folder tree**, laid out as in SPEC §<9.2>:
  - `apps/<app>-app`;
  - `packages/<app>-plugin`, `packages/<app>-ui`;
  - `e2e`, `scripts`;
  - `examples/<app>-ui-example`, if the spec has the example app;
  - `docs`, `docs-examples`, `landing`, if it has the docs site.
- **The workspace:** the root `package.json` (workspaces, catalog), `biome.json` (with `noRestrictedImports` for the package rules), `tsconfig.base.json`, `bunfig.toml`, and the scripts copied from a sibling repository (`local-registry.ts`, `refresh-local-deps.ts`, `release.ts`, `test-preload.ts`).
- **`deps:check`:** the dependency-graph check over SPEC §<9.3>'s arrows and module layers.
- **The plugin shell:**
  - `constants/`, `domain/`, `policies/`, `history/`;
  - `kernel/`: `createOperation`, enforcement, the role table, entitlements, ports;
  - the generated security and lifecycle suites;
  - `init`'s composition checks.
- **The host app** composed with the building blocks, in `<framework>`. The kits' auth, organization and admin pages are on routes.

**Done when:**
- a tenant can be created, and staff invited with the product's roles;
- (if billing) a plan is bought in the billing simulator and allowances are enforced;
- `bun run validate`, including `deps:check`, is green.

### Phase 1: <module group>
- <files>
- <tests>

**Done when:** <a checkable condition>.

<…one phase per group of modules, then the UI, the docs site and the example app (whichever the spec has), e2e, and the acceptance walkthrough against SPEC §<14>…>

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

Add the items the final audit round left open, each under its severity. For each item, give where it is, how it was found, and a suggested fix.

## DOCS.md and COMPONENTS.md

Copy them byte for byte. They're shared conventions, owned by their repositories, and every library in the better-api stack keeps an identical copy:

```bash
cp <checkouts>/better-api/DOCS.md <project>/DOCS.md
cp <checkouts>/ui-kit/COMPONENTS.md <project>/COMPONENTS.md
cmp <checkouts>/better-api/DOCS.md <project>/DOCS.md && cmp <checkouts>/ui-kit/COMPONENTS.md <project>/COMPONENTS.md
```

If a checkout isn't where you expect, look in the directory beside the new project. Then ask with a questionnaire, offering the candidate paths you found as options (SKILL.md's "How to ask"). A change to either file is made in its source repository and copied out, never edited here.
