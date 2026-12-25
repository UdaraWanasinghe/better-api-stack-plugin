---
name: write-code
description: Writes and edits the product's code (the UI package's components, hooks, lib, locales and tests, the host app's wiring, routes, layouts, scripts, landing page and e2e mode, the example app when the spec has one, the browser tests and the workspace scripts) the way a React and TypeScript expert would, to knowledge/code-standard.md and the rules for its kind, handing plugin work to plugin-writing and docs to write-docs, then checks it with Biome, the typecheck, the tests, the checklists and a cold read. Use whenever you write or change code in this repository, before you call the change done.
metadata:
  internal: true
---

# Write the product's code

The bar: a React expert reads a component, and a TypeScript expert any other file, and says "this is how I'd write it", and anyone else reads it top to bottom without stopping. Readable first, then fast, never clever.

## 1. Find the twin

Every piece of code has a twin that already does it well. Open it before you write a line, and copy its shape, names and order. [`knowledge/architecture.md`](../../../knowledge/architecture.md)'s Layers and "Where a piece goes" say where each kind of code goes.

Once the repository has a file of the kind, that file is the twin. Until then, it's a UI kit's, in the table below. Its paths are in organization-ui's checkout, normally beside this one as `../organization-ui/`, under `packages/organization-ui/src` unless they start with `examples/` or `e2e/`. ui-kit, auth-ui and vault-ui are laid out the same way, so a twin there serves as well.

