# Code standard

How every file is written: the plugin, the UI package, the host app, tests, the example app when the spec has one, and the scripts. Readable first, then fast, never clever. [architecture.md](architecture.md) says where code goes. Each kind of file has its own rules on top of these: [plugin-writing.md](plugin-writing.md) for the plugin; [ui-writing.md](ui-writing.md) for components, with accessibility, usability, styling, locales, server rendering, React, re-renders and performance; [testing.md](testing.md) for tests; [docs-writing.md](docs-writing.md) for TSDoc and the docs; and [security-practices.md](security-practices.md) for code that guards a boundary.

## Contents
- [1. Style](#1-style)
- [2. Structure](#2-structure)
- [3. Names and functions](#3-names-and-functions)
- [4. Types](#4-types)
- [5. Untangled code](#5-untangled-code)
- [6. Before it ships](#6-before-it-ships)

## 1. Style

- **Biome 2 formats every file,** given exact paths, never a folder: `recommended`, with `style.useImportType: "error"`, two-space indents and double quotes. Let `bun run format` order the imports: builtins, packages, `@betterapi/**`, the UI kits, then paths.
- **An old violation is counted, never added to.** `oxlint-suppressions.json` holds how many of each rule a file had when the rule came. After fixing one, run `bunx oxlint --prune-suppressions`. Never run `--suppress-all` for a new one, whatever oxlint's message says.
- **`tsconfig.base.json` is `strict`,** with `verbatimModuleSyntax` (import types with `import type`) and `noUncheckedIndexedAccess`.
- **TSDoc on every export, JSDoc on every other function,** written to [docs-writing.md](docs-writing.md) §4.
- **Never write markup or a URL from a string.** No `innerHTML` or `dangerouslySetInnerHTML`, and no `href` or `src` built from text the product didn't write ([security-practices.md](security-practices.md) §3).

## 2. Structure

- **One job per module.** One endpoint, one component a caller renders alone, one concern per file. Split a module that holds two ideas, however short it is.
- **A barrel (`index.ts`) only at a public boundary:** a package's entry point, a subpath export, a component's folder. Sibling files import each other directly.
- **Reuse before you write.** Look first in the building blocks ([ui-writing.md](ui-writing.md) §1, [plugin-writing.md](plugin-writing.md)), then in this repository's shared code: `constants.ts`, `domain/` and `utils/` in the plugin; `src/lib`, `src/hooks` and `components/shared/` in the UI. Logic two places need moves to one shared module in the same change.
- **Missing functionality goes where it belongs.** A gap in a building block goes upstream, as one of SPEC §13.3's dependencies, never as a copy or a workaround here. A piece only this product needs is built once, in the layer [architecture.md](architecture.md) names, general enough for its second caller.
- **Side effects at the edges.** Decisions are pure functions with plain inputs, in `domain/` where the browser needs them too. Handlers, hooks, adapters and effects call them.
- **Logic with steps is a state machine,** in XState 5, with a drawing the user reviews ([state-machines.md](state-machines.md)). Never two booleans or dates that must agree, nor a `switch` over a status.
- **No dead code:** no commented-out code, unused exports, unread translation keys, leftover probes or `console.log`.
- **No dependency without a reason.** Write a helper before adding a package; dev tooling is fine. A vendor SDK is the host app's, and reaches the plugin as a callback.

## 3. Names and functions

- **Names say what a thing is or does,** in full words, after the model it handles (`AGENTS.md`, Naming). Booleans read as questions: `isFinal`, `hasAllowance`.
- **Short functions with one level of abstraction.** Return early instead of nesting; name a complex condition.
- **Plain data and functions** over classes and inheritance.
- **Validate at the edge, then trust.** A request body, a webhook, an environment variable or a vendor's answer is checked where it enters, by its validator. Inside, no defensive code for cases the types rule out.
- **No wrapper that only renames,** and no helper whose name says less than its body.

### Comments

Most code needs none. TSDoc and JSDoc are documentation, and [docs-writing.md](docs-writing.md) §4 governs them; these rules are for the comments inside a body.

- **Comment the world outside the code:** a library's or a vendor's behavior, a browser's or a screen reader's, a regulation the product follows.
- **Never restate the code:** what the next line does, what a value holds, how the pieces connect, even phrased as a why.
- **A comment that stops a wrong edit stays:** why a value is a constant, why a read happens before a write, why `src/index.ts` doesn't re-export `client.ts`.
- **A workaround's comment leaves with the workaround.**
- At most three lines, full sentences. Anything longer belongs in a doc, a test title or `knowledge/`.

## 4. Types

- **Precise types that infer well.** `unknown` and narrowing at a boundary are fine.
- **Types from their one source.** A body's type is its validator's, a record's comes from the schema, an operation's name from the policies, an error code from `error-codes.ts`. Never write the same shape twice by hand.
- **Casts only with a reason** the code makes obvious, or a comment. No `as never`; a cast at a typed boundary says why.
- **No return type the compiler infers,** unless a public type must be named.
- **No `Required<…>` on option types that grow:** each new option would break every caller.

## 5. Untangled code

Every structural choice answers one question: **should these pieces change together?** What changes together lives together, what changes for different reasons stays apart, and everything depends on what changes less.

### Tangles to spot

**Hidden links,** pieces that must change together where nothing shows it:

- A rule, value, schema or query key written twice: a component's `if (role === "owner")` beside the policies; a limit in the UI beside `constants.ts`; what a status means, or what a state allows, worked out from a record's dates beside its machine in `domain/`; an error code typed beside `error-codes.ts`; a form's zod schema beside the endpoint's validator. Take each from its one source: `can()` over the policies, the plugin's browser subpaths, the validator builder over `$schema`, one key function in the UI's `src/lib`.
- A building block's code copied here and edited.
- A step every caller must remember: an endpoint registered without `createOperation`, a host option `init` doesn't check, a part that works only in its root and doesn't throw an error naming it.

**Needless links,** pieces tied together that change for different reasons:

- A module that reads a higher layer, or a `utils/` service that imports `adapter/`: a composed read, a workflow or a port does the job ([architecture.md](architecture.md#inside-the-plugin)).
- A component tied to a router: links go through `PageLink` and `useOpenPage()`.
- A flag only one caller understands (`{ forAdminPage: true }`), or a prop per variation where a replaceable part would do.

**Surplus,** pieces with no reason of their own: a renaming wrapper, a prop no app sets, a plugin option no deployment varies (a constant or a `<tenant>` setting does), an option kept for one test, a stored value that can be derived, state an effect keeps in step.

### Special cases are design signals

An `if` on one role, `<tenant>`, locale or layout, a magic number, a fixed wait, a retry, a swallowed error or a skipped test marks a requirement the design hasn't absorbed. Find the general rule: an `if` on a role is missing a permission in the policies; `if (locale === "ar")` is missing logical properties; a `setTimeout` before a refetch is missing a row in the reads-again table; a copied kit component with one class changed is missing a part, or a variant upstream. One that genuinely stays says why in a comment, and one that shapes the design is listed in SPEC §13.6.

### Fixing a tangle

1. List them all before changing anything.
2. Redesign as if today's requirements were known from the start; look for one fix behind several problems.
3. Fix, remove what the fix makes unnecessary, and search for the old names.
4. A tangle whose fix needs the user's decision goes in `BACKLOG.md` (`AGENTS.md`, Backlog); a gap in a building block, upstream, as one of SPEC §13.3's dependencies.

## 6. Before it ships

Read the whole diff as a strict reviewer would:

- [ ] **Clean.** Clear names, one job per function and file, nothing written twice, nothing dead, no unexplained cast, as few special cases as possible.
- [ ] **Placed.** Each piece is in the layer and folder [architecture.md](architecture.md) names, and its imports go downward.
- [ ] **Its own checklist:** [plugin-writing.md](plugin-writing.md) §16 and [architecture.md](architecture.md#before-the-plugin-ships)'s for the plugin, [ui-writing.md](ui-writing.md) §18 for a component, [testing.md](testing.md) §9 for tests, [docs-writing.md](docs-writing.md) §8 for docs, [docs-site.md](docs-site.md) §7 for a docs page, and [security-practices.md](security-practices.md) §5 for a change on a boundary.
- [ ] **Behavior** is unchanged apart from what the task changes and the bugs it fixes.
- [ ] **Checks.** `bun run validate` passes, `deps:check` among it.
