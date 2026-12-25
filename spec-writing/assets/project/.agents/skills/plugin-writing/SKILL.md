---
name: plugin-writing
description: Writes and changes a better-api plugin's package (the plugin function, an endpoint and its route file, its options, schema, error codes, activity, validators, access control, adapter, types, client plugin and tests) to knowledge/plugin-writing.md, then checks it with Biome, the tests, the typecheck, the build and a cold read. Use for any work inside a better-api plugin's package, from its first file on.
metadata:
  internal: true
---

# Write a better-api plugin

The bar: the plugin reads as if admin-plugin's authors wrote it, and every file sits where [`knowledge/plugin-writing.md`](../../../knowledge/plugin-writing.md) puts it.

## 1. Find the twin

Every part of a plugin has a twin that already follows the rules. Open it before you write a line, and copy its shape, names and order. Once the plugin has a file of the kind, that file is the twin. Until then, it's better-api's, in the table below. Its paths are under `packages/admin-plugin/` unless another plugin is named, which means `packages/<name>-plugin/`. better-api's repository is normally checked out beside this one, as `../better-api/`.

| You're writing | Start from |
| --- | --- |
| A new plugin package | `package.json`, `tsdown.config.ts`, `src/index.ts`, `src/plugin.ts` (§1, §2, §3) |
| An endpoint and its route file | `src/api/routes/user-update.ts`, keyed in `src/api/routes/index.ts` (§10, §15) |
| A route that reads no options, or a POST that only reads | `src/api/routes/user-impersonate.ts`, `src/api/routes/user-has-permission.ts` (§10) |
| Steps and helpers | `src/api/routes/helpers/user-create-steps.ts`; organization's `src/api/routes/helpers/member-query.ts` (§10) |
| An option and its default | `src/types/options.ts`, `src/utils/resolve-options.ts` (§4) |
| A startup check | `src/utils/asserts.ts`, `src/init.ts` (§3, §5) |
| An extension of another plugin's roles | `src/access/extend-access-control.ts`; organization's `src/access/extend-access-control.ts` (§5, §8) |
| A constant | `src/constants.ts` (§6) |
| An error code | `src/error-codes.ts` (§6) |
| A schema field or model | `src/schema.ts`, merged by `createSchema` in `src/utils/helpers.ts`; organization's `src/create-schema.ts` (§6) |
| A guard or permission | `src/utils/guards.ts`, `src/access/statement.ts` (§8, §12) |
| An adapter method | `src/adapter.ts`, `src/types/adapter.ts` (§9) |
| A request-scoped accessor | organization's `src/hooks/use-org-adapter.ts`, `src/hooks/use-org-endpoint-context.ts` (§9) |
| A database hook | vault's or storage's `src/database-hooks.ts` (§9) |
| A function another plugin calls | vault's `src/server/secrets.ts` (§9) |
| A validator | `src/validators/user-update.ts`; a route-owned field's words: organization's `src/validators/member-add.ts` (§11) |
| A type | `src/types/user.ts`, `src/types/user-endpoints.ts`, `src/types/user.test-d.ts` (§11) |
| The client plugin | `src/client.ts` (§13) |
| An activity record | `src/activity.ts`, `src/utils/record-admin-activity.ts`, `src/activity.test.ts`, `src/activity.rollback.test.ts` (§7) |
| A test and its instance | `src/api/routes/user-update.test.ts`, `src/test-utils/test-instance.ts` ([`knowledge/testing.md`](../../../knowledge/testing.md) §4) |
| A security test | `src/api/routes/user-update.access.test.ts`; organization's `src/security.tenancy.test.ts`; vault's `src/security/isolation.test.ts` (§14) |

- Only admin-plugin and organization-plugin follow every rule. The other plugins still keep several endpoints in one route file, on verb-first names, so they aren't twins for a route file.
- A part of the repository's own design, which better-api's plugins don't have, has no twin there: start from what the repository's notes say of it (§2 below).
- With no checkout of better-api and no file of the kind yet, write from the example in `knowledge/plugin-writing.md`, and say in your report that the file had no twin.
- The first file of a kind becomes the next one's twin, so write it to the letter.
- If two twins disagree, one of them breaks a rule. Say so instead of picking one.

## 2. Read the rules the change touches

`rg -n '^## ' knowledge/plugin-writing.md` lists the sections. Read §15 "Adding an endpoint" and §16 "Before it ships" for every change, and §1 and §2 before adding a file, a folder or a subpath. Read the rest by what the change touches; a new plugin reads them all.

