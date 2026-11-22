---
name: plugin-writing
description: Writes and changes the product's better-api plugin, `packages/<app>-plugin` (a module, an operation and its route file, a policy or command, an option, the schema, error codes, activity, a validator, the adapter, domain logic, the generated suites, the client plugin and its tests), to knowledge/plugin-writing.md, then checks it with Biome, the tests, the typecheck, deps:check, `bun run validate` and a cold read. Use for any work inside the product's plugin package, from its first file on.
metadata:
  internal: true
---

# Write the product's plugin

The bar: `@<scope>/<app>-plugin` reads as if better-api's admin-plugin authors wrote it, and every file sits where [`knowledge/plugin-writing.md`](../../../knowledge/plugin-writing.md) puts it.

## 1. Find the twin

Every part of the plugin has a twin that already follows the rules. Open it before you write a line, and copy its shape, names and order. The plugin's own paths are under `packages/<app>-plugin/`, where §2 puts them. better-api's are under `../better-api/packages/`, where its plugins are normally checked out beside the project.

| You're writing | In the plugin, once one exists | Until then, better-api's |
| --- | --- | --- |
| A subpath export (§1) | `package.json`'s `exports`, `src/index.ts` | admin-plugin's `package.json`, `tsdown.config.ts`, `src/index.ts` |
| A module across the layout (§2) | `src/schema.ts`, `src/adapter/<resource>.ts`, `src/policies/<resource>.ts`, `src/types/<resource>.ts`, `src/api/routes/<surface>/<entity>-*.ts` | organization-plugin's teams: `src/schema.ts`, `src/types/team.ts`, `src/api/routes/team-*.ts` |
| The plugin and its type (§3) | `src/plugin.ts`, `src/types/plugin.ts` | admin-plugin's `src/plugin.ts`, `src/types/plugin.ts` |
| An option, its default or a port (§4, §11) | `src/types/options.ts`, `src/resolve-options.ts` | organization-plugin's `src/types/options.ts`, `src/resolve-options.ts` |
| A startup check (§3, §5) | `src/utils/asserts.ts`, `src/init.ts` | admin-plugin's `src/utils/asserts.ts`, `src/init.ts` |
| A role's grants (§5, §7) | `src/access/statement.ts` and the role table beside it, installed by `src/init.ts` | admin-plugin's `src/access/statement.ts`, `src/access/has-permission.ts`; organization-plugin's `src/access/extend-access-control.ts` |
| A constant or an error code (§6) | `src/constants.ts` (a `src/constants/` folder once it grows), `src/error-codes.ts` | admin-plugin's `src/constants.ts`, `src/error-codes.ts` |
| A model or field (§6) | `src/schema.ts`, merged by `src/create-schema.ts` | organization-plugin's `src/schema.ts`, `src/create-schema.ts` |
| An activity action (§6, §7) | `src/policies/actions.ts`, `src/activity.ts`, `src/utils/record-<app>-activity.ts` | admin-plugin's `src/activity.ts`, `src/utils/record-admin-activity.ts` |
| A policy or a command (§7) | `src/policies/<resource>.ts`, spread by `src/policies/index.ts` | none: SPEC §9.5's shape |
| An adapter read or write (§8) | `src/adapter/<resource>.ts`, joined by `src/adapter/index.ts`, typed in `src/types/adapter.ts` | organization-plugin's `src/adapter.ts`, `src/types/adapter.ts` |
| A credential held as a vault id (§8) | the resource's `src/adapter/<resource>.ts` and `src/validators/<route-file>.ts` | none |
| A database hook (§8) | `src/database-hooks/<rule>.ts`, joined by `src/database-hooks/index.ts` | organization-plugin's `src/database-hooks.ts` |
| A request-scoped accessor (§8) | `src/hooks/use-<app>-adapter.ts` | organization-plugin's `src/hooks/use-org-adapter.ts`, `src/hooks/use-org-endpoint-context.ts` |
| An endpoint or operation factory, a surface's session middleware (§9, The factories) | `src/api/create-endpoint.ts`, `src/api/create-operation.ts`, `src/api/middlewares/` | admin-plugin's `src/api/create-endpoint.ts`, `src/api/middlewares/session.ts`; no operation factory |
| An operation (§9, Route files) | `src/api/routes/<surface>/<entity>-<action>.ts` | organization-plugin's `src/api/routes/organization-update.ts`, built by `createOrgEndpointFn` |
| A workflow's steps, or a read several routes share (§9, Steps and helpers) | `src/api/routes/helpers/<route-file>-steps.ts`, `src/api/routes/helpers/<concept>.ts` | organization-plugin's `src/api/routes/helpers/organization-update-steps.ts`, `src/api/routes/helpers/full-organization-load.ts` |
| The route index (§9, The route index) | `src/api/routes/index.ts`, `src/api/routes/index.test-d.ts` | admin-plugin's `src/api/routes/index.ts`, `src/api/routes/index.test-d.ts` |
| A validator (§10) | `src/validators/<route-file>.ts`, served by `src/validators/index.ts` | admin-plugin's `src/validators/user-update.ts` |
| A model's and its endpoints' types (§10) | `src/types/<resource>.ts`, `src/types/<resource>-endpoints.ts`, `src/types/context.ts` | admin-plugin's `src/types/user.ts`, `src/types/user-endpoints.ts`, `src/types/context.ts` |
| A guard, a parser or a shared service (§11) | `src/utils/guards.ts`, `src/utils/parsers.ts`, `src/utils/<service>.ts` | admin-plugin's `src/utils/guards.ts`, `src/utils/parsers.ts` |
| Pure domain logic (§2; [`knowledge/testing.md`](../../../knowledge/testing.md) §4) | `src/domain/`, or the folder SPEC §9.2 names | none |
| The client plugin (§12) | `src/client.ts` | admin-plugin's `src/client.ts` |
| A route's test and type test ([`knowledge/testing.md`](../../../knowledge/testing.md) §2, §4) | `<route-file>.test.ts` and `<route-file>.test-d.ts` beside the route, `src/test-utils/` | organization-plugin's `src/api/routes/organization-update.test.ts`, `organization-update.test-d.ts`, `src/test-utils/test-instance.ts` |
| An operation's row in the suites (§13; [`knowledge/testing.md`](../../../knowledge/testing.md) §4) | `src/suites/operations.ts` | none |