| You're writing | Start from |
| --- | --- |
| A component group over `QueryPaginator` | `components/teams/teams.tsx`, its parts in `teams-parts.tsx` and its row actions in `use-teams-row-actions.ts` ([`knowledge/ui-writing.md`](../../../knowledge/ui-writing.md) §4) |
| A create or update panel, and its form | `components/create-team/create-team.tsx`, its options in `create-team-context.ts`, its form in `create-team-form.tsx` (§6, and ui-writing.md §2's form row) |
| A dialog that confirms | `components/leave-organization/leave-organization-dialog.tsx` (§6) |
| A page that lists | `components/teams-page/teams-page.tsx` (§5) |
| A record's page | `components/team-page/team-page.tsx` (§5) |
| A hook around a request | `hooks/use-organization.ts`, a query with its key from `lib/query-keys.ts`, or `hooks/use-create-team.ts`, a mutation on `hooks/use-organization-mutation.ts` (§7) |
| Logic that isn't JSX | `lib/permissions.ts`, and its test `lib/permissions.test.ts` |
| A flow that waits, retries or goes offline | No twin in the kits: the upload machine in [`knowledge/state-machines.md`](../../../knowledge/state-machines.md) §4 |
| A user-facing word | `locales/en.ts` for the shape, split here into a file per component folder, then the same key in every other locale (§12) |
| A component's test | `components/teams-page/teams-page.test.tsx` and its `teams-page.cases.tsx`, on the harness in `test/` ([`knowledge/testing.md`](../../../knowledge/testing.md) §5) |
| A server render's test | `components/members/members.server.test.tsx` |
| A browser test | `e2e/tests/teams.e2e.ts` (testing.md §7) |
| The host app's e2e mode: its API, fakes and seed | SPEC §9's host app subsection for what it holds. It has no twin outside the repository |
| An example app page, when the spec has one | `examples/organization-ui-example/src/routes/_console.$slug.teams.index.tsx`, listed in `src/lib/navigation.ts` |
| The host app's mount, providers, routes and layouts | SPEC §9.4 and §9's host app subsection for what they hold; the kit's example app for the shape, when it's on the same framework (organization-ui's is on TanStack Start) |
| The landing page | [`knowledge/landing-page.md`](../../../knowledge/landing-page.md) §6 and SPEC §5. It has no twin outside the repository |
| A workspace script | `scripts/refresh-local-deps.ts` in this repository |
| Anything in `packages/<app>-plugin` | Hand it to `plugin-writing` |
| A docs page, preview, code example, host app doc, or an export's TSDoc on its own | Hand it to `write-docs` |

- **Copy a twin's shape, never its component.** A kit's twin shows how a component is built. What a kit already ships is rendered from the kit, never rebuilt or copied here (ui-writing.md §1).
- **Copy its shape, not its comments.** Older files carry more comments than `unslop` allows. Where a twin and `knowledge/` disagree, `knowledge/` holds, and SPEC holds over both.
- **The first file of a kind becomes the next one's twin,** so write it to the letter.
- **If two twins disagree,** one of them breaks a rule. Say so instead of picking one.
- With no checkout of the kit and no file of the kind yet, write from the rules and their examples, and say in your report that the file had no twin.

## 2. Read the rules the change touches

- **[`knowledge/code-standard.md`](../../../knowledge/code-standard.md)** for every change: the sections it touches (`rg -n '^## ' knowledge/code-standard.md`), and §6 "Before it ships" always.
- **[`knowledge/architecture.md`](../../../knowledge/architecture.md)** before a new file, folder, module or package, or a new import between pieces.
- **[`knowledge/ui-writing.md`](../../../knowledge/ui-writing.md)** for a component or a hook: §1 to §3 before a new one, §13 "Rendering on the server", §14 "React" and §15 "Re-renders" always, then the rest by what the change touches, and §18 "Before it ships".
- **[`knowledge/ui-design.md`](../../../knowledge/ui-design.md)** and SPEC §9's design direction for a screen, a layout or the navigation: §3 before writing it, and §7 once it renders.
- **[`knowledge/ui-copy.md`](../../../knowledge/ui-copy.md)** and SPEC §9's glossary for any text a user sees, emails included.
- **[`.agents/experts/react/knowledge.md`](../../experts/react/knowledge.md)**, part 1 and "Common mistakes to flag", and [`.agents/experts/react/decisions.md`](../../experts/react/decisions.md), for any React code. They're pinned to the React the kits install, so trust them over memory. Write in React 19's idiom: pure render, `ref` as a prop and no `forwardRef`, `<Context value>`, `use(Context)`, and no effect where an event handler or a value worked out during render belongs.
- **[`knowledge/testing.md`](../../../knowledge/testing.md)** before writing or changing a test.
- **[`knowledge/landing-page.md`](../../../knowledge/landing-page.md)** and SPEC §5's landing page subsection for anything on the landing page.
- **[`knowledge/security-practices.md`](../../../knowledge/security-practices.md)** before changing a path that guards a boundary.
- **`SPEC.md`**: §9 for where the piece goes, and the section of the feature for what it does.

## 3. Write it

The rules in `knowledge/code-standard.md` hold everywhere. The ones that make code look generated when missed, each stated in full in its section:

- **Reuse the kits.** What a kit ships is rendered from it, set up through its props, callbacks and parts. A need none of them meets goes upstream, as one of SPEC §13.3's dependencies (ui-writing.md §1).
- **One shape.** A component group is `<Name>` and a `<Name><Part>` per part, with ui-kit's names where ui-kit has the part, and `render` to change the element, never `as` or `asChild` (ui-writing.md §4, §8).
- **Behavior is ui-kit's.** Nothing imports ui-sdk. A part that grows a listener, a focus call or an `aria-*` attribute for something ui-kit's component does is in the wrong layer: use ui-kit's, or list the gap upstream (ui-writing.md §2, §9).
- **A look is the skin's.** Theme tokens only, sizes from core or in rem, variants through `cva`, logical properties, and nothing that fights the product's skin (ui-writing.md §11).
- **Every word is a locale key,** in every language (ui-writing.md §12), and reads as a person would say it (ui-copy.md §1 to §3).
- **Rules come from the plugin.** The UI reads `can(operation)`, the plugin's constants, domain and validator builders through its browser subpaths, and never works a rule out again (code-standard.md §5, Hidden links).
- **Requests go through the endpoint's hook and key function;** links through `PageLink` and `useOpenPage()`. The UI package calls no `fetch` and imports no router (architecture.md, Inside the UI package).
- **The host app only wires:** no business rule, no database call outside better-api, no endpoint besides the API mount (architecture.md, Layers).
- **Names in full words,** after the model they handle (`AGENTS.md`, Naming). Booleans read as questions.
- **No comment by default.** Write one only when a reader would get the code wrong without it (code-standard.md §3, Comments), in three lines at most. TSDoc on every export and JSDoc on every other function, to [`knowledge/docs-writing.md`](../../../knowledge/docs-writing.md) §4.
- **Validate at the edge, then trust.** No defensive code for cases the types rule out (code-standard.md §3).
- **No wrapper that only renames,** and no helper whose name says less than its body.
- **A renamed or removed export** is a breaking change, and gets docs-writing.md §5's deprecation (architecture.md, Package entries).

## 4. Check it

In tests and the typecheck, an import of another package by name loads its built `dist`, so build a package after changing it, before testing or typechecking what imports it. Run each and check the exit code, not the output:

```bash
bunx biome check --write --reporter=github <each changed file>
bun run typecheck                                        # quiet when it passes
(cd packages/<app>-ui && bun test --isolate <each test the change reaches>)
bun run build --logLevel error 2>&1 | sd '\x1b\[[0-9;]*m' '' | rg -v '^\s+at '; echo "exit=${pipestatus[1]}"
bun run validate                                         # once before the round merges, deps:check among it
```

- Pass Biome exact paths, never a folder: it rewrites files you didn't touch. Fix what each check reports and run it again until all pass.
- Run the browser tests when a flow `e2e/` drives changes. They start the host app in its e2e mode, which runs the packages from source, so they need no build first. Run any other check the root `package.json` names for what you changed too.
- For a change users can see, run `bun run screens`, open the images it touches and improve the weakest thing until a pass finds nothing (ui-design.md §7). Read the words there too (ui-copy.md §7).
- Read a failing test's error with `rg -B30 '^\(fail\)' $log`, never through a bare `tail` (testing.md §8). Hand a long log to the `log-reader` agent.

## 5. Read it cold

Walk `knowledge/code-standard.md` §6 and the checklist for the change's kind on the whole diff: ui-writing.md §18 for a component, ui-design.md §8 for a screen, ui-copy.md §8 for its words, testing.md §9 for a test, landing-page.md §9 for the landing page, security-practices.md §5 for a boundary. In the same read, take the view of a teammate who has never seen it. The React review is the `react-expert` agent's (step 6).

- Would an expert write it this way? If you can name a more idiomatic version, write that one.
- Is every name clear without its comment?
- Is anything duplicated that exists elsewhere: in this repository, in a kit, or in the plugin's browser subpaths?
- Does any function do two things, or any file hold two ideas?
- Is each piece in the layer and folder `knowledge/architecture.md` names, with its imports going downward?
- Does anything render again when nothing it shows changed (ui-writing.md §15)?

## 6. Unslop

Run `unslop` on the diff before every commit. It should find nothing; if it finds something, fix it and write the next change without that pattern. Before calling done a change to React code, wherever it is in the repository, ask the `react-expert` agent to review it.