Then the neighbours:

- The repository's own notes on its plugin: `AGENTS.md` and what it points to, such as `knowledge/architecture.md` or a spec. They say what the plugin adds to these rules, such as folders of its own or `createOperation`, and where they differ from `knowledge/plugin-writing.md`, they hold.
- [`knowledge/testing.md`](../../../knowledge/testing.md) before writing or changing a test, §4 for a plugin's.
- [`knowledge/security-practices.md`](../../../knowledge/security-practices.md) before changing a path that guards a boundary; a security review is the `security-auditing` skill.
- [`knowledge/docs-writing.md`](../../../knowledge/docs-writing.md) §4 for an export's TSDoc, a route's doc comment and an endpoint's OpenAPI text. A docs page or example is the `write-docs` skill.

## 3. Write it

The rules that go wrong most when missed, each stated in full in its section:

- **One endpoint per route file**, named from its registered path, entity first (§10, Route files).
- **`Options` as a type parameter**, a declared handler return type and `<Options>` on each parser, for an endpoint whose input or response depends on the API's options, with its type test; its `body`, `query` or `openapi` built from the API's models is a function of `apiOptions` (§10).
- **Defaults applied once**, in `resolve<Name>Options`; every builder takes the resolved options (§3, §4).
- **Fail at startup**: options checked in `utils/asserts.ts`, the composition in `init` (§3, §5).
- **Refusals carry the plugin's code**: `APIError.from(status, <NAME>_ERROR_CODES.Y)`, never a message string (§6).
- **Permissions through a guard**, never a role compared inline (§8).
- **Records only through an adapter**, the plugin's own or the other plugin's (§9).
- **What a record's state allows is asked of its state machine** in `domain/`, in the operation's own transaction, never worked out from its dates or status ([`knowledge/state-machines.md`](../../../knowledge/state-machines.md)).
- **Writes and their activity in one `runWithTransaction`**; an email or a cookie only after it commits (§7, §10).
- **A body's validator is a builder** in `validators/`, which the route and the forms both call (§11).
- **Responses through `utils/parsers.ts`**, so a `returned: false` field never leaves the API (§10).
- **`createEndpoints` returns an unannotated object literal**, each route imported by name (§10, The route index).
- **Browser subpaths import no server code**, and `src/index.ts` never re-exports `client.ts` (§1).
- **One plugin id** in `definePlugin`, `defineClientPlugin`, `defineEndpointCreator` and every `ctx.getPlugin` (§3).

## 4. Check it

A named import of a package loads its built `dist` unless the importer turns the source condition on (§1), so build the plugin before testing or typechecking another package, or an app, against a change to it. In the plugin's package, run each and check the exit code (`$log` is a temporary file):

```bash
bun run test <each test the change reaches>
bun run build --logLevel error 2>&1 | sd '\x1b\[[0-9;]*m' '' | rg -v '^\s+at '; echo "exit=${pipestatus[1]}"
bun run typecheck                                   # quiet when it passes
bunx biome check --write --reporter=github <each changed file>
bun run test > $log 2>&1; echo "exit=$?"; rg -A1 '^\(fail\)|^ *\d+ (pass|fail)$|^Ran ' $log
bun run validate                                    # once before the work merges, where the repository has it
```

- Pass Biome exact paths, never a folder: it rewrites files you didn't touch.
- Run the repository's other checks too, such as `bun run deps:check`, where it has them: its `package.json` scripts and `AGENTS.md` name them.
- Read a failing test's error with `rg -B30 '^\(fail\)' $log`, never through a bare `tail` ([`knowledge/testing.md`](../../../knowledge/testing.md)).
- A gap in better-api goes upstream, never a local copy that works around it.

## 5. Read it cold

Walk §16 "Before it ships" on the whole diff, and [`knowledge/testing.md`](../../../knowledge/testing.md)'s "Before it ships" on its tests. Then read it as a teammate who has never seen the plugin:

- Is each file where §2 puts it, named for its resource?
- Could an endpoint key, a path or an id disagree with another file's?
- Does any route do a guard's, an adapter's or a parser's work inline?
- Does every refusal name a code, and every export carry its TSDoc?

## 6. Unslop

Run `unslop` on the diff before every commit. It should find nothing; if it finds something, fix it and write the next change without that pattern.
