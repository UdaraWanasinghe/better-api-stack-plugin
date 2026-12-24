# The docs site

How the docs site is built and written: its pages, previews and code examples. It applies only when the spec has a docs site. Without one, nothing here is a reason to add `docs/`, `landing/` or `docs-examples/`. Read it with [docs-writing.md](docs-writing.md), whose writing rules, names and `Order` record hold here too, before you add or change a page, a preview or an example.

## Contents
- [Standards](#standards)
- [1. The site](#1-the-site)
- [2. A module page](#2-a-module-page)
- [3. A component page](#3-a-component-page)
- [4. Other page templates](#4-other-page-templates)
- [5. Previews](#5-previews)
- [6. Code examples](#6-code-examples)
- [7. Before it ships](#7-before-it-ships)

## Standards

On top of [docs-writing.md's](docs-writing.md#standards):

- **[shadcn/ui](https://ui.shadcn.com/docs/components/base/accordion)'s component pages** for a component page's layout: the code first, a sentence or two of prose.
- **[The ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/)** (APG) for the keyboard tables.

## 1. The site

`landing/` renders `docs/` with Fumadocs, on TanStack Start and Vite, as one site for the plugin and the UI package.

The sidebar holds these groups, in this order:

| Group | Holds |
| --- | --- |
| Introduction | One page: what the product is, what it's built on, and its modules and components |
| Get started | Installing the plugin and the UI package, from nothing to a page on the screen |
| Concepts | What several pages share: the domain model, roles and permissions, a record's lifecycle, server rendering, errors, translations, styling |
| Modules | A page per module of the plugin ([§2](#2-a-module-page)) |
| Components | A page per component group, and per component that stands alone ([§3](#3-a-component-page)) |
| Pages | A page per ready-made page ([§3](#3-a-component-page)) |
| Reference | Generated: the plugin's options, access, hooks, functions, types, constants, translation keys and errors ([docs-writing.md §4](docs-writing.md#4-the-api-reference-and-tsdoc)) |
| Operations | The host app's docs ([docs-writing.md §7](docs-writing.md#7-the-host-apps-docs)) |

### The introduction

One short paragraph says what the product is, who it's for, and what it's built on: better-api and the UI kits it uses, each linked to its docs. A list of its modules and components follows, under their groups' names, each with its description and a link to its page. The page ends with a link to Get started.

### Get started

Numbered steps, in Fumadocs' `Steps`, from nothing to a page on the screen:

1. Install the packages, a `bash` block.
2. Register the plugin on the API, and its client plugin on the client.
3. Apply the schema: the command, labeled with who runs it ([docs-writing.md §6](docs-writing.md#6-commands)).
4. Generate the client.
5. Add the providers: better-api's and each UI kit's the product uses, then `<App>Provider`, over one query client.
6. Import the stylesheet.
7. Render a page, and check it works: what the reader should see.

Each step's code comes from the host app's files ([§6](#6-code-examples)).

### Order, file names and URLs

- In Modules, the modules come in the order the spec lists their layers, lowest first. In a group of components, the provider comes first, then the pages in the order users meet them: create, edit, the component that lists them, then the user's own lists.
- When Components or Pages hold many pages, they split into a group per module, named for it: "Order components", "Order pages".
- A page's file name is its title in kebab case, lowercase words joined by hyphens, without a leading article: `orders.mdx`, `create-order.mdx`, `orders-page.mdx`.
- A group is a Fumadocs route group, a folder in parentheses with its own `meta.json`, so a page's URL is `/docs/<page>` whatever its group. The root `meta.json` lists each group under a heading, `"---Components---"`, then `"...(components)"`, which lists the group's pages without a folder of their own in the sidebar.
- Every page is in its group's `meta.json`. A page that's in no `meta.json` isn't in the sidebar, and doesn't ship. Once published, a URL doesn't change.

### Links to other docs

- The first mention of another component, module or page links to its page.
- A component, a page or an endpoint of better-api or of a UI kit links to that project's docs, with an absolute URL, since `/docs/<page>` leads to this site's own page. Never copy their pages here: a component the product reuses from a kit gets no page of its own.

### Shared parts

`landing/` builds on `@betterapi/docs`, which the better-api docs sites share, and never keeps a copy of what it holds. A fix to one of them goes to better-api's `packages/docs`, so every site gets it.

| Entry | What `landing/` takes from it |
| --- | --- |
| `@betterapi/docs/mdx` | The remark plugins `docs.config.ts` runs: `remarkApiReference` for the Reference pages, with `entries` naming the plugin's and the UI package's modules (an `<api-reference>` names one with `package`) and `previews` the UI package's preview prefix ([§5](#5-previews)); `remarkPluginTables` for the endpoints, errors and schema tables; `remarkLocaleTables` for the translation keys and error codes tables; `remarkReferenceTypeTable` with `FIELDS_TABLE`; and the type-table generators |
| `@betterapi/docs/search` | `createDocsSearch(source)`, which `/api/search` answers with: the index is built once, and a page whose title is the query comes first |
| `@betterapi/docs/source` | `createDocPageReader(source)`, the docs route's page data |
| `@betterapi/docs/type-table` | `TypeTable`, what an `<auto-type-table>` compiles to |

What stays in `landing/` is the project's own: the layout and its links, the MDX components with `Preview` and the previews, the routes, the styles, and the Vite config.

## 2. A module page

Every module of the plugin has a page, and every module page follows this template, in this order. Leave out a section that doesn't apply; never keep one that says "None".

```
title, description
## <Tasks>          (one section per task)
## Access control   (who may do what, from the policies)
## Lifecycle        (when the module's record has states)
## API reference
## Related
```

### The top of the page

- **Title.** The module's name in words, in title case: "Orders".
- **Description.** One sentence of 10 to 12 words that states what the module adds. Start with a verb in the present tense: "Creates and tracks orders, from draft to delivery, for an organization's customers."
- **The first paragraph** says what the module needs: the modules below it that it reads, and the building blocks it relies on, such as organization-ui's members or billing-ui's plans, each linked.

### Tasks

Give each task a `##` section of its own, named with an imperative in sentence case: "Create an order", "Cancel an order". Order them as an app meets them, the most common first. In each one:

1. Say what the task does, in one sentence.
2. Show the code, included from `docs-examples/`: usually a call on the client, sometimes an option on the server.
3. Show what comes back, the `data` or the `error`, as the example's test checks it.
4. Name the options that change it, linked to their rows in the plugin's options table: ``[`orders.draftExpiresIn`](/docs/plugin-options#orders-options-draftExpiresIn)``.
5. Name the error codes it can fail with, and when.
6. Link to the component that does it in the UI.

### Access control

Who may call each of the module's endpoints, from the policies: a generated table of each endpoint, its surface and its requirement, with what the default roles grant. Then how an app changes it, linked to Roles and Permissions under Concepts. Never a hand-written copy of the policies.

### Lifecycle

When the module's record has states, a table of them, and of the endpoints that move a record from one to the next. It comes from the domain's constants, so it changes with them.

### API reference

These subsections, each a `###`, in this order. All are generated ([docs-writing.md §4](docs-writing.md#4-the-api-reference-and-tsdoc)); the page holds only the element and one sentence above it.

1. **Endpoints.** The client's call, named by the endpoint's path, with the server API's name for it, the endpoint's key, below; the method and path; and the description, one row per endpoint. The sentence above the table gives the path and the client's namespace they share, so the table shows only `createOrder()` and `POST /create-order`. An endpoint that an option turns on says which.
2. **Schema.** Each model the module adds, with its fields: name, type, whether it's required, and its description.
3. **Errors.** Each error code the module's endpoints can refuse with, and its English message.

The plugin's options are one table, on the Reference group's Plugin options page, with `id="plugin-options"`. A group of options, such as `orders`, is `object` in that table, linked to a table of its own under a `####` of its name, with the `id` of its name in kebab case and `-options`, so each row's anchor is `#orders-options-draftExpiresIn`.

### Related

Two to five links: the modules it reads, its components and pages, and the concepts it relies on. Each link is the page's name alone.

## 3. A component page

Every component group and every component that stands alone has a page, laid out like [shadcn/ui](https://ui.shadcn.com/docs/components/base/accordion)'s, in this order. Leave out a section that doesn't apply; never keep one that says "None".

```
title, description
top example         (a preview with its code)
## Usage
## Composition
## <Example>        (one ## per example: what users do, then states)
## Accessibility
## API reference
## Related
```

Readers skim. Say the least that lets them use the component, a sentence or two per section, and leave out what the props' descriptions already say.

A ready-made page has a page of its own in the Pages group, on the same template. Its Composition gives the page's tree down to its content part, and links to the group's page for the rest.

- **Title.** The component's name in words, in title case: "Orders", "Create Order", "Orders Page". A provider's page is named the same way: "<App> Provider".
- **Description.** One sentence of 10 to 12 words that states the component's purpose, starting with a verb in the present tense, without the component's name. It's the same sentence as the component's TSDoc summary ([docs-writing.md §4](docs-writing.md#4-the-api-reference-and-tsdoc)): "Lists an organization's orders and lets its staff manage them."
- **Top example.** The component as most apps render it, right under the description, as a preview with its code ([§5](#5-previews), [§6](#6-code-examples)).
- **Previews note.** When the previews read or change data, one short callout under the top example says that a demo server answers them from memory, and who the signed-in user is.
- **Usage.** No prose. Two code blocks: the imports, then the least JSX that renders the component.
- **Composition.** For a component made of exported parts. "Use the following composition to build `Orders`:" then a `text` tree of every part, root first, drawn with `├──`, `│` and `└──`. One more sentence only for a part that also works alone.
- **Examples.** A `##` each, named for what it shows, in sentence case: "Create an order", "Loading". The most common first, the states last, in this order: loading, empty, busy, refused, can't load, no permission, signed out. One or two sentences: the prop or part that does it, and what to try. Then its preview with its code. A behavior with nothing to show gets no section, since its prop's description covers it. Under no permission, name the permission each action needs, and link to Roles and Permissions.
- **Accessibility.** One line naming the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/) pattern or the ui-kit component the behavior comes from, linked, then a Key/Action table of the keys the component adds. A sentence on what a screen reader announces only where users couldn't guess it.
- **API reference,** with no prose above the tables, each a `###`: **Props** (one generated table per part that has props of its own ([docs-writing.md §4](docs-writing.md#4-the-api-reference-and-tsdoc)), under the part's name as a `####` in code style, the root first, then one line saying the other parts take the props of what they render), **Hooks** (one line each, linked to the Hooks page), **Query keys** (linked to the Server Rendering page), **Translation keys** (the generated table), **Error codes** (only this component's, ending with an "Anything else" row, whose message is the server's own, else the package's "Something went wrong" text).
- **Related.** Two to five links, each the page's name alone.
- **A provider's page** has the top example, showing what its hooks return, Usage, its examples, the API reference and Related.

## 4. Other page templates

- **A concept page:** the description, one sentence of 10 to 12 words, then a `##` per topic, each its key point in a sentence or two, then its code. It explains once what several pages share, so they link to it instead of repeating it, and it links back to them.
- **A Reference page:** generated entries ([docs-writing.md §4](docs-writing.md#4-the-api-reference-and-tsdoc)), grouped under `##` headings, with one paragraph at the top on what the page covers.
- **An Operations page:** the description, then the host app's doc of the same subject, included whole ([docs-writing.md §7](docs-writing.md#7-the-host-apps-docs)).

## 5. Previews

A preview is a live example in a page's `Preview` frame. It shows the output of the code beside it ([§6](#6-code-examples)), and the reader can use it.

### What gets a preview

- **Each behavior a reader can see:** the top example and each example section ([§3](#3-a-component-page)). Every preview has its code: a `PreviewCode` child, holding the code's `<include>`, adds Preview and Code tabs above the frame.
- **What it renders:** the example component whose region the page includes, inside the product's demo provider, `<App>Demo`, and nothing else.
- **A state's preview** sets the demo server's option for that state, such as `loading` or a list of refusals. It never mocks anything inside the component.
- **The sentence before it** names the prop or part that does it and says what to try: "Select two orders, then delete both."

### Names and files

- Name a preview `<App><Page><Section>Demo`: the product's name, then the page's and the section's names, in Pascal case, each word capitalized and joined: `CreateAnOrder`. The Orders page's "Create an order" section is shown by `<App>OrdersCreateAnOrderDemo`, its "Can't load" state by `<App>OrdersCantLoadDemo`, and its top example by `<App>OrdersDemo`.
- Export it from `docs-examples/src/<app>-ui/<page>.tsx`, where `<page>` is the page's file name, and list it in `DOCS_COMPONENTS`. The smoke test renders every preview on that list.

### Behavior

- **One server each.** Each preview has its own demo server, the UI package's fake of the plugin's routes (`@<scope>/<app>-ui/testing`), so what changes in one never reaches another.
- **Changes wait.** Every change waits 600 ms, so its busy state can be seen.
- **No network.** A preview never calls a real server or a third party. Pictures, such as logos, are inline SVG.
- **Reset.** The frame's **Reset** button, in its corner, mounts the preview again with a fresh server.
- **Language and theme.** The previews are in English, as the docs' text is, and they follow the site's light or dark theme. Every preview still works in each of the product's languages, and right to left.
- **Width.** A list or a table is in a `wide` frame. A card, a button or a menu is in a narrow one, as wide as a settings column.
- **Accessible.** The frame is a `<figure>` named "Preview", so someone using a screen reader knows they're in a live example. The page around it meets WCAG 2.2 AA, as the components do.

### The cast

Every preview uses one cast, kept in the demo provider:

- Invented organizations with neutral names. No names from films, books or television.
- People with English names, women and men.
- One signed-in user throughout.
- The same cast in the host app's seed data, so the app and the docs tell one story.

## 6. Code examples

Every code example is real code that compiles and runs. A page includes it from the file that runs it, with Fumadocs' `<include>`, and never retypes it.

### Where the code comes from

- **`docs-examples/`**, a private workspace that holds the examples the pages include:
  - `src/<app>/<page>.ts` holds the plugin's examples for one page, each a region, with its test beside it, which runs it against an API on the memory adapter and checks what it returns. A page with many tasks has a folder, `src/<app>/<page>/`, with a file per part of the page.
  - `src/<app>-ui/<page>.tsx` holds a component page's previews and the regions they render.
  - `src/usage/<page>.tsx` holds a component page's Usage code: an `import` region around its imports, and a `usage` region around the JSX it returns.
  - `src/demo/` holds the demo provider and its cast, and `src/demo/<page>.tsx` a component page's top example, whole.
  - `src/test/` holds the harness: a client signed in to the sample API, and helpers that compare what a call returns whole.
  - `lib/` holds the sample API, with the plugin registered as Get started does, and its client, built from `getClientConfig(api)`.
- **The host app's files.** Code that can't run in a preview, such as the server's configuration, the app's client or a route loader, is included from the host app's files, which run against a real server.
- **Typed into the page.** Only what no file can hold: a shell command, an environment variable's line in `.env`, a single prop or option mentioned in a sentence (`` `pageSize={10}` ``), or a Composition tree. Never a code block that a file could hold.

Mark a region with `// #region <name>` and `// #endregion` comments. Name it after the section that shows it, in kebab case, without punctuation: "Create an order" is `create-an-order`, "Can't load" is `cant-load`. A Reference entry's example is the region named after its export, such as `// #region useOrders`: wrap a page's region in one when it shows the same thing, rather than writing the example twice, since regions nest. A state whose preview shows no code needs no region.

```tsx
// #region create-an-order
<Orders
  organizationId={organizationId}
  onOrderCreated={({ order }) => toast.add({ title: `Created ${order.number}` })}
/>
// #endregion
```

```mdx
<include cwd lang="tsx">../docs-examples/src/<app>-ui/orders.tsx#create-an-order</include>
```

Always pass `cwd`, so the path starts from `landing/` and doesn't change when a page moves to another group's folder.

### What a snippet shows

- **The top example** is ready to copy: its imports and the whole component. It's a file of its own, included whole in the top preview's `PreviewCode` and titled with its name: `<include cwd lang="tsx" meta='title="orders.tsx"'>../docs-examples/src/demo/orders.tsx</include>`. Its JSDoc is written for the reader, and its preview wraps it in the demo provider.
- **The Usage code** is the least that renders the component, 15 lines or fewer: its `import` region, then its `usage` region, which may sit inside the `return (` around the JSX alone, since the include dedents it. Each is included on its own, with no prose.
- **An example's snippet** shows only the call, the option, the element or the props the example changes, in five to 25 lines, without imports.
- **One sentence comes first.** Say what the example does and what it needs. When a snippet is part of a larger file, say what's around it.
- **The preview comes first, then its code.** The reader sees the result, then how to get it. A plugin example's result comes after its code: what the call returns, as its test checks it, in a `json` block or a sentence.
- **The shown part is contiguous.** A region can't skip lines, so write the example with the part to show in one piece. Wiring that exists only for the test or the preview, such as the harness, `<App>Demo` or a demo organization's id, stays outside the region.
- **Imports are public.** A snippet imports only from published entry points: better-api's packages, the UI kits', and the product's own `@<scope>/<app>-plugin` and `@<scope>/<app>-ui`. Never from another file of `docs-examples`. The one relative import is the app's client stand-in, `./api-client`, which an app has too.
- **Types are an app's.** Where an app would write `OrderSavedHandler<ServerAPIOptions>`, so does the example, importing `ServerAPIOptions`, `typeof api.options`, from the app's client: `import type { ServerAPIOptions } from "./api-client"`.
- **Values from the app are props or parameters.** An example takes what an app supplies, such as `organizationId` or what to do after a deletion, as a prop or a parameter, with a comment saying what to pass. Calling the router in a preview would move the docs site itself.

### Comments and style

- Comment only where the reader changes something or where a value comes from the app: `// From your environment`, `// Your router's navigation`. Don't restate the code.
- Start a region below its function's JSDoc, so the comments that the code style requires stay out of the snippet.
- Follow the practices the packages do: read secrets from the environment, never from code; check `error` before `data`; keep server-only code out of client files; word errors with the UI package's message function; isolate user text with `dir="auto"`; label every control.
- The app's own text, such as a toast's title, may be English. The UI package's text is never retyped.
- Biome formats every example. Keep lines within 80 characters, so a code block doesn't scroll sideways.
- Tag a block `tsx` for components, `ts` for other code, `bash` for commands, `json` for a response, `dotenv` for environment variables, `css` for styles and `text` for a terminal's output. Shiki highlights only the languages it knows, and an unknown one fails the page.

### Checks

- **Compiled.** `bun run typecheck` checks every example: `docs-examples`' through its own typecheck, the host app's through its own.
- **Tested.** `docs-examples`' tests run every plugin example that can run on the memory adapter, and check the `data` or the `error` it returns. An example that needs a real database or a browser is compiled only, and says so in its file. A smoke test, `docs-examples/src/demos.test.tsx`, renders every preview in happy-dom and fails on an error thrown or logged to the console.
- **Pages build.** `bun run --cwd landing build` fails on an `<include>` of a region that doesn't exist, and on a page with an element left unprocessed.

## 7. Before it ships

On top of [docs-writing.md §8](docs-writing.md#8-before-it-ships):

- [ ] **Page.** It follows its template ([§2](#2-a-module-page), [§3](#3-a-component-page), [§4](#4-other-page-templates)), its description is 10 to 12 words, and it's listed in its group's `meta.json` ([§1](#1-the-site)).
- [ ] **Previews.** One for each behavior a reader can see, each named for its region, each with a sentence saying what to try, all in `DOCS_COMPONENTS` ([§5](#5-previews)).
- [ ] **Examples.** Included from the files that run them, never typed into the page, with public imports only, and tested ([§6](#6-code-examples)).
- [ ] **Accessibility.** The page's keyboard table and screen reader notes match what the component does, tried with the keyboard and a screen reader.
- [ ] **Site checks.** The coverage test finds every export on a page, `bun run --cwd landing build` succeeds, and the docs check finds no broken link, missing anchor or unprocessed element.
