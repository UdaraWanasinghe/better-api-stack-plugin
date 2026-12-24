---
name: write-docs
description: Writes or reviews the product's docs (the TSDoc and OpenAPI text the API reference is generated from, the host app's docs in apps/<app>-app/docs, and, when the project has a docs site, the MDX pages in docs with their previews and code examples in docs-examples) to knowledge/docs-writing.md and knowledge/docs-site.md, then checks them against the code, the tests and a cold read. Use for an export's TSDoc, an endpoint's description, a host app doc, a new page, a prose edit, a preview or example, or a docs review.
metadata:
  internal: true
---

# Write the product's docs

The bar: a reader does the task from the page alone, and every claim on it is what the code does today.

Size the work to the request. For a small edit, such as a sentence, a caption, a field's TSDoc or a typo, read the guide's sections that apply and the section you're changing, verify any API claim you change, and reread that section. For a new page, a new doc, a new section or a rewrite, follow the steps below. Either way, run only the checks the change reaches.

Honor the requested scope: a review produces findings, a draft stays in chat, and an edit changes files. Treat existing wording and structure as intentional; suggest unrelated improvements separately.

**The docs site exists only when the spec says so.** Without one, [`knowledge/docs-site.md`](../../../knowledge/docs-site.md) doesn't apply, and nothing here is a reason to add `docs/`, `landing/` or `docs-examples/`. The TSDoc and the host app's docs are there either way.

## 1. Read the guide and find the twin

Read [`knowledge/docs-writing.md`](../../../knowledge/docs-writing.md): its introduction and §1 to §3 for every change, then the section for what you're writing. A bare § is that file's; the site's sections are [`knowledge/docs-site.md`](../../../knowledge/docs-site.md)'s, and are named so:

| You're writing | Read | Start from |
| --- | --- | --- |
| An export's TSDoc, a function's JSDoc, an endpoint's `description` | §4, and §5 for a deprecation | A sibling export in the same folder |
| A command in any doc | §6 | The `package.json` or the CLI's help it comes from |
| A host app doc | §7 | Another file in `apps/<app>-app/docs/`, and §7's table for what each file holds |
| A module page | docs-site.md §1, §2 | Another module page; until there is one, better-api's `docs/plugins/organization.mdx`, with its examples in `docs-examples/src/plugins/organization/` |
| A component or page's page | docs-site.md §1, §3 | A page in the same group; until there is one, ui-kit's `docs/(ready-made)/pricing-table.mdx` |
| A concept, Reference or Operations page | docs-site.md §1, §4 | A page of the same kind; until there is one, organization-ui's `docs/(guides)/` |
| A preview | docs-site.md §5 | The twin page's file in `docs-examples/src/<app>-ui/`; until there is one, ui-kit's `docs-examples/src/pricing-table.tsx` |
| A code example | docs-site.md §6 | The twin page's region in `docs-examples/src/<app>/`, its `src/demo/<page>.tsx` or its `src/usage/<page>.tsx`; until there is one, ui-kit's `docs-examples/src/demo/pricing-table.tsx` and `src/usage/pricing-table.tsx` |

better-api's, ui-kit's and organization-ui's checkouts are normally beside this one, as `../better-api/`, `../ui-kit/` and `../organization-ui/`. A twin outside the repository shows the shape: copy its sections, order and phrasing, never its subject. A page that a kit's docs already hold is linked, never copied (docs-site.md §1, Links to other docs). With no twin of the kind anywhere, write from the guide's template, and say so in your report.

Then read the page or doc being changed, or for a new page its neighbors in the group's `meta.json`, so it continues what the reader already knows. Name what this page adds and which concepts can be linked instead of repeated.

## 2. Check what the code does

For every behavior the page states or you change, read the exported types, the implementation and the tests. This matters most for defaults, controlled and uncontrolled props, who may call an endpoint, the error codes it refuses with, persistence (cookies, storage), server rendering and hydration, keyboard support and translated text. Resolve a mismatch against the code, not against the prose or the TSDoc. Keep planned capabilities out of the page.

- **Access comes from the policies,** never from a route or a page: who may call an operation is its policy's requirement (`knowledge/architecture.md`, Policies and access).
- **A component built on a kit's** takes much of its behavior from the kit's component: check the kit's types for a prop the product passes through, not only the product's own.
- **An environment variable** is checked against what the host app reads, so `configuration.md` lists every one and only those (§7).
- **A command** is checked against the `package.json` or the CLI's help it comes from (§6).

## 3. Write it

Apply the guide to the requested scope. The parts that look wrong when missed:

- **The API reference is the TSDoc.** A prop's or an option's description, its default (`@defaultValue`) and the error codes a call fails with change in the source, and the generated tables follow (§4).
- **Summaries are short:** one sentence of 12 words or fewer, a component's of 10 to 12, starting with a verb in the present tense where §4 asks for one.
- **A renamed or removed export** gets §5's deprecation: its replacement and the version.
- **A change to deploying, configuring or running the app** reaches `apps/<app>-app/docs/` in the same commit (§7).
- **A component page follows docs-site.md §3's layout,** like shadcn/ui's: the top example with its code, Usage (the imports and the least JSX, no prose), Composition, one `##` per example with its preview and code, Accessibility, API reference, Related. A sentence or two per section, since readers skim.
- **With a docs site, a page's text and its previews are one change.** Each preview is in `DOCS_COMPONENTS`, named `<App><Page><Section>Demo`, with its code in a `PreviewCode` and the sentence before it saying what to try (docs-site.md §5).
- **With a docs site, code is included, never typed into a page**: a `// #region <section-slug>` in `docs-examples/src` or the host app's files, included with `<include cwd>` (docs-site.md §6). Write the code itself with `write-code`, and `unslop`'s rules for examples.

## 4. Check it

Run each the change reaches, and check the exit code:

```bash
bunx biome check --write --reporter=github <each changed file>
bun run typecheck                                                          # covers docs-examples and landing, with a docs site
bun run validate                                                           # once before the round merges
```

With a docs site, also:

```bash
cd docs-examples && bun test --isolate <each example test the change reaches>
cd docs-examples && bun test --isolate src/demos.test.tsx                  # the smoke test: every preview renders
bun run --cwd landing build                                                # a changed page, MDX component, table or include
```

When the docs site is already running (`bun run --cwd landing dev`), open the changed page: try each changed preview's interaction, in each of the product's languages and right to left, at 320 CSS pixels wide, and check the reference tables a TSDoc change reaches. Leave the server as you found it.

## 5. Read it cold

Reread the changed section, page or doc as its reader would: a developer skimming a component page for the example they need, or reading from Get started on, an operator from a task's first line to its check. Walk docs-writing.md §8, "Before it ships", and docs-site.md §7 for a page, then:

- Can the reader do the task from this page alone?
- Is every sentence true of the code you read in step 2?
- Is anything explained here that a linked page, or a building block's docs, already explains?
- Does every heading still match the links that point at it?

## 6. Unslop

Run `unslop` on the diff before every commit, and commit only once it finds nothing.