Before a module exists, the middle column says where the file goes, not what to copy: start from better-api's twin, renamed to the product. better-api keeps one `adapter.ts` and one `database-hooks.ts`, which are folders here (§2). A row marked none is the product's own design, which better-api's plugins don't have: start from its section's `shop` example and SPEC §9.5. With no better-api checkout beside the project and no file of the kind yet, write from the section's example too, and say in your report that the file had no twin. The first file of a kind becomes the next one's twin, so write it to the letter.

If a twin and the file disagree, one of them breaks a rule. Say so instead of picking one.

## 2. Read the rules the change touches

`rg -n '^## ' knowledge/plugin-writing.md` lists the sections. Read §14 "Adding an operation" and §15 "Before it ships" for every change, and §1 and §2 before adding a file, a folder or a subpath. Read the rest by what the change touches.

Then the neighbours:

- `SPEC.md` §5.0 and §9 before writing plugin code (`AGENTS.md`): §9.2 for the folders' names, §9.3 for what each folder may import, §9.4 for what `init` checks, §9.5 for a policy's fields, the options, the error table and the suites.
- [`knowledge/testing.md`](../../../knowledge/testing.md) before writing or changing a test, §4 for the plugin's.
- [`knowledge/security-practices.md`](../../../knowledge/security-practices.md) before changing a path that guards a boundary; a security review is the `security-auditing` skill.
- [`knowledge/docs-writing.md`](../../../knowledge/docs-writing.md) §4 for an export's TSDoc, a route's doc comment and an operation's `description`.

## 3. Write it

The rules that go wrong most when missed, each stated in full in its section:

- **Policy first**: every operation has one in `policies/`, and its route checks no permission the policy declares (§7, §9).
- **One endpoint per route file**, named from its registered path, entity first, in its surface's folder (§9, Route files).
- **The `Fn` factory** for an operation whose input or response depends on the API's options, with its type test (§9; [`knowledge/testing.md`](../../../knowledge/testing.md) §4).
- **No transaction, permission check or `recordActivity` in a route**: `createOperation` does all three (§9, The factories).
- **A write across resources through each resource's command**, from a steps file (§7, §9).
- **Records only through `adapter/`**, another plugin's through its adapter; `utils/` imports no `adapter/` and reaches records through a port (§8, §11).
- **A secret is a vault id**, checked as the caller's when chosen, and its value in no response, log, error or activity entry (§8).
- **Refusals carry the plugin's code**: `APIError.from(status, <APP>_ERROR_CODES.Y)`, never a message string (§6).
- **A body's validator is a builder** in `validators/`, over `buildInputValidator`, which the route and the UI's forms both call (§10).
- **Responses through `utils/parsers.ts`**, so a `returned: false` field never leaves the API (§9, Route files).
- **`createEndpoints` returns an unannotated literal**, so the typed client infers each call (§9, The route index).
- **Browser subpaths import no server code**, and `src/index.ts` never re-exports `client.ts` (§1).
- **One plugin id** in `definePlugin`, `defineClientPlugin`, `withImpersonationScopes` and every `ctx.getPlugin` (§3).

## 4. Check it

A named import loads the package's built `dist` (§1; [`knowledge/testing.md`](../../../knowledge/testing.md) §2), so build the plugin before testing or typechecking `<app>-ui` or the app against a change to it. Run each and check the exit code:

```bash
cd packages/<app>-plugin && bun test --isolate <each test the change reaches>
bun run build --logLevel error 2>&1 | sd '\x1b\[[0-9;]*m' '' | rg -v '^\s+at '; echo "exit=${pipestatus[1]}"
bun run typecheck                                   # quiet when it passes
bun run deps:check                                  # SPEC §9.3's arrows, folder table and module layers
bunx biome check --write --reporter=github <each changed file>
bun run test > $log 2>&1; echo "exit=$?"; rg -A1 '^\(fail\)|^ *\d+ (pass|fail)$|^Ran ' $log
bun run validate                                    # before each commit: tests, lint, typecheck, build, deps:check
```

- Pass Biome exact paths, never a folder: it rewrites files you didn't touch.
- Read a failing test's error with `rg -B30 '^\(fail\)' $log`, never through a bare `tail` ([`knowledge/testing.md`](../../../knowledge/testing.md) §8).
- A gap in better-api goes upstream, never a local copy; once it's republished, `bun run refresh-local-deps` picks it up (`AGENTS.md`, Dependencies).
- Until `TODO.md`'s Phase 0 has wired these scripts, it's the work to do first.

## 5. Read it cold

Walk §15 "Before it ships" on the whole diff, and [`knowledge/testing.md`](../../../knowledge/testing.md) §9 on its tests. Then read it as a teammate who has never seen the plugin:

- Is each file where §2 puts it, named for its resource?
- Could an endpoint key, a policy name, a path or an id disagree with another file's?
- Does any route do a policy's, a command's, an adapter's or a parser's work inline?
- Does every refusal name a code, and every export carry its TSDoc?
