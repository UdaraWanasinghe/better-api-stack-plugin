# Untangling, from the first line

This is the method of this plugin's `untangle-codebase` skill, applied to a design before code exists. The usual fixes are the elements of [architecture.md](architecture.md), which names the tangle each prevents where it isn't obvious. The project's `CLAUDE.md`, copied from [CLAUDE.project.md](CLAUDE.project.md), carries the same rules into the new repository, for code.

## Contents
- [The one question](#the-one-question)
- [Listing problems](#listing-problems)
- [Redesigning](#redesigning)
- [The decision log](#the-decision-log)
- [What the design aims for](#what-the-design-aims-for)

## The one question

**Should these pieces change together?** Ask it of every table, rule, field, operation and module in the spec. Pieces that change together live together, pieces that change for different reasons aren't tied, and everything depends on what changes less. A tangle in the spec becomes a tangle in every file built from it, so the spec is the cheapest place to remove one.

## Listing problems

Write down every place the design answers the question wrong, before changing anything. There are only three ways to get it wrong, plus special cases.

**Hidden links:** pieces that must change together, where the design doesn't show it.
- **Copies.** The same rule, list, value or fact in two places: two tables that must agree, overlapping enums, two fields that record one fact, a stored value that duplicates a derivable one, a relationship stored on both sides.
- **Reading another's state.** A module reads state or config another sets, without that being explicit. For example, host config that must match plugin internals.
- **Split features.** A feature split across modules or sections, so one change needs all of them.
- **Conventions callers must know.** A middleware every endpoint must mount, a job the host must schedule, a call order.

**Needless links:** pieces tied together that change for different reasons.
- **Depending on internals.** Another plugin's endpoint paths, translation keys or tables, where a stable interface exists or should.
- **Stable on volatile.** Stable code depending on volatile code: a shared service on one resource's tables, a lower layer on a higher one.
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
- **Test every fix against [the one question](#the-one-question),** even one that looks better.
- **Remove what the redesign makes unnecessary,** and keep the special cases the system still needs. List the kept ones in the spec's §13.6, each with its reason, so audits don't flag them again.
- **A fix can create a new tangle,** most often a new copy or an operation in the wrong layer. Re-read the parts of the spec the fix touched, and search for the old names of what it removed.

## The decision log

Record each fix as a row of the spec's Decisions table (§13.5), with the problems it solves as its reason:

```md
| D7 | Files live in a private bucket the app owns; every access is brokered | User-owned objects die with the user; tenancy must be checked per access | Per-user objects; public files |
```

While working, keep a running list with each fix above the problems it solves, which survives context compaction:

```md
- Make every operation one policy that the factory, the enforcement, `can()` and the activity list all read.
  - §4's permission matrix and §9.6's catalog each list who may sign a note, and they disagree.
  - §5.4 makes every endpoint remember to mount the read-only check.
```

## What the design aims for

The audit rounds ([audit-prompts.md](audit-prompts.md)) work toward these, and stop by that file's rule even if one is still short:
- As few special cases are left as possible, and the ones left are listed with reasons. How many remain is the best measure of how close you are.
- A typical change lands in one module.
- Every dependency arrow is reasonable, and nothing depends on something more volatile than itself.
- The brief's requirements are all still covered. Check the brief → module table again at the end.
