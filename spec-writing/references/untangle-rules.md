# Untangling, from the first line

This is the method of this plugin's `untangle-codebase` skill, applied to a design before code exists, together with the patterns that came out of applying it to earlier better-api products. The same rules go into the new repository's `CLAUDE.md`, so the code stays untangled as it's written.

## Contents
- [Why](#why)
- [The one question](#the-one-question)
- [Listing problems](#listing-problems)
- [Redesigning](#redesigning)
- [The decision log](#the-decision-log)
- [Patterns and the tangles they prevent](#patterns-and-the-tangles-they-prevent)
- [Comments and tests](#comments-and-tests)
- [When the design is done](#when-the-design-is-done)

## Why

- **Better output:** agents write better code in a well-structured codebase.
- **Cheaper, faster changes:** agents spend fewer tokens searching and more on the problem.
- **Fewer silent breaks:** agents break less without noticing.
- **Faster debugging:** agents find root causes faster.

A tangle in the spec becomes a tangle in every file built from it, so the spec is the cheapest place to remove one.

## The one question

**Should these pieces change together?** Ask it of every table, rule, field, operation and module in the spec.

## Listing problems

Write down every place the design answers the question wrong, before changing anything. There are only three ways to get it wrong, plus special cases.

**Hidden links:** pieces that must change together, where the design doesn't show it.
- **Copies.** The same rule, list, value or fact in two places: two tables that must agree, overlapping enums, two fields that record one fact, a stored value that duplicates a derivable one, a relationship stored on both sides.
- **Reading another's state.** A module reads state or config another sets, without that being explicit. For example, host config that must match plugin internals.
- **Split features.** A feature split across modules or sections, so one change needs all of them.
- **Conventions callers must know.** A middleware every endpoint must mount, a job the host must schedule, a call order.

**Needless links:** pieces tied together that change for different reasons.
- **Depending on internals.** Another plugin's endpoint paths, translation keys or tables, where a stable interface exists or should.
- **Stable on volatile.** Stable code depending on volatile code: the kernel on a module, a lower layer on a higher one.
- **Caller vocabulary.** A general mechanism with a parameter only one workflow understands.
- **Presentation in the server.** The server owning wording or locale.
- **Shallow interfaces.** An interface that changes whenever its internals do.

**Surplus:** pieces with no reason of their own to change.
- **Wrappers.** An operation that repeats another with a filter.
- **Speculative generality.** Options, settings and feature flags for things that never vary.
- **Dead declarations.** Things enabled or declared that nothing uses.
- **Models that should be fields.** Statuses and counts that could be derived.

**Special cases:** code or rules that exist for one situation instead of following from how the system works. Each one is a requirement the design never accounted for, so use them to find out what the system needs to be:
- an `if` for one value, role, entity or plan;
- a parameter for one caller;
- a per-role exception, or a magic threshold outside the constants module;
- a lifecycle or vocabulary that differs between similar records;
- in code: a swallowed exception, a retry or sleep, a disabled test.

## Redesigning

- **Work from first principles.** Design the fix as if the system had known today's requirements from the start. Look for the **one fix behind several problems**, which often looks nothing like them. Don't fix special cases one by one.
- **Test every fix the same way:** pieces that change together end up together, pieces that don't aren't tied, and everything depends on what changes less.
- **Remove what the redesign makes unnecessary,** and keep the special cases the system still needs. List the kept ones, each with its reason.
- **A fix can create a new tangle,** most often a new copy or an operation in the wrong layer. Re-read the parts of the spec the fix touched, and search for the old names of what it removed.

## The decision log

Record each fix in the spec's Decisions table, written above the problems it solves:

```md
| D7 | Files live in a private bucket the app owns; every access is brokered | User-owned objects die with the user; tenancy must be checked per access | Per-user objects; public files |
```

While working, keep a running list in this format, which survives context compaction:

```md
- Make every user action a command with a name, a handler and an undo, so the toolbar, menu, shortcuts, palette and undo history all run from one list.
  - `ui/Toolbar.tsx:40` and `ui/Menu.tsx:22` call the same actions, each with its own check for when they're disabled.
  - `ui/CommandPalette.tsx:55` keeps its own list of actions, and it's missing the newer ones.
```

## Patterns and the tangles they prevent

These came from untangling earlier better-api product designs. Adopt one where its tangle exists in your domain, and name it in the spec. Don't adopt them blindly: the domain's principles decide.

| Pattern | The tangle it prevents |
| --- | --- |
| **One policy per operation** (requirement, effect, writes, allowance, action), read by the factory, enforcement, the UI and the docs | Permissions written in four places; middleware every endpoint must remember to mount; the UI disagreeing with the server |
| **One fixed requirement per policy.** Split state- or type-dependent operations (`discard-` vs `void-`, `share-<type>`). | `can()` and the agreement tests can't answer "update (draft) or approve (final)" |
| **Workflows compute requirements from the commands they call; queries add none** | Workflows restating other modules' permissions and going out of step |
| **Modules in layers; aggregates for reads and workflows for writes that span them** | Module cycles; low modules asking high ones for derived data |
| **References point down; the referring record is the higher one** | A module validating a record it may not read |
| **A kernel that never imports a module; ports filled by the composition root** | Infrastructure depending on the domain |
| **One `lifecycle` field owned by `history/`; record kinds; domain statuses beside it** | Per-entity lifecycles; vocabulary drift (void, cancel, archive…) |
| **Registers keep full history; amendments need a reason; transitions are idempotent** | Lists of "identifying fields"; concurrency special cases |
| **A parent table per entry type; new work always has a parent** | Read-only rules that need exceptions |
| **Derive rather than store** (states, counts, end dates, usage) | Stored values going stale; background jobs keeping them in step |
| **One constants module; tenant settings only where tenants differ** | Magic numbers in several places; options nobody changes |
| **Audience declared on fields; one sharing rule; codes, not words, from the server** | Allowlist tables that must agree; the server owning locale |
| **The plugin owns the role model across plugins; a special right is a capability, not a label** | Roles defined twice; a qualification recorded in two places (a role and a profile flag); seat loopholes through custom roles |
| **Allowances, with a floor, from billing's catalog; billing's own trial; access modes from effects** | Feature flags; plan names in code; a second trial concept; a tenant unable to set up |
| **Data on extended models (`input: false`); database hooks, not request hooks** | 1:1 side tables; half-made tenants; dependence on another plugin's endpoint paths |
| **A host contract stated once; `init` verifies it; one `notify` callback** | Host config that must match plugin internals, with nothing checking it |
| **Building-block gaps go upstream** | Workaround copies that rebuild another library's internals |

## Comments and tests

Offer both in the interview, with these exact descriptions. The ones chosen go into `CLAUDE.md` as rules for code as it's written.

**Comments**: "Remove comments that only restate the code."
- A comment that restates the implementation, like `// sort first so the binary search works`, only changes when the code does, so it has no reason of its own to change. Don't write one.
- A comment about something outside the code, like `// the proxy drops websockets, so we poll`, changes when that does, and the code can't show it. Write those.
- A comment explaining a workaround goes when the problem behind the workaround does.

**Tests**: "Remove tests that wouldn't catch a real bug, and fix the ones that fail without one."
- A test must fail on a regression, and only then.
- A test that repeats the implementation checks the same interpretation against itself. Don't write one.
- A test tied to internals breaks when the code changes and the behaviour doesn't. Test behaviour through public surfaces instead.
- A test that can't fail checks nothing. Don't write one.
- Prefer generated suites over the policies (the security matrix, the lifecycle matrix, access agreement) to a copy per endpoint.

## When the design is done

- As few special cases are left as possible, and the ones left are listed with reasons. How many remain is the best measure of how close you are.
- A typical change lands in one module.
- Every dependency arrow is reasonable, and nothing depends on something more volatile than itself.
- An audit round with a strict bar finds nothing worth fixing, or three rounds are done and what's left is listed.
- The brief's requirements are all still covered. Check the brief → module table again at the end.
