# Testing

How to write the tests of `<app>`: the plugin's, the UI package's, the docs' examples and the browser tests. Read it before writing or changing a test. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, and `<scope>` is the product's npm scope, as `SPEC.md`'s header gives them. The examples use an `Order` record; put the product's own records in their place.

## Contents
- [1. What earns a test](#1-what-earns-a-test)
- [2. Tools and layout](#2-tools-and-layout)
- [3. Assertions](#3-assertions)
- [4. The plugin](#4-the-plugin)
- [5. The UI package](#5-the-ui-package)
- [6. Docs examples](#6-docs-examples)
- [7. Browser tests](#7-browser-tests)
- [8. Running tests](#8-running-tests)
- [9. Before it ships](#9-before-it-ships)

## 1. What earns a test

A test earns its place by failing on a real regression, and only then.

- **Behavior a caller relies on:** an endpoint's result and its error codes, a permission, a lifecycle change, what a component shows and what it calls.
- **Through public surfaces:** endpoints through the typed client, `domain/` functions directly, components through their cases. Never a module's internals, a private helper or a component's state. The one exception is a route's steps file, which may have a test of its own for a case the route's test can't reach cheaply.
- **Not what something else proves:** the type checker, better-api, the UI kits or the framework. A type's test is a `*.test-d.ts`, not a runtime test.
- **A test that mirrors the implementation, reaches into internals, or passes whatever the code does is deleted.**
- **A failing test is evidence.** A test that fails on a correct value is wrong: fix it to assert the behavior. A test that fails on the real value has found a bug: don't loosen the test, and don't change the code only to pass it. When the cause and the right fix are clear, fix the bug. When they aren't, pin it as `test.failing` with a repro, add it to `BACKLOG.md`, and ask.
- **One mistake, one test.** When two tests can only fail together, delete the slower one. Time spent on every run has to buy something.
- **Fix the cause.** A skipped test, a retry or a sleep works around something: find what makes it needed.

## 2. Tools and layout

- `bun:test`, never another runner, with `fast-check` for property tests ([§4](#4-the-plugin)). Cases are written with `test`, never `it`, grouped with `describe` where a file holds several subjects.
- A test sits beside what it tests, named for it: `order-create.ts` is tested by `order-create.test.ts`, and a concern big enough for a file of its own is `order-create.<concern>.test.ts` (`.access`, `.fields`, `.hooks`, `.search`). A steps file's test is `order-cancel-steps.test.ts`. A type's test is `order-endpoints.test-d.ts`.
- Tests run with `bun test --isolate`, which each package's `test` script runs: each file gets a fresh global object, so a module mock, a stubbed global or a singleton one file leaves behind can't change another's result.
- An import of another package by name loads its built `dist`. Build that package after changing it: a stale `dist` fails as an ordinary assertion.
- Split a long file by subject.

## 3. Assertions

- **Values, not presence.** `expect(data).toEqual({ … })`, not `toBeDefined()` or `toBeTruthy()`.
- **A refusal whole.** Compare an `error` with the plugin's `refused(code, details?)`, which builds the status, the status text, the code and the message the client answers: `expect(error).toEqual(refused("ORDER_NOT_FOUND"))`. Never its status alone.
- **One behavior per test**, each with its own instance, so no test depends on another's state or order.
- **A matrix is `test.each`:** each role, each state, each input, not a loop inside a test or a copy per case.
- **No snapshots.** Once accepted, a snapshot passes whatever the code does. Write the expected value out.
- **Fake time with** `jest.useFakeTimers()` and `jest.advanceTimersByTime()` from `bun:test`, restored in `afterEach`.

## 4. The plugin

### The test instance

- `get<App>TestInstance()`, in `src/test-utils/` and exported as `./testing` with the signed-in clients and `refused`, composes the real plugins in the host's order over the memory adapter, with a fake for every vendor callback. Use it, not core's `getTestInstance`, which composes none of the building blocks the product extends.
- It gives a client signed in as each role the spec names and, when the spec has platform admin, a platform admin's session for setting up platform records.
- Each test makes its own. A test that sends many requests calls `clearRateLimitMemory()` first.
- Records are set up through the API, as a user would make them, never by writing the database. The one exception is a building block's records that no endpoint of the product creates, such as billing's catalog, which the instance seeds.
- Billing's customers and subscriptions are made through billing's fake payment provider and its webhooks, as a checkout makes them, never written by a test.

### Calls

A client call resolves to `{ data, error }` and never throws. Assert on `data` and `error`, never on a rejection.

### Types

A route that takes `Options` ([plugin-writing.md](plugin-writing.md) §10), an operation's among them ([architecture.md](architecture.md#operations)), has a type test, in its resource's `types/<resource>-endpoints.test-d.ts`, over a test app that adds a field to the plugin's model through `schema`'s `additionalFields`. It checks that the field reaches the endpoint's response type, on the server's API and on the typed client. A route that leaves `Options` or its handler's return type out would lose the field without any test failing.

### Schemas and documentation

A test that reads the schema or the OpenAPI block a route builds from the API's options resolves the endpoint first, as core does: `resolveEndpoint(endpoint, apiOptions)` from `@betterapi/core/utils`. Read off the plugin, they may still be functions.

### The generated suites

SPEC §9.5's suites, in `src/suites/`, are generated from the policies, so no endpoint needs a hand-written copy of what they check. Each operation's sample input, which they call it with, is in `suites/operations/<resource>.ts`, joined by `suites/operations/index.ts`:
- the security matrix: every operation against another tenant, a missing permission, and each other case SPEC §9.5 lists, such as an impersonation granted only `<app>:read`, which reaches every operation that reads and is refused every one that writes, so an operation whose policy has the wrong `effect` fails it;
- the lifecycle matrix, every operation in every state of each machine (SPEC §5.0), through the endpoints;
- the agreement of `get-<app>-access` with what the endpoints decide, for every role;
- the recorded writes: every operation that changes something, on every surface, records its action once;
- the owner's ids, when the spec has a portal: each id an operation's input takes, found from its validator, is tried with another customer's and an unknown one, which answer alike;
- the rate limits: every operation with one is refused past it, and not before;
- the allowances, when the spec has billing: every operation that takes some is tried on each plan, and refused only where the plan has too little.

A new policy or record type adds its row to them, not a copy of their checks. An endpoint's own test holds only what's its own: its result, its domain rules and its error codes.

### Vendors and the outside world

- A vendor is a fake with recorded or scripted answers, never a live service: a fake `fetch` for an HTTP API, a fake transport for an AI model, billing's fake payment provider.
- Files go through core's memfs, never a temporary directory.
- Email and notifications go to the fake `notify`, and a test asserts on what was sent.

### Domain logic

`domain/` functions are pure, so they're tested directly, with `test.each` over their cases. A state machine is tested as [state-machines.md](state-machines.md) §6 says.

### Property tests

An example shows a rule holds for one input. A property test states what's true for every input and lets `fast-check` look for one that breaks it. Every rule in `domain/` that calculates, orders, merges or allocates has one:

```ts
import { expect, test } from "bun:test"
import * as fc from "fast-check"

test("a split amount adds up to the whole", () => {
  fc.assert(
    fc.property(fc.nat(), fc.integer({ min: 1, max: 50 }), (cents, parts) => {
      const shares = splitAmount(cents, parts)
      expect(shares).toHaveLength(parts)
      expect(shares.reduce((sum, share) => sum + share, 0)).toBe(cents)
    }),
  )
})
```

- **State the rule, not the code.** Good properties are a total that's kept, an order that doesn't matter, an action that does nothing the second time, a round trip that returns what went in, a limit never passed, and a state never left once final. A property that repeats the function's own calculation proves nothing.
- **A lifecycle** needs none for its steps, since its machine's tests go through every state and event ([state-machines.md](state-machines.md) §6). A rule over a whole sequence, such as a total that's kept whatever is done and undone, is tested with random sequences of actions (`fc.commands`, or an array of actions).
- **Generate only valid inputs** with the arbitrary itself, not by filtering most of them away.
- **A failure prints its seed and the smallest input that breaks the rule.** Fix the cause, and keep that input as an example (`fc.assert`'s `examples`).
- **Keep it on pure functions,** where the default 100 runs take milliseconds. Through an endpoint they take seconds.
- **It replaces the examples it covers.** Keep the few that show a reader the rule, or a boundary worth naming.

## 5. The UI package

### Cases

- A component's DOM tests are its `x.cases.tsx`. `x.test.tsx` imports `src/test/register-dom.ts`, which sets up happy-dom, then loads them with `await import()`. Its server render is `x.server.test.tsx`, without a DOM. Every page the package exports has a row in `components/pages.server.test.tsx`, whose type asks for the missing ones.
- Find a control by its role and accessible name, as a user does: `getByRole("button", { name: "New order" })`. Not by a class, a position or an id.
- Where no role, name or text tells an element apart, such as a value every row repeats, give it `data-test="<part>"`, the part's name in kebab case (`data-test="price-list-item-status"`), and select it with `[data-test='price-list-item-status']`. Never an attribute of its own like `data-price-list-item-status`, which reads as the component's API.
- Drive it with the pointer and with the keyboard: a component's keys are tested as its APG pattern lists them.
- Fire every interaction through ui-kit's `actAndSettle`, so the renders it sets off land inside `act`.
- Assert what the user sees and what the component calls: the text shown, the state attributes (`aria-busy`, `aria-invalid`, `aria-expanded`), a callback's argument. Never a component's state or props.

### The fake API

- `src/test/` holds a fake of the plugin's routes, which the tests, the docs' previews and the landing page's demo run. The package exports it as `/testing`, without the test harness. It loads no React or server code.
- A test sends the same requests to the fake and to the real plugin, and fails on any difference, so a fake route changes with the plugin's.
- A fake route saves a change as a new row, never by changing a fixture in place, which would change it for the tests after.
- The fake takes options for loading, refusals and slow answers, so a state is tested by setting it, never by mocking inside a component.

### Shared suites

Members of one pattern run through one `describe.each`: every create and update panel through `shared/panel.cases.tsx`, every list page through `shared/list-pages.cases.tsx`. A new member adds a case to its suite, which fails while an exported member is missing from it. Its own cases hold only what's its own.

### happy-dom

- An open popup can starve `waitFor`'s role queries. Poll with a selector instead, and press in an async `act`.
- A control that appears once the permissions arrive is found with `findByRole`, not `getByRole`.
- `Intl` writes a no-break space in some languages' amounts and dates. Compare with what `Intl` writes, not with a string typed by hand.

## 6. Docs examples

When the project has a docs site, `docs-examples/` tests every example the pages include, as [docs-site.md](docs-site.md) §6 says: each plugin example against the sample API, and each preview through the smoke test.

## 7. Browser tests

`e2e/` drives the host app with Playwright, in `*.e2e.ts` files, through what a user does from signing in: the journeys of SPEC §6, as §12's acceptance walkthrough runs them, each with the keyboard alone, and at 320 CSS pixels wide.

Playwright's `webServer` starts the host app in its e2e mode, `bun run dev:e2e` from `apps/<app>-app`, on a port of its own apart from the dev server's, which `E2E_PORT` sets. In a worktree, set one nothing else uses, so the tests never reach an app running from main. That mode composes the deployment's plugins over the memory adapter and fakes for the vendors, and for the payment provider when the spec has billing, and seeds a fresh database at startup, so a test signs in an account from `src/e2e/seeded-accounts.ts` and builds the rest through the UI. The host app runs the packages from source, so a package change needs no build or republish before e2e. The example app, when the spec has one, is never what e2e drives.

The landing page, when the spec has one, is the host app's, so its browser test drives the host app: `/` renders without a session, its primary action reaches the target SPEC §5 names, a signed-in visitor sees "Open" instead, and the keyboard and 320 px checks pass. Its look is checked by the screenshot passes of `knowledge/landing-page.md` §8, not by pixel comparisons.

How a screen looks is judged by eye, on the images `bun run screens` captures (`knowledge/ui-design.md` §7), never by a pixel comparison.

A browser test covers what only a browser shows: layout, focus, a real router and a real server. Everything else is a unit's test, which runs in a fraction of the time.

## 8. Running tests

```bash
bun run test > $log 2>&1; echo "exit=$?"; rg -A1 '^\(fail\)|^ *\d+ (pass|fail)$|^Ran ' $log   # every package
cd packages/<app>-plugin && bun test --isolate <file>                                       # one file
```

- A failing test's error is printed above its `(fail)` line: read it with `rg -B30 '^\(fail\)' $log`.
- Never cut `bun test`'s output with a bare `tail` or `head`.
- `bun run validate` runs the tests with the lint, the typecheck and the build.
- **While you work, run only what the change touches:** the files' own tests, and the generated suites when a policy changed. Everything runs once, before the round merges, or on main after every few merges when several are built toward a goal ([round-review.md](round-review.md) §1).
- **"Today" is the tenant's.** A test or a helper that counts days takes them from the time zone its fixture has, not from UTC, or it fails for some hours of every day and stops someone else's merge.
- **When several agents share the computer,** every run goes through a lane, `bash scripts/run-lane.sh light|heavy <command>` (`AGENTS.md`, Building in parallel). Never start a command in a lane from inside a command of the same lane: it waits for itself.

## 9. Before it ships

- [ ] **It fails without the fix.** Break the behavior it guards, see it fail, and put it back.
- [ ] **Public surfaces,** values and whole refusals ([§1](#1-what-earns-a-test), [§3](#3-assertions)).
- [ ] **Suites extended, not copied** ([§4](#4-the-plugin), [§5](#5-the-ui-package)).
- [ ] **Rules proved** by property tests ([§4](#property-tests)), and each state machine by the tests of [state-machines.md](state-machines.md) §6.
- [ ] **Nothing redundant.** No other test already fails for the same mistake.
- [ ] **Nothing live or slow.** No live vendor, no temporary directory, no sleep, no retry and no skip.
- [ ] **Checks.** `bun run validate` passes.
