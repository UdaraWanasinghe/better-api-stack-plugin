# Writing documentation

How to write the product's docs: the TSDoc the API reference is generated from, and the host app's docs. Its writing rules hold for the docs site too, when the project has one, and [docs-site.md](docs-site.md) holds the site's own. Read it before you add or change any of them. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, and `<scope>` is the product's npm scope, as `SPEC.md`'s header gives them. The examples use an `Order` record, which `Orders` lists. Put the product's own records in their place.

The product is built on better-api, and on the UI packages built on it: ui-kit, auth-ui, admin-ui, organization-ui, activity-ui, vault-ui and billing-ui. Each has docs of its own, and the product's docs link to theirs rather than repeat them.

| Path | Holds | Present |
| --- | --- | --- |
| `packages/<app>-plugin/`, `packages/<app>-ui/` | The TSDoc of every export, and each endpoint's OpenAPI metadata ([§4](#4-the-api-reference-and-tsdoc)) | Always |
| `apps/<app>-app/docs/` | The host app's docs: deploy, configure, operate, support ([§7](#7-the-host-apps-docs)) | Always |
| `examples/<app>-ui-example/` | The example app, a showcase in the workspace that depends on both packages | With an example app |
| `docs/` | The site's pages, in MDX ([docs-site.md §1](docs-site.md#1-the-site)) | With a docs site |
| `landing/` | The docs site: Fumadocs, on TanStack Start and Vite | With a docs site |
| `docs-examples/` | Every code example and preview the pages show, compiled and tested ([docs-site.md §6](docs-site.md#6-code-examples)) | With a docs site |

The spec says whether the project has a docs site. Without one, [docs-site.md](docs-site.md) doesn't apply, and nothing here is a reason to add `docs/`, `landing/` or `docs-examples/`.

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
- [8. Before it ships](#8-before-it-ships)

## Standards

- **[GNOME's Developer Documentation Style Guidelines](https://developer.gnome.org/documentation/guidelines/devel-docs.html)** for the writing and the API reference: the voice and tone, writing inclusively, the formatting, and how a type, a callable or a property is described.
- **[OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.1.html)** for what an endpoint's description holds, since the endpoints tables are generated from the plugin's OpenAPI metadata ([§4](#4-the-api-reference-and-tsdoc)).

The sections below apply them. Where no rule here covers a case, follow GNOME's guidelines. Where following a rule makes a page harder to read, do what reads well: GNOME's guidelines say so too.

## 1. Voice and tone

Write like a colleague helping someone out: friendly, direct and respectful.

- **Get to the point.** Put the key information first, where it's seen first. Make steps and choices obvious, and give everything needed up front.
- **Talk like a person.** Use everyday words and contractions. Explain a term instead of relying on jargon, and spell out an acronym the first time a page uses it, unless it's one every reader knows, such as API, URL, HTTP, HTML, CSS, JSON, SVG, SQL, JWT, OAuth, CLI, MDX, TSDoc, ARIA or WCAG.
- **Keep it simple.** Say the least that lets the reader do the task, on every page: a module or component page, a concept page, Get started, the host app's docs and a Reference page's intro alike. Open each section with its point, in a sentence or two of short sentences, so a reader can stop once they've found what they need. Leave out what the code beside it, that code's comments, a generated table or a linked page already says, and never say a thing twice in other words.

Assume the reader knows TypeScript, React and HTTP, at varying levels. Don't assume they know the product's internals: a page names the endpoint, the option, the component or the command, never the file that implements it. A component page's readers skim ([docs-site.md §3](docs-site.md#3-a-component-page)): they look at the top example and its code, then jump to the example or the reference they need.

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
- In examples, use English names, of women and men ([The cast](docs-site.md#the-cast)), and example addresses at `example.com`. Don't generalize about people, countries or cultures.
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
- Name the destination in a link's text, never "here" or "this page": "see [Roles and Permissions](/docs/roles-and-permissions)". A section number, such as "[§4](#4-the-api-reference-and-tsdoc)", names its destination too.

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
| the client | the SDK | The app's client, `apiClient`, built from the config the server sends (`getClientConfig`). |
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
- **Translation keys tables** come from the component's file in the UI package's `src/locales/en/`: each key, its English text, and its comment as the Shown column.
- **The Reference pages** have a `###` for each export: its summary, its signature, a table of its parameters or fields, what it returns and what it throws, and then its example, included from a region ([docs-site.md §6](docs-site.md#6-code-examples)). With a docs site, a coverage test fails when an export of either package is on no page and isn't `@internal`, or when an export's summary runs past 12 words.
- **`@internal`** hides an export from the reference. An export that apps don't use is either unexported or `@internal`.

### Summaries

Start every export's TSDoc with a one-sentence summary of 12 words or fewer. A component's summary is also its page's description, so it's 10 to 12 words ([docs-site.md §3](docs-site.md#3-a-component-page)).

- A component's summary starts with a verb in the present tense that says what the user gets: "Lists…", "Shows…", "Opens…". Never "Renders…".
- The plugin factory's summary says what the plugin adds: "Adds orders, their items and their payments, with roles and permissions."
- A type's summary states its purpose without repeating its name: "The props of `Orders`.", "The options of the plugin."

Follow the summary with one paragraph on the behavior, the prerequisites, the side effects and the related API, linked with `{@link}`.

Describe every field of an exported object type, every option and prop above all. Start a handler type's or a callback's description with "Called by" or "Called when": "Called by `Orders` when an order is created." Describe the `Options` type parameter the same way everywhere:

```ts
/**
 * Lists an organization's orders and lets its staff manage them.
 *
 * Reads the orders a page at a time as the user scrolls, …
 *
 * @typeParam Options - the API's options, `ServerAPIOptions`, `typeof api.options`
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
- Don't write `@example`: an example in a comment can't be compiled. A reference entry includes its example from a compiled region, as a page does ([docs-site.md §6](docs-site.md#6-code-examples)).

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

- Run better-api's CLI as `bunx --bun @betterapi/cli <command>`, such as `bunx --bun @betterapi/cli migrate`. `--bun` runs it with Bun rather than Node.js. Never `betterapi <command>` alone, which works only with the CLI installed.
- Say who runs each command, in the sentence before it:
  - **the CLI**, a command of better-api's CLI;
  - **your app**, a script of a `package.json`, such as `bun run migrate`;
  - **the adapter's tool**, an ORM's own command, such as `bunx drizzle-kit push`.
- A command's block is `bash`, one command per line, with no prompt character. Long flags go on lines of their own, joined with `\`.
- Show a command's output only when the reader checks it: what the next step needs, or the expected result.
- Never show a flag or a script that doesn't exist. Copy it from the `package.json` or the CLI's own help.

## 7. The host app's docs

`apps/<app>-app/docs/` holds what an operator needs to run the app, in Markdown, a file per subject. It's there with or without a docs site. With one, the site's Operations group includes these files rather than keeping a second copy ([docs-site.md §1](docs-site.md#1-the-site)).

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

## 8. Before it ships

- [ ] **Writing.** A sentence or two per section, with nothing its code or a linked page already says, short sentences, "you" for the reader and "users" for theirs, sentence-case headings, and the words of the word list ([§1](#1-voice-and-tone) to [§3](#3-formatting-and-typography)).
- [ ] **TSDoc.** Every export, prop, option and endpoint documented to [§4](#4-the-api-reference-and-tsdoc)'s rules, defaults in `@defaultValue`, error codes in the description, each locale key with its comment, and anything exported that apps don't use tagged `@internal`.
- [ ] **Deprecations.** Each names its replacement and its version ([§5](#5-deprecations)).
- [ ] **Commands.** Each labeled with who runs it, and checked against the `package.json` or the CLI's help ([§6](#6-commands)).
- [ ] **Host app's docs.** A change to deploying, configuring or running the app is in `apps/<app>-app/docs/` in the same commit, and every environment variable is in `configuration.md` ([§7](#7-the-host-apps-docs)).
- [ ] **Checks.** `bun run validate` passes.
