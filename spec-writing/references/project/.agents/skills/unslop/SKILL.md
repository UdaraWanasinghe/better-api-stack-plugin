---
name: unslop
description: Removes generated-looking code from a diff or files anywhere in the product (the plugin, the UI package, the host app, tests, the example app when there is one, and scripts), like comments that restate the code, filler TSDoc and JSDoc, defensive checks for impossible cases, one-caller helpers and vague names, without changing behavior. Use on the diff before every commit, or when asked to clean up, trim comments or remove slop.
metadata:
  internal: true
---

# Unslop

Scope is the diff (`git diff` against the base) unless you're given files. Behavior never changes: the same tests pass before and after, and nothing public is renamed. The comment rules come from [`knowledge/code-standard.md`](../../../knowledge/code-standard.md) §3, "Comments", and the TSDoc and JSDoc rules from [`knowledge/docs-writing.md`](../../../knowledge/docs-writing.md) §4; this skill applies them.

## What goes

Each pattern, with what replaces it.

**A comment that says what the next line does.** Delete it. If the line isn't clear without it, rename something.

```ts
// Refuse the cancel when the order has shipped.
refuseShippedOrder({ order, error: SHOP_ERROR_CODES.ORDER_SHIPPED });
```

**A comment on every constant and field.** Most need none: the name and the type say what they are. Delete each one that doesn't stop a reader from getting the code wrong. An export's TSDoc and a function's JSDoc are required (code-standard.md §1), so they stay, and say more.

**A comment that explains the design.** What a value holds, where it's kept, who reads it, how the pieces connect. The code says that. Keep the one fact it can't show, in a line, or delete the comment.

```ts
// Before
/**
 * How long a draft order lives. `resolveShopOptions` applies it when the app
 * leaves `draftExpiresIn` out, the scheduled sweep reads it to find drafts to
 * discard, and the UI shows it in the draft's badge.
 */
const DEFAULT_DRAFT_EXPIRES_IN = 604_800;

// After
/** How long a draft order is kept before it's discarded, in seconds. */
const DEFAULT_DRAFT_EXPIRES_IN = 604_800;
```

**A comment longer than three lines.** Cut it to the reason. An explanation that needs more goes in a doc, a test title or `knowledge/`.

**A comment that narrates history or the task.** "Now we", "Updated to", "Fixed the bug where", "As requested". Delete it. Git holds the history.

**A section banner.** `// ---- Helpers ----`, `// State`. Delete it. Split the file if it needs signposts.

**TSDoc that repeats the name.** `/** The order. */ order`. Say what the reader can't see: the default (`@defaultValue`), the unit, the values allowed, when it's called, what happens on change (docs-writing.md §4).

**JSDoc that narrates the body.** A function's JSDoc says what a caller can rely on, never the body's steps, and `@param` says only what the type can't: units, ranges, what `undefined` means (docs-writing.md §4, Functions that aren't exported). Rewrite it to that.

**A route's doc comment that repeats its policy.** The permission and the activity action are the policy's. The comment keeps its method and path and what the route does (`knowledge/architecture.md`, Operations).

**A hedge or a sales word in a comment or a doc.** "Robust", "seamless", "comprehensive", "simply", "just", "easily", "ensure", "leverage", "utilize", "note that", "it's important to". Cut the word; if nothing is left, cut the comment.

**A defensive check the types already rule out.** `if (!orders) return` on `orders: Order[]`, `?? []` on a value that's never undefined, `try` around code that can't throw, a role checked again in a route whose policy requires it. Delete it. Narrow `unknown` at a boundary instead (code-standard.md §3).

**A cast or `!` with no reason.** Make the type right, or say why in a comment (code-standard.md §4).

**A one-caller helper, or a wrapper that only renames.** Inline it, unless its name explains something the call can't.

**A name that says nothing.** `data`, `result`, `item2`, `handleClick2`, `temp`, `flag`, `isValid2`, or a verb with no model, such as `findById`. Name what it is, after the model it handles (`AGENTS.md`, Naming): `canceledOrder`, `isOpen`, `findOrderById`.

**An option nobody passes,** a parameter with one value, a config object for one setting. Delete it (code-standard.md §5, Surplus).

**Logs, probes and commented-out code.** Delete them.

**In docs examples (`docs-examples/src`), when the project has a docs site, any comment docs-writing.md §13 doesn't ask for.** Only `// #region` and `// #endregion`, a comment saying what an app passes or changes, the JSDoc above a region, and tool directives (`biome-ignore`, `@__PURE__`) stay.

## What stays

- A comment that says why, in three lines at most: a library's, a vendor's, a browser's or a screen reader's behavior, an APG rule, a regulation the product follows, a trade-off, a gap in a building block (with its SPEC §13.3 dependency or `BACKLOG.md` entry), a link to the spec or the test that pins the behavior.
- A comment that stops a wrong edit (code-standard.md §3).
- The stack's words for its pieces: ui-kit's primitive, part and slot; better-api's endpoint, adapter, guard and hook; the design's policy, operation, command and port. And parentheses that hold code names, like "the trigger (`MenuTrigger`)".
- A special case's comment saying why it stays (code-standard.md §5, Special cases are design signals).
- TSDoc on every export and JSDoc on every other function. Make it say more; don't delete it.

## Steps

1. Make the changes.
2. Delete each comment left in the diff that "What stays" doesn't cover, and reread the code. If it still reads right, leave it deleted. Revert any change that doesn't make the code easier to read.
3. If you changed anything, run `bunx biome check --write --reporter=github <each changed file>`, `bun run typecheck`, and the tests of the files you touched ([`knowledge/testing.md`](../../../knowledge/testing.md) §8 has the commands). Build a package you changed before checking what imports it. Check exit codes. If you changed nothing, the checks run before this skill still stand.
4. If one pattern showed up in three or more files, add the Biome rule or the test that catches it. When which check fits is the user's call, put it in `BACKLOG.md` under Medium instead: where the pattern is, and the checks to choose from.
