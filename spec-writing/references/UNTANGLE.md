# Untangled code

How to keep `<app>`'s code untangled as it grows. These rules sit on top of better-api's conventions, which `PLUGINS.md`, `DESIGN.md`, `TEST.md` and `DOCS.md` hold: the conventions say where things go, and these rules say how to spot code that breaks them, and how to fix it. Read it before a structural change, such as a new file, a new module or a new dependency between pieces, and when reviewing one. `<app>` and `<App>` stand for the names `SPEC.md` gives. The examples use an `Order` record.

## Contents
- [1. Why, and the one question](#1-why-and-the-one-question)
- [2. Where each kind of change goes](#2-where-each-kind-of-change-goes)
- [3. Tangles to spot in code](#3-tangles-to-spot-in-code)
- [4. Special cases are design signals](#4-special-cases-are-design-signals)
- [5. Comments](#5-comments)
- [6. Fixing a tangle](#6-fixing-a-tangle)
- [7. Done when](#7-done-when)

## 1. Why, and the one question

Untangled code is code an agent can change safely:
- **It reads less per change,** because what it has to change is in one place.
- **It breaks less without noticing,** because what must change together is visibly together.
- **It debugs faster,** because a cause has one home.

Every structural choice answers one question: **should these pieces change together?**
- Pieces that change together live together.
- Pieces that change for different reasons stay untied.
- Everything depends on what changes less.

## 2. Where each kind of change goes

| You're adding | It goes |
| --- | --- |
| A business rule | `<app>-plugin`. A screen goes in `<app>-ui`, wiring in `apps/<app>-app`. |
| An operation | Its policy first, in `policies/<resource>.ts` (SPEC §9.5), keyed by surface and name, then its route, built by `createOperation` (`PLUGINS.md` §14). The policy is the only place its requirement, effect, writes, capability flag, allowance and activity action are written. It holds one fixed requirement: if the requirement would depend on a record's state or type, split the operation. |
| Pure domain logic | `domain/`: imported by both the plugin and `<app>-ui` |
| A fixed value (a threshold, a lifetime, a window, a limit, an enum) | The plugin's constants, its one home |
| Code that touches a building block | Only the folders SPEC §9.3's folder table lets reach that block |
| A read or a write of the product's records | Its resource's file in `adapter/`, reached through `get<App>Adapter(ctx)`. Nothing else reads or writes the product's tables. |
| A read of a lower-layer module | That resource's reads, in `adapter/<resource>.ts`. A resource reads only the layers below it (SPEC §9.3). |
| A read spanning modules, or needing a higher layer | A helper in `api/routes/helpers/`, reading each resource's adapter |
| A write changing several modules' records | A route's steps, `api/routes/helpers/<route-file>-steps.ts`, calling each resource's writes. Its requirement is computed from the commands it calls, each declared in `policies/`. |
| Something a service in `utils/` needs from the records | A port in `<App>Ports`, filled from the adapter in `resolve-options.ts`. `utils/` never imports `adapter/`. |
| A database hook | `database-hooks/`, in the file whose rule it enforces |
| A value other records already determine | Derived when read (SPEC §5.0) |
| A relationship | Stored once, on the child. References point down the layers. |
| A field | Declared in the schema, with its `audience` where SPEC §4 gives fields one. Customer views follow from it. |
| A record type | Classified by its kind (SPEC §5.0). It takes the shared lifecycle, never one of its own; domain statuses sit beside it. |
| A component or a page | `<app>-ui`, laid out as `DESIGN.md` §3 says |
| A user-facing word | `<app>-ui`'s `<app>` namespace. The API returns codes and numbers. |
| A design decision that changes SPEC §13.5 | The spec, in the same commit |

The folder names are the defaults. Where SPEC §9.2 names a folder differently, such as `domain/` after the domain, the spec's name holds.

`bun run deps:check`, which `validate` runs, fails on any import against SPEC §9.3's arrows, and on any cycle.

## 3. Tangles to spot in code

A tangle is a place where the code answers [the one question](#1-why-and-the-one-question) wrong. There are only three ways to get it wrong, plus special cases ([§4](#4-special-cases-are-design-signals)). Each entry below is a form a tangle takes in this stack, then the fix better-api's conventions already give. Use that fix rather than inventing one.

### Hidden links

Pieces that must change together, where nothing in the code shows it.

- **A rule written twice.** A route checks a permission its policy already declares, or the UI hides a button with `if (role === "owner")`. Change the policy, and the others silently disagree. The policy is the one place: `createOperation` enforces it, and the UI asks `can(operation)` from `get-<app>-access` (`PLUGINS.md` §7, §9).
- **A list or a value written twice.** An order-status union in the plugin and another in the UI, or "14 days" in a refund handler and in a label. Change one, and the other lies. The value lives in the plugin's constants, and the UI imports it from `./constants`.
- **A schema written twice.** The endpoint validates with one zod schema, and the form with another. The form then accepts what the endpoint refuses. One `build<Action><Entity>Validator`, which both call (`PLUGINS.md` §10).
- **A fact stored twice.** A `total` column beside the order's items goes stale when an item changes. Derive it when read (SPEC §5.0).
- **Config the host must keep in step.** The plugin needs an option on another plugin, and nothing says so until the first request fails. `init` checks it and throws `APIConfigError` naming the fix (`PLUGINS.md` §5).
- **State read from somewhere unseen.** A route reads the session's active organization, so its answer depends on the user's last switch in another tab. Each page passes its tenant's id to every operation. A value one part sets for another travels through the endpoint context or a request-scoped accessor in `hooks/`, never a module-level variable.
- **One feature in many places.** An order's rules sit in a helper, a route and a component, so one change needs all three and nothing groups them. One resource is `adapter/orders.ts`, `policies/orders.ts` and the `order-*.ts` routes, named so they sort together (`PLUGINS.md` §2). One component group is one folder (`DESIGN.md` §3).
- **A step every caller must remember.** Every route has to mount the session middleware, check read-only mode, open a transaction and record activity, and one forgets. `createOperation` does all four (`PLUGINS.md` §9). A part that works only inside its root throws an error that names the root (`DESIGN.md` §4).

### Needless links

Pieces tied together that change for different reasons.

- **Reaching into another package.** The product reads another plugin's tables, hooks its endpoint paths, writes a kit's translation keys or copies a kit's component. That package changes for its own reasons, and the product breaks. Use its adapter (`getOrgAdapter`), a database hook on its model, or its public API: props, children and callbacks (`PLUGINS.md` §8, `DESIGN.md` §1).
- **Shared code on one resource's tables.** A service in `utils/`, such as entitlements or storage, imports `adapter/`, so it changes whenever one resource's tables do. A port in `<App>Ports` instead (`PLUGINS.md` §11).
- **A lower layer reading a higher one.** `adapter/customers.ts` reads orders, which sit in a higher layer. The read moves up, into a route helper, and references point down (SPEC §9.3).
- **Pure logic tied to a library.** `domain/` imports zod or core, or `<app>-ui` imports the router. `domain/` imports only the constants. Links go through `PageLink` and `useOpenPage()` (`DESIGN.md` §5). `deps:check` fails on both.
- **A flag only one caller understands.** A general helper takes `{ forAdminPage: true }`, so it changes whenever that page does. The caller's own steps or helper does that part.
- **Presentation on the server.** A handler composes a user-facing sentence, or formats a date or an amount. Wording and locale change for the UI's reasons. The server returns codes and numbers, and the UI words them from its locales, with `Intl` (`DESIGN.md` §12).
- **An interface that changes with its insides.** An adapter exposes a generic `update(table, data)`, or a component grows a prop per variation (`showIcon`, `renderFooter`). Every caller changes with it. Methods named for the model (`cancelOrder`, `findOrderById`), and parts a caller replaces or leaves out (`DESIGN.md` §8).

### Surplus

Pieces with no reason of their own to change.

- **A wrapper.** A `list-open-orders` endpoint repeats `list-orders` with a filter, or a component renders a kit's component under a new name. It changes only when the original does. A filter in the original's query, or the kit's component itself.
- **Generality nobody uses.** An option no deployment sets, or a feature flag per plan. It needs docs, tests and types, for nothing. A constant, or an allowance, where a feature a plan lacks is an allowance of 0 (SPEC §8).
- **A dead declaration.** A statement no role grants, an error code nothing throws, an export nothing imports. Delete it. The docs' coverage test and `@internal` catch exports.
- **State that could be derived.** An `isPaid` column beside the payment records. Derive it when read.

## 4. Special cases are design signals

A special case is code written for one situation, instead of following from how the system works. Each one marks a requirement the design hasn't absorbed yet:
- an `if` on one role, entity, value or plan;
- a parameter only one caller understands;
- an option or a setting for something that never varies;
- a second copy of a list, an enum, a threshold or a rule;
- a magic number outside the constants;
- a lifecycle or a vocabulary that differs between similar records;
- a retry, a sleep, a swallowed error or a skipped test;
- a check every caller must remember to make.

When code reaches for one, find the general rule that makes it unnecessary, and change the design (and SPEC) to hold it:
- `if (plan === "pro")` is missing an allowance.
- `if (role === "owner")` is missing a permission in the policy.
- `await sleep(100)` while a hook catches up is missing one transaction holding both.
- A record type with an "archived" status of its own is missing the shared lifecycle.
- A swallowed error or a retry is missing the cause it works around.

A special case that genuinely stays goes in SPEC §13.6 (special cases kept), with its reason, so nobody removes it by mistake.

## 5. Comments

- **Comment the world outside the code:** a provider's behavior, a domain convention, a regulation, the reason a workaround exists. The code can't show those, and they change when the world does.
- **Don't restate the code.** A comment on what the code does, or in what order, changes only when the code does, so it has no reason of its own to exist, even when it's phrased as a why.
- **A workaround's comment leaves with the workaround.** When a fix removes the problem behind it, the comment goes too.

TSDoc and JSDoc are a different matter: `DOCS.md` §4 and `CLAUDE.md` cover them.

## 6. Fixing a tangle

When you find tangles, in your change or near it:

1. **List them first,** before changing anything: each one, where it is, and its category.
2. **Redesign from first principles.** Design the fix as if the system had known today's requirements from the start. Look for the **one fix behind several problems**, which often looks nothing like them. Don't fix special cases one by one.
3. **Test the fix against [the one question](#1-why-and-the-one-question),** even one that looks better.
4. **Fix, and remove what the fix makes unnecessary:** the copies, the flags, the special cases it absorbs. A fix can make a new tangle, most often a new copy or a read in the wrong layer, so re-read what it touched and search for the old names of what it removed.
5. **Record it.** A fix that changes the design goes in SPEC §13.5 in the same commit, with the problems it solves as its reason. A fix too big for the task at hand goes in `BACKLOG.md`, under its severity.

For a longer refactor, keep a running list with each fix above the problems it solves, so it survives context compaction:

```md
- Make every operation one policy that createOperation, the UI's can() and the activity list all read.
  - `order-cancel.ts` checks `order: ["cancel"]` itself, and its policy says `order: ["update"]`.
  - `OrdersCancelButton` hides itself with `if (role === "owner")`.
  - Two routes forget to record their activity.
```

## 7. Done when

- A typical change lands in one place.
- Every import is reasonable, nothing depends on something that changes more than itself, and `deps:check` passes.
- As few special cases remain as possible, and each one kept is in SPEC §13.6 with its reason. How many remain is the best measure of how close the code is.
- Behavior is what it was, apart from the bugs the change fixed, and the tests pass (`TEST.md`).

Before a structural change ships:

- [ ] **The question.** Each new file and each new dependency answers it right ([§1](#1-why-and-the-one-question)).
- [ ] **One home.** No rule, list, value, schema or fact is written twice ([§3](#3-tangles-to-spot-in-code)).
- [ ] **No reaching in.** Nothing reads another package's internals, and nothing depends on what changes more than itself.
- [ ] **No surplus.** No wrapper, unused option or dead declaration.
- [ ] **Special cases.** Each one is removed, or recorded in SPEC §13.6 ([§4](#4-special-cases-are-design-signals)).
- [ ] **Comments.** Only the world outside the code ([§5](#5-comments)).
- [ ] **Checks.** `bun run validate` passes, `deps:check` among it.
