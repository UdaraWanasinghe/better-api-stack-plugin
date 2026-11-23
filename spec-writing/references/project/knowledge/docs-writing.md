# Writing documentation

How to write the product's docs: the TSDoc the API reference is generated from, the host app's docs and, when the project has one, the docs site with its pages, previews and code examples. Read it before you add or change any of them. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, and `<scope>` is the product's npm scope, as `SPEC.md`'s header gives them. The examples use an `Order` record, which `Orders` lists. Put the product's own records in their place.

The product is built on better-api, and on the UI packages built on it: ui-kit, auth-ui, admin-ui, organization-ui, vault-ui and billing-ui. Each has docs of its own, and the product's docs link to theirs rather than repeat them.

| Path | Holds | Present |
| --- | --- | --- |
| `packages/<app>-plugin/`, `packages/<app>-ui/` | The TSDoc of every export, and each endpoint's OpenAPI metadata ([§4](#4-the-api-reference-and-tsdoc)) | Always |
| `apps/<app>-app/docs/` | The host app's docs: deploy, configure, operate, support ([§7](#7-the-host-apps-docs)) | Always |
| `examples/<app>-ui-example/` | The example app, which runs against a real server | Always |
| `docs/` | The site's pages, in MDX ([§8](#8-the-site)) | With a docs site |
| `landing/` | The docs site: Fumadocs, on TanStack Start and Vite | With a docs site |
| `docs-examples/` | Every code example and preview the pages show, compiled and tested ([§13](#13-code-examples)) | With a docs site |

The spec says whether the project has a docs site. Without one, sections 8 to 13 don't apply, and nothing here is a reason to add `docs/`, `landing/` or `docs-examples/`.

The docs have three kinds of readers:

- **App developers**, who build with the plugin and the UI package. They read from Get started down to the API reference.
- **Designers**, who choose a component and decide how the app uses it. They read the top of a component page, down to its guidelines.
- **Operators**, who deploy and run the host app. They read the host app's docs.

## Contents
- [Standards](#standards)
- [1. Voice and tone](#1-voice-and-tone)
- [2. Writing inclusively](#2-writing-inclusively)
- [3. Formatting and typography](#3-formatting-and-typography)
- [4. The API reference and TSDoc](#4-the-api-reference-and-tsdoc)
- [5. Deprecations](#5-deprecations)
- [6. Commands](#6-commands)
- [7. The host app's docs](#7-the-host-apps-docs)
- [8. The site](#8-the-site)
- [9. A module page](#9-a-module-page)
- [10. A component page](#10-a-component-page)
- [11. Other page templates](#11-other-page-templates)
- [12. Previews](#12-previews)
- [13. Code examples](#13-code-examples)
- [14. Before it ships](#14-before-it-ships)

## Standards

- **[GNOME's Developer Documentation Style Guidelines](https://developer.gnome.org/documentation/guidelines/devel-docs.html)** for the writing and the API reference: the voice and tone, writing inclusively, the formatting, and how a type, a callable or a property is described.
- **The pattern pages of the [GNOME Human Interface Guidelines](https://developer.gnome.org/hig/)** (HIG) for what designers read: when to use a component, and the guidelines for using it.
- **[The ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/)** (APG) for the keyboard tables.
- **[OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.1.html)** for what an endpoint's description holds, since the endpoints tables are generated from the plugin's OpenAPI metadata ([§4](#4-the-api-reference-and-tsdoc)).

The sections below apply them. Where no rule here covers a case, follow GNOME's guidelines. Where following a rule makes a page harder to read, do what reads well: GNOME's guidelines say so too.

## 1. Voice and tone

Write like a colleague helping someone out: friendly, direct and respectful.

- **Get to the point.** Put the key information first, where it's seen first. Make steps and choices obvious, and give everything needed up front.
- **Talk like a person.** Use everyday words and contractions. Explain a term instead of relying on jargon, and spell out an acronym the first time a page uses it, unless it's one every reader knows, such as API, URL, HTTP, HTML, CSS, JSON, SVG, SQL, JWT, OAuth, CLI, MDX, TSDoc, ARIA or WCAG.
- **Keep it simple.** Write short sentences that are easy to scan. Layer the information, so a reader can stop once they've found what they need.

Assume the reader knows TypeScript, React and HTTP, at varying levels. Don't assume they know the product's internals: a page names the endpoint, the option, the component or the command, never the file that implements it. A designer reads the top of a component page ([§10](#10-a-component-page)), so keep When to use and Guidelines readable without the code, and name a component there in words ("the orders list") before its code name.

### "You" and "users"

"You" is always the reader: a developer, a designer or an operator. The people who use the app are "users", never "you":

> When users delete orders, the list calls `onOrdersDeleted`.

### Things to avoid

- Buzzwords, jargon and internet slang, such as "tl;dr"
- Placeholder phrases, such as "please note" and "at this time", and excessive "please"
- "Simply", "just", "easy", "quickly" and "it's simple to"
- Long-winded sentences, and starting every sentence the same way, such as "You can"
- Pop culture references, inside jokes, and jokes at the expense of other projects or the people who use them
- Exclamation marks, and mixed metaphors
- Implementation details the reader doesn't need, such as a route file's name or a query's cache key, when the task doesn't use it

## 2. Writing inclusively

The docs are read all over the world, often by people whose first language isn't English.

- Write short sentences. Break one with several clauses and commas into several sentences.
- Use lists and tables in place of long paragraphs.
- Use active voice, and keep a modifier next to the word it modifies. Don't stack modifiers.
- Avoid idioms and culture-specific references.
- Use "that", "which" and "who" to make the structure clear. "That" starts a restrictive clause, with no comma before it; "which" starts a non-restrictive one, after a comma. Use "who" for a person.
- Use the singular "they" for a person whose gender isn't known, never "he", "she", "he or she" or "(s)he".
- Use "you" wherever possible. Use "we" only for the project itself.
- In examples, use English names, of women and men ([The cast](#the-cast)), and example addresses at `example.com`. Don't generalize about people, countries or cultures.
- Don't use terms that carry racial bias, such as "master/slave" or "whitelist". Say what's allowed or primary instead: "allowed origins", "primary database".
- Focus on people, not disabilities: "a person who uses a screen reader", not "a blind user" or "a normal user".

## 3. Formatting and typography

### Spelling and capitalization

- Use American English: "color", "behavior", "canceled".
- Use title case, by the Chicago rules, only for a page's title: "Create an Order", "Roles and Permissions". Use sentence case for everything else: headings, the sidebar's groups, table headers and list lead-ins.
- Write "better-api" in lowercase, also at the start of a sentence. Packages keep their names: `@betterapi/betterapi`, `@<scope>/<app>-plugin`, `@<scope>/<app>-ui`.
- Never use all capitals for emphasis, or all lowercase as a style.

### Numbers, units and dates

- Spell out zero to nine, ordinals ("first", "tenth") and a number that starts a sentence. Use numerals from 10.
- Use numerals for negative numbers, decimals, percentages, sizes and dimensions, with a space before a unit: "600 ms", "5 MB", "320 CSS pixels".
- A value that's code stays code, whatever its size: `pageSize` is `20`.
- Write dates as "October 18, 2026", or as `2026-10-18` where only numbers fit. Use the 12-hour clock, "3:30 PM" and "3 PM".

### Code, text in the interface, and links

- Put in code style the names of components, hooks, props, functions, types and options, and values, file paths, environment variables (`DATABASE_URL`), endpoints (`POST /<app>/staff/create-order`), error codes (`ORDER_NOT_FOUND`), translation keys, `data-slot` values, commands and their flags.
- Put a function's or a hook's parameter in italics in a sentence: *orderId*. A prop, an option or a field of a body stays in code style: `orderId`. Don't use italics or bold for emphasis.
- Put a control in bold, as it's labeled: press **New order**. Put text that users read but don't press in quotes: "This order can't be canceled." Put a key in `<kbd>`: <kbd>Escape</kbd>.
- Bold may also start a list item, as a lead-in.
- Name the destination in a link's text, never "here" or "this page": "see [Roles and Permissions](/docs/roles-and-permissions)". A section number, such as "[§9](#9-a-module-page)", names its destination too.

### Words

| Use | Instead of | Notes |
| --- | --- | --- |
| sign in, sign up, sign out | log in, login, signin | Verbs. The nouns are "sign-in" and "sign-up". |
| organization | org | |
| member | user, person | Someone in an organization, where that's what matters. The person using the app is "the user" or "the signed-in user", and people using apps in general are "users". |
| membership | member, for the record | The record of someone being in an organization. |
| active organization, active team | current organization, selected team | The organization or team that the session acts on. |
| owner, admin, member | Owner, `owner` | A role, in a sentence. In code style only as a value: `"owner"`. |
| invitation | invite | "Invite" is only a verb. |
| the API | the server, the backend | What `betterAPI()` returns, with the product's plugin registered, and what it serves. |
| endpoint | route, action | What the plugin adds: `POST /<app>/staff/create-order`. A route file is where one is defined, and the docs don't name it. |
| module | feature, area | A part of the plugin with records and endpoints of its own, such as orders. |
| option | setting, config | A field of the plugin's options: `orders.draftExpiresIn`. |
| plugin | extension, add-on | What `plugins: [...]` holds. A plugin's client plugin is its "client plugin". |
| the client | the SDK | The generated client, `apiClient`, which better-api's CLI writes. |
| call | method, function | A client's way to an endpoint, named by the endpoint's path: `apiClient.<app>.staff.createOrder()` is `POST /<app>/staff/create-order`. |
| schema | models, tables | The models the plugin adds. A model's table or collection is the adapter's. |
| prop | property, attribute | |
| part | subcomponent, child component | A piece that a component's root holds. |
| preview | demo | For the live example, in prose. Code names keep `Demo`, and "demo provider" and "demo server" name the code that answers previews. |
| sheet | side panel, drawer, flyout | What slides in from the side of the window for a create or an edit. |
| dialog | modal, popup | |
| press | click, tap, hit | For a button or a key. |
| select | check, tick, pick | For a row, an option or a checkbox. |
| refused | rejected, denied | For the API saying no. |
| calls | hears, fires, triggers | For a callback, in the active voice: "the list calls `onOrdersDeleted`". In TSDoc, GNOME's "Called when…" and "Called by…" are the one exception to the active voice. |

## 4. The API reference and TSDoc

The API reference is generated from the source, so the TSDoc, each endpoint's OpenAPI metadata and the locale files' comments are the reference text. Every rule here applies to them, with or without a docs site: editors show them as they are, and a site added later reads them unchanged.

### What's generated

- **Props tables** come from `fumadocs-typescript`, narrowed to the component's own props. A line under the table names what else the part takes: "It also takes the props of a `<div>`", or of the ui-kit part it wraps.
- **Options tables** come from the plugin's options type: each option, its type, its default from `@defaultValue`, and its TSDoc.
- **Endpoints tables** come from the plugin's endpoints, read from a live API: the client's call, the server API's name for it, the method and the path, the `description` of `metadata.openapi`, and the fields of its body and query.
- **Access tables** come from the policies: each endpoint's surface and requirement, and so who may call it. The policies are the one place that's written, so no page restates it by hand.
- **Errors tables** come from the plugin's `defineErrorCodes`: the code and its English message.
- **Schema tables** come from the plugin's schema: each model's fields, their types, whether they're required, and their descriptions.
- **Translation keys tables** come from the UI package's `src/locales/en.ts`: each key, its English text, and its comment as the Shown column.
- **The Reference pages** have a `###` for each export: its summary, its signature, a table of its parameters or fields, what it returns and what it throws, and then its example, included from a region ([§13](#13-code-examples)). With a docs site, a coverage test fails when an export of either package is on no page and isn't `@internal`, or when an export's summary runs past 12 words.
- **`@internal`** hides an export from the reference. An export that apps don't use is either unexported or `@internal`.

### Summaries

Start every export's TSDoc with a one-sentence summary of 12 words or fewer. A component's summary is also its page's description, so it's 10 to 12 words ([§10](#10-a-component-page)).

- A component's summary starts with a verb in the present tense that says what the user gets: "Lists…", "Shows…", "Opens…". Never "Renders…".
- The plugin factory's summary says what the plugin adds: "Adds orders, their items and their payments, with roles and permissions."
- A type's summary states its purpose without repeating its name: "The props of `Orders`.", "The options of the plugin."

Follow the summary with one paragraph on the behavior, the prerequisites, the side effects and the related API, linked with `{@link}`.

Describe every field of an exported object type, every option and prop above all. Start a handler type's or a callback's description with "Called by" or "Called when": "Called by `Orders` when an order is created." Describe the `Options` type parameter the same way everywhere:

```ts
/**
 * Lists an organization's orders and lets its staff create, edit and delete them.
 *
 * Reads the orders a page at a time as the user scrolls, …
 *
 * @typeParam Options - the API's options, `ServerAPIOptions` from the generated client
 */
```

### Props and options

- Write full sentences. Give the preconditions, such as the values allowed or an id that must exist, and the side effects, such as what else changes or the endpoints an option adds.
- Describe a boolean as "true if…; false otherwise.", in lowercase as GNOME writes it, then add any other sentences.
- A callback's description, which starts "Called when…", says what it receives, when it's called compared to the request or to what the user sees ("as the sheet closes"), and what its return value does.
- When a prop or an option has a default value, give it in `@defaultValue`, never `@default`. When leaving it out means something else, say what, never "or undefined": "When omitted, drafts never expire." Don't repeat its type.
- Name the parts that `children` takes, and say that the default parts render when it's omitted.

```ts
/**
 * Called when an order is created, with the order, as the sheet closes.
 */
onOrderCreated?: OrderSavedHandler | undefined;

/**
 * How long a draft order is kept before it's discarded, in seconds.
 *
 * @defaultValue `604800`, seven days
 */
draftExpiresIn?: number | undefined;
```

### Endpoints

An endpoint's `metadata.openapi` `description` is its summary in the endpoints table, so it follows a callable's rules: a verb in the present tense, 12 words or fewer, such as "Creates an order for one of the organization's customers." Its error responses name the codes it refuses with.

### Hooks and functions

- Start with a verb, as GNOME does for callables:
  - a hook that reads: "Gets the…"
  - a hook that changes something: "Returns a mutation that…"
  - a factory: "Creates a new…"
  - any other function: "Checks whether…", "Sets the…", "Removes the…", "Sends the…"
- Write `@param` as a fragment that starts in lowercase with "a" or "the", without a period and without the type: `@param orderId - the order to read`.
- Start `@returns` with "The…". Describe a boolean as "true if…; false otherwise".
- List the error codes a call can fail with in the description, each with when it happens: "Fails with `ORDER_NOT_FOUND` when the order was deleted." Keep `@throws` for what throws as it runs, such as a hook used outside its provider or an invalid configuration at startup.
- Say which of the values a hook returns keep the same identity from one render to the next, and what changes them.
- Don't write `@example`: an example in a comment can't be compiled. A reference entry includes its example from a compiled region, as a page does ([§13](#13-code-examples)).

### Functions that aren't exported

Every other function gets a JSDoc block too, local helpers included, in this order:
1. What it does, in a sentence or two. A route's doc comment opens with its method and path ([plugin-writing.md](plugin-writing.md) §10), then says this.
2. How it does it and why, where the code doesn't show it: what it takes and hands back, and any choice that isn't obvious.
3. `@example`, only when the call isn't obvious from the signature.
4. `@typeParam`, `@param`, `@returns`, `@throws`. Never `@template` or `@return`.

It describes what a caller can rely on, never the body's steps. `@param` says only what the type can't: units, allowed ranges, what `undefined` means.

### Typography

- Code style and a parameter's italics are as [§3](#code-text-in-the-interface-and-links) says.
- Link a symbol from the package with `{@link}`, except in a prop's, an option's or a field's description: the generated table shows `{@link}` as plain text, so put the symbol in code style there.

## 5. Deprecations

When a symbol, an option or an endpoint is deprecated, name its replacement and the version it was deprecated in, in its `@deprecated` tag and, with a docs site, in a callout on its page:

```ts
/** @deprecated Since 0.3.0. Use `orders.draftExpiresIn` instead. */
```

When there's no direct replacement, say how to get the same result. Keep the entry in the reference until it's removed.

## 6. Commands

- Run better-api's CLI as `bunx --bun @betterapi/cli <command>`, such as `bunx --bun @betterapi/cli generate-client`. `--bun` runs it with Bun rather than Node.js. Never `betterapi <command>` alone, which works only with the CLI installed.
- Say who runs each command, in the sentence before it:
  - **the CLI**, a command of better-api's CLI;
  - **your app**, a script of a `package.json`, such as `bun run migrate`;
  - **the adapter's tool**, an ORM's own command, such as `bunx drizzle-kit push`.
- A command's block is `bash`, one command per line, with no prompt character. Long flags go on lines of their own, joined with `\`.
- Show a command's output only when the reader checks it: what the next step needs, or the expected result.
- Never show a flag or a script that doesn't exist. Copy it from the `package.json` or the CLI's own help.

## 7. The host app's docs

`apps/<app>-app/docs/` holds what an operator needs to run the app, in Markdown, a file per subject. It's there with or without a docs site. With one, the site's Operations group includes these files rather than keeping a second copy ([§8](#8-the-site)).

| File | Holds |
| --- | --- |
| `deployment.md` | Where the app runs, how it's built and deployed, and the first deploy from nothing |
| `configuration.md` | Every environment variable the app reads: its name, what it sets, whether it's required, its default and an example value. Secrets are marked as secrets. |
| `operations.md` | Migrations, the scheduled sweeps, backups and restoring them, and rotating secrets |
| `support.md` | What support may do for a tenant, and how, such as closing a tenant, and the product's own cases |
| `seed-data.md` | The seed and demo data: the accounts for each role, and how to reset them |
| `release.md` | The release checklist |

- **A file is a set of tasks.** Each task says in one line what it's for, what the operator needs before starting, the numbered steps, and how to check it worked, with the expected result. What to do when a step fails sits beside that step.
- **Configuration is complete.** The table lists every variable the app reads, and only those. A variable added to the code is added to the table in the same commit.
- **No real secrets.** A secret's example value is a placeholder, such as `<your-signing-secret>`, and an address is at `example.com`.
- **Commands are labeled** with who runs them ([§6](#6-commands)).

## 8. The site

Only when the project has a docs site. `landing/` renders `docs/` with Fumadocs, on TanStack Start and Vite, as one site for the plugin and the UI package.

The sidebar holds these groups, in this order:

| Group | Holds |
| --- | --- |
| Introduction | One page: what the product is, what it's built on, and its modules and components |
| Get started | Installing the plugin and the UI package, from nothing to a page on the screen |
| Concepts | What several pages share: the domain model, roles and permissions, a record's lifecycle, server rendering, errors, translations, styling |
| Modules | A page per module of the plugin ([§9](#9-a-module-page)) |
| Components | A page per component group, and per component that stands alone ([§10](#10-a-component-page)) |
| Pages | A page per ready-made page ([§10](#10-a-component-page)) |
| Reference | Generated: the plugin's options, access, hooks, functions, types, constants, translation keys and errors ([§4](#4-the-api-reference-and-tsdoc)) |
| Operations | The host app's docs ([§7](#7-the-host-apps-docs)) |

### The introduction

One short paragraph says what the product is, who it's for, and what it's built on: better-api and the UI kits it uses, each linked to its docs. A list of its modules and components follows, under their groups' names, each with its description and a link to its page. The page ends with a link to Get started.

### Get started

Numbered steps, in Fumadocs' `Steps`, from nothing to a page on the screen:

1. Install the packages, a `bash` block.
2. Register the plugin on the API, and its client plugin on the client.
3. Apply the schema: the command, labeled with who runs it ([§6](#6-commands)).
4. Generate the client.
5. Add the providers: better-api's and each UI kit's the product uses, then `<App>Provider`, over one query client.
6. Import the stylesheet.
7. Render a page, and check it works: what the reader should see.

Each step's code comes from the example app's files ([§13](#13-code-examples)).

### Order, file names and URLs

- In Modules, the modules come in the order the spec lists their layers, lowest first. In a group of components, the provider comes first, then the pages in the order users meet them: create, edit, the component that lists them, then the user's own lists.
- When Components or Pages hold many pages, they split into a group per module, named for it: "Order components", "Order pages".
- A page's file name is its title in kebab case, lowercase words joined by hyphens, without a leading article: `orders.mdx`, `create-order.mdx`, `orders-page.mdx`.
- A group is a Fumadocs route group, a folder in parentheses with its own `meta.json`, so a page's URL is `/docs/<page>` whatever its group. The root `meta.json` lists each group under a heading, `"---Components---"`, then `"...(components)"`, which lists the group's pages without a folder of their own in the sidebar.
- Every page is in its group's `meta.json`. A page that's in no `meta.json` isn't in the sidebar, and doesn't ship. Once published, a URL doesn't change.

### Links to other docs

- The first mention of another component, module or page links to its page.
- A component, a page or an endpoint of better-api or of a UI kit links to that project's docs, with an absolute URL, since `/docs/<page>` leads to this site's own page. Never copy their pages here: a component the product reuses from a kit gets no page of its own.

## 9. A module page

Only when the project has a docs site. Every module of the plugin has a page, and every module page follows this template, in this order. Leave out a section that doesn't apply; never keep one that says "None".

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

These subsections, each a `###`, in this order. All are generated ([§4](#4-the-api-reference-and-tsdoc)); the page holds only the element and one sentence above it.

1. **Endpoints.** The client's call, named by the endpoint's path, with the server API's name for it, the endpoint's key, below; the method and path; and the description, one row per endpoint. The sentence above the table gives the path and the client's namespace they share, so the table shows only `createOrder()` and `POST /create-order`. An endpoint that an option turns on says which.
2. **Schema.** Each model the module adds, with its fields: name, type, whether it's required, and its description.
3. **Errors.** Each error code the module's endpoints can refuse with, and its English message.

The plugin's options are one table, on the Reference group's Plugin options page, with `id="plugin-options"`. A group of options, such as `orders`, is `object` in that table, linked to a table of its own under a `####` of its name, with the `id` of its name in kebab case and `-options`, so each row's anchor is `#orders-options-draftExpiresIn`.

### Related

Two to five links: the modules it reads, its components and pages, and the concepts it relies on.

## 10. A component page

Only when the project has a docs site. Every component group and every component that stands alone has a page, and every page follows this template, in this order. Leave out a section that doesn't apply; never keep one that says "None".

```
title, description, default preview, previews note
## When to use
## Guidelines        (ends with the anatomy, when there's no Component parts)
## Usage
## Component parts   (the parts, and the root's default tree)
## <Tasks>           (one section per task)
## States
## Accessibility
## API reference
## Related
```

Designers read down to Guidelines, and developers start at Usage. Open every section with its key point, so a reader can stop once they have what they need.

A ready-made page has a page of its own in the Pages group, on the same template. Its Component parts give the page's tree down to its content part, and link to the group's page for the rest.

### The top of the page

- **Title.** The component's name in words, in title case: "Orders", "Create Order", "Orders Page". A provider's page is named the same way: "<App> Provider".
- **Description.** One sentence of 10 to 12 words that states the component's purpose. Start with a verb in the present tense, and don't repeat the component's name. It's the same sentence as the component's TSDoc summary ([§4](#4-the-api-reference-and-tsdoc)). It shows under the title, in search results and in link previews: "Lists an organization's orders and lets its staff create, edit and delete them."
- **Default preview.** The component as most apps render it, right under the description, with no paragraph before it. It runs the same code as the Usage example.
- **Previews note.** When the previews read or change data, a callout under the default preview says, once, that a demo server answers them from memory. It names only the demo data this page's previews use: who the signed-in user is, and what they may do.

### When to use

Two to four sentences for a designer choosing between components. Say which task the component serves and where in an app it appears. Then name the alternatives and link to them, as the HIG's [Toasts](https://developer.gnome.org/hig/patterns/feedback/toasts.html) page does:

> Use Orders on an organization's orders page, where its staff manage the orders. To edit one order somewhere else, use Update Order. To show customers their own orders, use Customer Orders.

### Guidelines

Three to seven bullets that say what the app should do, as the HIG's do. Each one covers a decision the component leaves to the app, such as where to place it, what to rename, which actions to offer or what to do after a success. Link each to the prop or part that makes it possible. What the component does on its own, such as confirming a deletion, belongs in a task section instead.

> - Open the order's page once it's created, through `getOrderHref` on the page. Staff usually add items next.

A component whose parts aren't exported, such as a field's label and input, ends the section with the **anatomy**: the parts as a numbered list, in reading order, each named in words with a short phrase. A component made of exported parts gives its anatomy under Component parts instead.

### Usage

Start with one sentence on what the component needs. Link to Get started, and name anything beyond it. Then show the 25-to-50-line example, included from a real file ([§13](#13-code-examples)), and end with one sentence on what it does.

### Component parts

A component made of exported parts, whose root renders a tree of them given no children, has this section after Usage. Its two subsections are `###`s, so the page's "On this page" lists them:

1. **Parts.** The **anatomy**: the parts as a numbered list, in reading order, each with its code name and a short phrase, or, for one that isn't exported, its name in words. A part that another page describes, such as a sheet's or a row's, is linked to that page instead of listed again.

   > 1. `OrdersToolbar`: the search, the total and **New order**
   > 2. `OrdersContent`: the orders, as a list
   > 3. `OrdersPagination`: the pages, when there are more orders than fit

2. **Default tree.** What the root renders given no children, as code only, from a region named `default-parts`: the whole tree, each part's own defaults written out. Say before it which parts render only sometimes, and when.

### Tasks

Give each task the user does a `##` section of its own. Name it with an imperative in sentence case: "Create an order", "Delete orders". Order the sections as users meet the tasks, the most common first.

In each one:

1. Say what the user does and what they see.
2. Name the callback the component calls, and what it calls it with.
3. Name the props that change it.
4. Add a preview only when the behavior can be seen, and an example only when there's code to write.

A component with parts ends its tasks with "Rearrange the parts": a line linking to its default tree under Component parts, then one customized version, with its preview.

### States

Give each state the component has a `###` of its own, in this order: loading, empty, busy, refused, can't load, no permission, signed out. Busy is while a request runs, refused is the API saying no, and can't load is a read that failed. Say when the state happens and what the user sees, and show it in a preview. A state's preview shows no code, unless the app has code to write for it.

Under no permission, name the permission each action needs, and link to Roles and Permissions for the rest.

### Accessibility

1. Name the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/) pattern the component follows, and link to it.
2. Give its keys in a table:

   | Key | Action |
   | --- | --- |
   | <kbd>Space</kbd> | Selects the focused row |

3. List what a screen reader announces: the names and roles, and what's read out and when.
4. Say how the component lays out in a right-to-left language.

Behavior that comes from a ui-kit component links to that component's page in ui-kit's docs instead of repeating it.

### API reference

These subsections, in this order, each a `###`:

1. **Props.** One generated table per part ([§4](#4-the-api-reference-and-tsdoc)), under the part's name as a `####` in code style: the root first, then the other parts in reading order. Put a one-line purpose above each table. Say once, before the first table, that a part outside the root throws.
2. **Hooks.** The hooks the component is built on, one line each, linked to their entries on the Hooks page.
3. **Query keys.** The keys to prefetch for server rendering, linked to the Server Rendering page under Concepts.
4. **Data slots.** A table of Element and `data-slot`, with any other data attribute the component sets.
5. **Translation keys.** The generated table of Key, English and Shown. Then a line linking to the Translations page under Concepts.
6. **Error codes.** Code and Message, for only the codes this component can receive. End with an "Anything else" row, whose message is the server's own, else the package's "Something went wrong" text. Then link to the Errors page under Concepts.

### Related

Two to five links: the components used beside it, the alternatives from When to use, the ui-kit component it's built on, the module it shows, and the concepts it relies on.

### Throughout the page

- The template's sections and the tasks are `##`. The subsections of Component parts, of States and of the API reference are `###`.
- A page for something with nothing to see, such as a provider, keeps the template but leaves out Guidelines, the anatomy, Component parts, States and Accessibility. Its default preview shows what its hooks return.

## 11. Other page templates

Only when the project has a docs site.

- **A concept page:** the description, one sentence of 10 to 12 words, then a `##` per topic, each opening with its key point. It explains once what several pages share, so they link to it instead of repeating it, and it links back to them.
- **A Reference page:** generated entries ([§4](#4-the-api-reference-and-tsdoc)), grouped under `##` headings, with one paragraph at the top on what the page covers.
- **An Operations page:** the description, then the host app's doc of the same subject, included whole ([§7](#7-the-host-apps-docs)).

## 12. Previews

Only when the project has a docs site. A preview is a live example in a page's `Preview` frame. It shows the output of the code beside it ([§13](#13-code-examples)), and the reader can use it.

### What gets a preview

- **Each behavior a reader can see:** the default, each task whose result shows, and each state. Nothing gets a preview only to show code.
- **What it renders:** the example component whose region the page includes, inside the product's demo provider, `<App>Demo`, and nothing else.
- **A state's preview** sets the demo server's option for that state, such as `loading` or a list of refusals. It never mocks anything inside the component.
- **The sentence before it** says what to try, "Select two orders, then delete both.", or, for a state, how the preview is set up to show it.

### Names and files

- Name a preview `<App><Page><Section>Demo`: the product's name, then the page's and the section's names, in Pascal case, each word capitalized and joined: `CreateAnOrder`. The Orders page's "Create an order" section is shown by `<App>OrdersCreateAnOrderDemo`, its "Can't load" state by `<App>OrdersCantLoadDemo`, and its default preview by `<App>OrdersDemo`.
- Export it from `docs-examples/src/<app>-ui/<page>.tsx`, where `<page>` is the page's file name, and list it in `DOCS_COMPONENTS`. The smoke test renders every preview on that list.

### Behavior

- **One server each.** Each preview has its own demo server, the UI package's fake of the plugin's routes, so what changes in one never reaches another.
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
- The same cast in the example app's seed data, so the app and the docs tell one story.

## 13. Code examples

Only when the project has a docs site. Every code example is real code that compiles and runs. A page includes it from the file that runs it, with Fumadocs' `<include>`, and never retypes it.

### Where the code comes from

- **`docs-examples/`**, a private workspace that holds the examples the pages include:
  - `src/<app>/<page>.ts` holds the plugin's examples for one page, each a region, with its test beside it, which runs it against an API on the memory adapter and checks what it returns. A page with many tasks has a folder, `src/<app>/<page>/`, with a file per part of the page.
  - `src/<app>-ui/<page>.tsx` holds a component page's previews and the regions they render.
  - `src/usage/<page>.tsx` holds a component page's Usage example, whole.
  - `src/demo/` holds the demo provider and its cast.
  - `src/test/` holds the harness: a client signed in to the sample API, and helpers that compare what a call returns whole.
  - `lib/` holds the sample API, with the plugin registered as Get started does, and its generated client, which a test generates again and compares.
- **The example app's files.** Code that can't run in a preview, such as the server's configuration, the generated client or a route loader, is included from the example app's files, which run against a real server.
- **Typed into the page.** Only what no file can hold: a shell command, an environment variable's line in `.env`, or a single prop or option mentioned in a sentence (`` `pageSize={10}` ``). Never a code block that a file could hold.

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

- **The Usage example** is ready to copy: its imports and the whole component, 25 to 50 lines. It's a file of its own, with nothing else in it, included whole and titled with its name: `<include cwd lang="tsx" meta='title="orders.tsx"'>../docs-examples/src/usage/orders.tsx</include>`. Its JSDoc is written for the reader, and its preview wraps it in the demo provider.
- **A task's snippet** shows only the call, the option, the element or the props the task changes, in five to 15 lines, without imports.
- **One sentence comes first.** Say what the example does and what it needs. When a snippet is part of a larger file, say what's around it.
- **The preview comes first, then its code.** The reader sees the result, then how to get it. A plugin example's result comes after its code: what the call returns, as its test checks it, in a `json` block or a sentence.
- **The shown part is contiguous.** A region can't skip lines, so write the example with the part to show in one piece. Wiring that exists only for the test or the preview, such as the harness, `<App>Demo` or a demo organization's id, stays outside the region.
- **Imports are public.** A snippet imports only from published entry points: better-api's packages, the UI kits', and the product's own `@<scope>/<app>-plugin` and `@<scope>/<app>-ui`. Never from another file of `docs-examples`. The one relative import is the generated client's stand-in, which an app has too.
- **Types are an app's.** Where an app would write `OrderSavedHandler<ServerAPIOptions>`, so does the example, importing `ServerAPIOptions` from the generated client's stand-in: `import type { ServerAPIOptions } from "./factory.client"`.
- **Values from the app are props or parameters.** An example takes what an app supplies, such as `organizationId` or what to do after a deletion, as a prop or a parameter, with a comment saying what to pass. Calling the router in a preview would move the docs site itself.

### Comments and style

- Comment only where the reader changes something or where a value comes from the app: `// From your environment`, `// Your router's navigation`. Don't restate the code.
- Start a region below its function's JSDoc, so the comments that the code style requires stay out of the snippet.
- Follow the practices the packages do: read secrets from the environment, never from code; check `error` before `data`; keep server-only code out of client files; word errors with the UI package's message function; isolate user text with `dir="auto"`; label every control.
- The app's own text, such as a toast's title, may be English. The UI package's text is never retyped.
- Biome formats every example. Keep lines within 80 characters, so a code block doesn't scroll sideways.
- Tag a block `tsx` for components, `ts` for other code, `bash` for commands, `json` for a response, `dotenv` for environment variables, `css` for styles and `text` for a terminal's output. Shiki highlights only the languages it knows, and an unknown one fails the page.

### Checks

- **Compiled.** `bun run typecheck` checks every example: `docs-examples`' through its own typecheck, the example app's through its own.
- **Tested.** `docs-examples`' tests run every plugin example that can run on the memory adapter, and check the `data` or the `error` it returns. An example that needs a real database or a browser is compiled only, and says so in its file. A smoke test, `docs-examples/src/demos.test.tsx`, renders every preview in happy-dom and fails on an error thrown or logged to the console.
- **Pages build.** `bun run --cwd landing build` fails on an `<include>` of a region that doesn't exist, and on a page with an element left unprocessed.

## 14. Before it ships

Always:

- [ ] **Writing.** Short sentences, "you" for the reader and "users" for theirs, sentence-case headings, and the words of the word list ([§1](#1-voice-and-tone) to [§3](#3-formatting-and-typography)).
- [ ] **TSDoc.** Every export, prop, option and endpoint documented to [§4](#4-the-api-reference-and-tsdoc)'s rules, defaults in `@defaultValue`, error codes in the description, each locale key with its comment, and anything exported that apps don't use tagged `@internal`.
- [ ] **Deprecations.** Each names its replacement and its version ([§5](#5-deprecations)).
- [ ] **Commands.** Each labeled with who runs it, and checked against the `package.json` or the CLI's help ([§6](#6-commands)).
- [ ] **Host app's docs.** A change to deploying, configuring or running the app is in `apps/<app>-app/docs/` in the same commit, and every environment variable is in `configuration.md` ([§7](#7-the-host-apps-docs)).
- [ ] **Checks.** `bun run validate` passes.

With a docs site:

- [ ] **Page.** It follows its template ([§9](#9-a-module-page), [§10](#10-a-component-page), [§11](#11-other-page-templates)), its description is 10 to 12 words, and it's listed in its group's `meta.json` ([§8](#8-the-site)).
- [ ] **Previews.** One for each behavior a reader can see, each named for its region, each with a sentence saying what to try, all in `DOCS_COMPONENTS` ([§12](#12-previews)).
- [ ] **Examples.** Included from the files that run them, never typed into the page, with public imports only, and tested ([§13](#13-code-examples)).
- [ ] **Accessibility.** The page's keyboard table and screen reader notes match what the component does, tried with the keyboard and a screen reader.
- [ ] **Site checks.** The coverage test finds every export on a page, `bun run --cwd landing build` succeeds, and the docs check finds no broken link, missing anchor or unprocessed element.
