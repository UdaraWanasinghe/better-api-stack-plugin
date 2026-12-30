# The build plan's templates

Templates for `TODO.md` and `BACKLOG.md`. Replace every `<placeholder>`. For a part that's out of scope, drop what names it, as [architecture.md](architecture.md)'s introduction says: a tagged line, or the tagged clause in a line. Remove the tags from what stays. The section numbers they cite are the ones [spec-template.md](spec-template.md) fixes.

## Contents
- [TODO.md](#todomd)
- [BACKLOG.md](#backlogmd)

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
- **The workspace:** the root `package.json` (workspaces, `examples/*` among them *(if example app)*, and the catalog, with `fast-check` for the property tests and `xstate` for the state machines, which the root also lists as a development dependency for the drawing script's types), `tsconfig.base.json` (`strict`, `verbatimModuleSyntax` and `noUncheckedIndexedAccess`), `bunfig.toml`, and the scripts already in `scripts/`, wired in: `local-registry`, `refresh-local-deps` and `draw-machines` in the root's `scripts` (`bun run ./scripts/<name>.ts`), with `draw-machines --check` in `validate`. `run-lane.sh` needs no wiring.
- **The linters:** `lint/` holds the rules every project shares, and their test. The project's own configs extend them:
  - `biome.json` has `"extends": ["./lint/shared.biome.json"]`, `recommended`, `style.useImportType: "error"`, a formatter with two-space indents and double quotes, and `organizeImports` in this order: builtins, packages, `@betterapi/**`, the UI kits, then paths. It leaves out `knowledge`, `.agents`, `.claude` and `oxlint-suppressions.json`;
  - `.oxlintrc.json` has `"extends": ["./lint/shared.oxlint.json"]`, and `"categories": { "correctness": "off" }`, which isn't inherited: Biome checks those, and no rule runs in both linters. It also names where the primitives come from, `"settings": { "design-system": { "primitives": "@aureusapps/ui-kit/components/core/" } }`;
  - `"lint": "biome check . --error-on-warnings && oxlint"` is the first step of `validate`, so a warning fails it. `oxlint` and `outtrue`, its design-system rules, each pinned to one version, join the catalog and the root's development dependencies.
- **`deps:check`:** `scripts/deps-check.ts` is ready, with its test. Write its settings, `checks.config.ts` at the root, from SPEC §9.3, and add `"deps:check": "bun run ./scripts/deps-check.ts"` to `validate`. It fails with a message while the settings are missing or name no package. They're one object, typed as `ChecksConfig` in the script, which says what each field takes:

  ```ts
  import type { ChecksConfig } from "./scripts/deps-check";

  export default {
    packages: [
      {
        src: "packages/<app>-plugin/src",
        // The package table's "May import".
        packages: ["@betterapi/core", "@betterapi/client", "better-call", "xstate", "zod"],
        testPackages: ["bun:test", "fast-check"],
        testPlaces: ["suites", "test-utils"],
        typePlaces: ["types"],
        // A row per folder of the folder table. One that ships to browsers names its packages.
        places: {
          constants: { imports: [], packages: [] },
          domain: { imports: ["constants"], packages: ["xstate"] },
          "index.ts": { imports: "all" },
        },
        // The module layers, lowest first.
        layers: { folder: "adapter", shared: [], modules: [["settings"], ["customers"]] },
        // Who may reach a building block, a file, or one named import.
        reaches: {
          "./api/create-endpoint.ts": ["api/create-operation.ts"],
          "@betterapi/core/context#runWithTransaction": ["api/create-operation.ts"],
          "@betterapi/core/activity": ["record-activity.ts"],
        },
      },
      {
        src: "packages/<app>-ui/src",
        isBrowser: true,
        testPlaces: ["test"],
        typePlaces: ["types"],
        places: {
          locales: { imports: [] },
          lib: { imports: ["locales"] },
          providers: { imports: ["locales", "lib"] },
          hooks: { imports: ["locales", "lib", "providers"] },
          "components/shared": { imports: ["locales", "lib", "providers", "hooks"] },
          "components/*": { imports: "all" },
          "components/index.ts": { imports: ["components/*"] },
          "index.ts": { imports: "all" },
        },
      },
    ],
  } satisfies ChecksConfig;
  ```

  Phase 0 lists the packages and the folders it makes. Each later round adds the rows, layers and reaches of what it builds, the groundwork first: no rule in `knowledge/` repeats what these settings hold, so a folder with no row fails.
- **The shared suites:** `suites/` is ready, with its tests, for the plugin's suites of Phase 2. The root's `tsconfig.json` includes it, as it does `lint/` and `scripts/`, and `validate` runs all three's tests (`bun test --isolate` from the root). The plugin's build takes a `tsconfig.build.json` that leaves out `src/suites` and the tests, or it writes their declarations into `suites/`.
- **The packages, empty but real:** `<app>-plugin` and `<app>-ui` with their entries, `exports` and build. Both say `"sideEffects": false`, so a page loads only what it uses, `xstate` among it, and import nothing for its effect alone. The root's build runs them in the order they depend on each other (`bun run --filter './packages/*' build`): side by side, the UI's types are made before the plugin's exist, and become `any` without an error. `<app>-ui` holds its locales, `use<App>Translation` and its provider. The plugin's own shell comes with Phase 2.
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
- `bun run validate`, including `lint`, `deps:check` and the tests in `lint/`, `scripts/` and `suites/`, and the browser tests are green.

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
  - the constants, `error-codes.ts`, `schema.ts`, `domain/` with the entries' state machine, its drawing and its page (`knowledge/state-machines.md`), `policies/`, and `access/` with the role table;
  - `api/create-endpoint.ts`, and `api/create-operation.ts` with enforcement;
  - `utils/entitlements.ts`, the entitlements service *(if billing)*;
  - the generated suites in `src/suites/` (SPEC §9.5), every one that `knowledge/testing.md` §4 lists. Four of them call the shared `suites/` at the root, with what's the product's own:

    | Suite | Shared file | It passes |
    | --- | --- | --- |
    | `recorded-writes.test.ts` *(if audit)* | `recorded-writes.ts` | how to send the operation with an input that changes something, and the actions in the activity log. For two calls at once, also the later one's refusal: `RECORD_CHANGED`, or `null` for a move to a state |
    | `customer-ids.test.ts` *(if portal)* | `customer-ids.ts` | the portal's policies, the fields of each one's validator, the ids that aren't a customer's, two customers' sample inputs, and how to send as each |
    | `rate-limits.test.ts` | `rate-limits.ts` | the instance's limit, set to a few calls, and how to send the operation from one address |
    | `allowances.test.ts` *(if billing)* | `allowances.ts` | what each test plan gives of the operation's allowance, and how to send it on a plan, with what it needed |

    ```ts
    import { expectRateLimit, selectRateLimited } from "../../../../suites/rate-limits";

    test.each(selectRateLimited(POLICIES))(
      "$surface/$name refuses the call past its limit",
      async (policy) => {
        const input = await sampleInput(scene, policy);
        clearRateLimitMemory();

        await expectRateLimit(MAX, () => sendOperation(t, policy, { input, headers }));
      },
    );
    ```

    A `select…` throws when no policy fits, so write each suite with the first operation it tries;
  - the plugin's rows in `checks.config.ts`: every folder of SPEC §9.3's table, the module layers, and who reaches `create-endpoint.ts`, `runWithTransaction` and `recordActivity`.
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
- <the state machines it brings or changes, each with its drawing and page>
- <tests, with a property test for each calculation in `domain/`, each machine's tests, journey, and seed records for each state its screens show, as a step of its own that can run again on a seeded database>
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
