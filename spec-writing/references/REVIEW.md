# Review instructions

How to weigh a pull request to `<app>`: what's Important, what's a Nit, what to skip and what to check every time. The rules a change follows live in the files `CLAUDE.md` lists, so a finding cites the section it rests on. `<app>` is the product's name in kebab-case, `<scope>` its npm scope, and `<tenant>` what it calls an organization, as `SPEC.md`'s header gives them.

## What Important means here

Reserve Important for a change that would:
- break behavior a caller relies on: an endpoint's result or error codes, a permission, a lifecycle change, what a component shows or calls;
- let a principal cross a boundary, at `SECURITY.md` §8's Medium or above, such as reading another `<tenant>`'s records or a staff-only field in a customer response;
- put a secret, a token, an email address or a request body in a response, a log, an error, a URL or an activity entry;
- lose data, or ship a migration that isn't backward compatible;
- rename or remove an export of `@<scope>/<app>-plugin` or `@<scope>/<app>-ui`, which breaks the apps that install them;
- carry a copy that works around a gap in better-api or a UI kit, which belongs upstream as a SPEC §13.3 dependency;
- depart from `SPEC.md`'s design without recording the decision in SPEC §13.5.

Style, naming, structure and untangling suggestions are Nit at most, and so is a broken rule with no concrete defect behind it.

## Evidence

A finding about behavior cites the `file:line` that causes it and the path a caller takes to reach it, read in the source rather than inferred from a name or a comment. A security finding names the six parts `SECURITY.md` §1 asks for, or it isn't one.

## Cap the nits

Report at most five Nits per review, failed checks from [Always check](#always-check) first.

## Skip

- What `bun run validate` catches: Biome's lint, formatting and import order, type errors, and `deps:check`'s import rules
- `bun.lock`
- Test-only code that bends a production rule on purpose: the plugin's test instance with its memory adapter and vendor fakes, and the UI package's fake API
- A missing test that `TEST.md` §1 says wouldn't earn its place: one of internals, of a private helper, or of what the type checker, better-api or the UI kits already prove

## Always check

A failed check is Important when it fits [What Important means here](#what-important-means-here), and a Nit otherwise.

In `<app>-plugin` (`PLUGINS.md` §15, `SECURITY.md` §11):
- A new endpoint is built by `createOperation` from a policy whose requirement fits the business rule, and its route checks no permission of its own.
- Records are reached only through `adapter/`, which scopes every read, update, delete, list, count and bulk query to the `<tenant>` the enforcement checked.
- A customer response carries only the fields whose audience is the customer, and a hidden field can't be filtered, sorted, searched or counted.
- An operation that only reads but is sent as a POST declares its read impersonation scope.
- A webhook's signature is verified before it's handled, and deduplication happens before the change.

In `<app>-ui` (`DESIGN.md` §18):
- What a kit already ships is reused, composed rather than copied.
- A create or an edit opens as a sheet, and a dialog only confirms.
- Colors, radii and shadows are theme tokens, and the text users see comes from locale keys in every language.

In `apps/<app>-app`:
- Each page passes its `<tenant>`'s id to every operation, never the session's active organization.

Everywhere (`TEST.md` §9):
- New behavior has a test that fails without it, and a new policy, record type or panel adds its row or case to its suite.
