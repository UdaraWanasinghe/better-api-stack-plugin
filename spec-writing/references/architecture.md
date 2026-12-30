# The generic architecture

This is the default design for a better-api product, with `<app>` standing for the product's name. Each numbered section below becomes the spec section named in its heading.

**The style in one line.** A layered modular monolith: one plugin split into modules by domain, with no dependency cycles, every dependency pointing at what changes less, and ports between the shared services and the records. It borrows a few words from DDD and CQRS, but [Words used here](#words-used-here) fixes what each means in this file.

**How to use it.**
- Every element prevents a specific tangle. Where the tangle isn't obvious, a "so…" clause names it.
- Drop an element only when its tangle can't happen in this product, and record why in the spec's Decisions table.
- Rename to fit the domain. `domain/` can take the domain's own name, for example.

**Optional parts.** An element tagged *(if <part>)* belongs to an optional part: billing, portal, files, platform admin or audit ([interview.md](interview.md) asks about each, by these names), social sign-in, user secrets, the landing page or the example app (which it asks about too), or the docs site ([§2](#2-monorepo-layout-spec-92)). When a part is out of scope, drop its tagged elements, and every mention elsewhere of what it brings: billing's allowances, read-only mode and plugin options; audit's activity actions; platform admin's impersonation; the portal's customers.

## Words used here

| Word | Meaning in this file |
| --- | --- |
| **Module** | One resource of the domain, such as orders: its models, its file in `adapter/`, its policies, routes and types. `knowledge/architecture.md`'s "Inside the plugin" says where each goes. |
| **Layer** | A rank of modules. A module reads only the modules in lower layers ([§3](#3-dependency-rules-spec-93)). |
| **Folder order** | The order of the plugin's folders, from `constants/` up to the composition root. A folder imports only the folders below it. It's a separate check from layers, and an import must pass both. |
| **`adapter/`** | The plugin folder that holds each module's reads and writes, one file per module (a repository, in other vocabularies). It isn't a *database adapter*: that's the package connecting better-api to a database, and only the app imports it. |
| **Query** | One module's read, in its adapter file. |
| **Command** | One module's write that an operation across modules calls. It's declared in `policies/` with its permission and its activity action. |
| **Composed read** | A read across modules, written as a route helper. It isn't a DDD aggregate, which is a boundary for writes. |
| **Workflow** | An operation that writes several modules by calling their commands, written as a route's steps file. It runs in one transaction, so it isn't a long-running process or a saga. |
| **Policy** | The single declaration of an operation: its surface, its requirement and what it does ([§7](#7-plugin-internal-design-spec-95-and-96)). |
| **Surface** | Who an operation serves: staff, end customers *(if portal)*, the platform *(if platform admin)* or the server. |
| **Port** | A function that a service in `utils/` needs from the records. It's declared in `<App>Ports` and filled from adapter reads ([§3](#3-dependency-rules-spec-93)). |
| **Composition root** | `plugin.ts`, `init.ts`, `resolve-options.ts`, `activity.ts` and `index.ts`: the files that wire the pieces together, and the only ones that may import everything. |
| **Building block** | A package of the better-api stack that the product reuses, such as organization-plugin or vault-ui ([building-blocks.md](building-blocks.md)). |

## Contents
1. [Principles (spec §9.1)](#1-principles-spec-91)
2. [Monorepo layout (spec §9.2)](#2-monorepo-layout-spec-92)
3. [Dependency rules (spec §9.3)](#3-dependency-rules-spec-93)
4. [Shared record rules (spec §5.0)](#4-shared-record-rules-spec-50)
5. [Access, allowances and audience (spec §4 and §8)](#5-access-allowances-and-audience-spec-4-and-8)
6. [Server composition and the host contract (spec §9.4)](#6-server-composition-and-the-host-contract-spec-94)
7. [Plugin internal design (spec §9.5 and §9.6)](#7-plugin-internal-design-spec-95-and-96)
8. [Files, activity and notifications (spec §9)](#8-files-activity-and-notifications-spec-9)
9. [UI architecture (spec §9)](#9-ui-architecture-spec-9)
10. [Host app, e2e, example, docs (spec §9)](#10-host-app-e2e-example-docs-spec-9)

## 1. Principles (spec §9.1)

Copy these into §9.1, adapted. Each points to the spec section that holds its rule, so no rule is written twice. They all come from one test: **things that change together live together, things that don't aren't tied, and everything depends on what changes less.**

- **A1. Where things go.** Rules live in `<app>-plugin`, screens in `<app>-ui`, and the wiring in `apps/<app>-app`. The app has no endpoint except the API mount, no database call and no business rule ([spec §9.3](#3-dependency-rules-spec-93)).
- **A2. One plugin, split into modules, in layers.** A module reads only the modules in lower layers. A read across modules is a composed read, and a write across modules is a workflow. So modules never form a cycle, and a low module never asks a high one for derived data ([spec §9.3](#3-dependency-rules-spec-93)).
- **A3. Each operation is declared once, as a policy.** `createOperation` and its enforcement, the UI's `can()` and the activity actions all read it, and so does the docs site's reference *(if docs site)*. So permissions aren't written in four places, no endpoint can forget its middleware, and the UI can't disagree with the server ([spec §9.5](#7-plugin-internal-design-spec-95-and-96)).
- **A4. Fixed values live in `constants`, pure domain logic in `domain/`.** Neither imports any package, and the browser and the server share both, so the two can't drift ([spec §5.0](#4-shared-record-rules-spec-50)).
- **A5. Separate surfaces.** Staff, end customers *(if portal)*, the platform *(if platform admin)* and the server each have their own policies. *(if portal)* A customer response holds only the fields declared for customers ([spec §4](#5-access-allowances-and-audience-spec-4-and-8)).
- **A6. Depend on what changes less.** The plugin's folders run from `constants`, which changes least, to the composition root, and the app sits above them all. A building block is reached only from the folder whose rule involves it, and the folder table names which ([spec §9.3](#3-dependency-rules-spec-93)).
- **A7. Derive rather than store.** Each relationship is stored once, on the child, and references point down the layers. So no stored value goes stale, and no background job keeps copies in step ([spec §9.3](#3-dependency-rules-spec-93), [§5.0](#4-shared-record-rules-spec-50)).
- **A8. Checked composition.** The plugin's `init` checks everything the host must configure, and names the fix when something's wrong. So the host's config can't drift from the plugin's internals unnoticed ([spec §9.4](#6-server-composition-and-the-host-contract-spec-94)).
- **A9. Compose, don't fork.** A gap in a building block is fixed upstream, and listed as a dependency in spec §13.3 ([building-blocks.md](building-blocks.md) tells a gap from a deliberate scope). The product never carries a workaround copy of another library's internals.
- **A10. Secrets live in the vault.** Every credential the product holds is a vault-plugin secret: a vendor's API key, a webhook signing secret, a token for another service. A record keeps only the secret's id (`<name>SecretId`), never the value.
  - Whoever sets a credential picks one of their own secrets, or stores a new one, with vault-ui's secret select. The plugin checks the secret is theirs when it's chosen, and reads it by id from then on, as billing-plugin does with its payment-provider keys ([knowledge/architecture.md](../assets/project/knowledge/architecture.md#data), [knowledge/ui-writing.md](../assets/project/knowledge/ui-writing.md) §7).
  - Whoever may store a secret has a page to manage theirs: platform admins in the admin area, users among their account's pages ([§10](#10-host-app-e2e-example-docs-spec-9)).
  - An app-owned secret (owner `null`) holds only what no one types in, such as a value the server generates.
  - The host's own configuration stays in environment variables: `API_SECRET(S)`, the database URL, the mail server, the social providers' OAuth apps ([§6](#6-server-composition-and-the-host-contract-spec-94)).

  So no credential sits in a record, a form's request or a log, one rotation path covers them all, and users manage theirs in one place.

## 2. Monorepo layout (spec §9.2)

```
<app>/                                  Bun workspaces monorepo, its own git repository
├── SPEC.md · TODO.md · BACKLOG.md      the design, the build plan by phase, open issues
├── AGENTS.md · CLAUDE.md               the agent notes' entry point; CLAUDE.md points to AGENTS.md
├── knowledge/                          the architecture, code standard, plugin, component, screen design,
│                                       interface wording, landing page, documentation, test and security rules, one subject per file
├── .agents/skills/                     the skills: plugin-writing, write-code, write-docs, unslop,
│                                       local-registry, security-auditing; .claude/skills is a link to it
├── .agents/experts/react/              the React expert's instructions, knowledge and decisions
├── .claude/agents/                     the subagents: log-reader, react-expert
├── apps/
│   └── <app>-app/                      @<scope>/<app>-app: the <framework> host
│       ├── docs/                       the app's own docs: deploy, configure, operate, support
│       ├── src/…                       the API mount, the typed client, kit screens on routes, layouts,
│       │                               page guards
│       ├── src/server/                 compose<App>API: the plugins in fold order, over the dependencies
│       │                               a deployment passes
│       ├── src/lib/api.server.ts       the deployment's API: compose<App>API over the environment's
│       ├── src/e2e/                    the e2e mode's API: compose<App>API over memory and fakes, seeded
│       ├── src/landing/                the landing page at / (if landing page)
│       └── scripts/                    migrate, scheduled sweep, seed, bootstrap, and screenshots
│                                       (if landing page)
├── packages/
│   ├── <app>-plugin/                   @<scope>/<app>-plugin: every rule, model, operation, error code
│   └── <app>-ui/                       @<scope>/<app>-ui: every screen and component of the product
├── e2e/                                Playwright tests of the host app, in its e2e mode
├── examples/
│   └── <app>-ui-example/               a showcase, a workspace depending on both packages
│                                       (if example app)
├── docs/, docs-examples/, landing/     the docs site (if docs site)
├── suites/                             what the plugin's suites check in every product: copied by the skill
└── scripts/                            the workspace scripts: copied by the skill, wired in by Phase 0
```

- **The docs site** (`docs/`, `docs-examples/`, `landing/`, [§10](#10-host-app-e2e-example-docs-spec-9)) is in the layout only when the user asked for it ([interview.md](interview.md) says when). Without it, the spec's Decisions table records it as off, so an agent reading `knowledge/docs-site.md` doesn't add it back. `knowledge/docs-writing.md` still governs TSDoc and the host app's own docs.
- **The example app** (`examples/<app>-ui-example`, [§10](#10-host-app-e2e-example-docs-spec-9)) is in the layout only when the user asked for it in the interview. It's a workspace: the root's `workspaces` lists `examples/*`, and it shares the root's lockfile. Without it, the spec's Decisions table records it as off, as it does the docs site, and nothing exists only for it: no `examples/`, and no mention in the root's `workspaces`, scripts or typecheck. The browser tests drive the host app either way.
- **The landing page** (`apps/<app>-app/src/landing/`, [§10](#10-host-app-e2e-example-docs-spec-9)) is the product's own marketing, so it's the host app's, not `<app>-ui`'s, and `knowledge/landing-page.md` says how it's built. When the user chose no landing page, the Decisions table records it as off. It's a different thing from the docs site's `landing/` folder.
- Versions live in the root `catalog`, and are referenced as `catalog:`.
- The plugin uses the `zod`, `better-call` and `@better-fetch/fetch` versions that better-api pins. The UI takes the UI kits' `zod` from a named `ui` catalog.
- Importing another package by name loads its built `dist` in tests and the typecheck. So a package is built before the packages that import it are tested.
- **Between workspaces, a dependency is `workspace:*`:** the host app's, the example app's and `docs-examples/`' on the packages, and `<app>-ui`'s on `<app>-plugin`. None of them installs the project's own packages from a registry.
- Each package's `exports` leads every subpath with a `@<app>/source` condition pointing at its `src/`, and falls back to `dist/`. The host app and the example app turn the condition on, on the client and the server, as [frameworks.md](frameworks.md#running-the-packages-from-source-and-the-e2e-mode) says for each framework. So their dev servers, and e2e on the host app, run the packages' source, and a package change needs no build or republish. `scripts/local-registry.ts` strips the condition from what it publishes.
- better-api's packages and the UI kits install from a local Verdaccio registry (`http://localhost:4873`). `scripts/local-registry.ts` publishes this project's packages to it, for apps in other repositories, and `scripts/refresh-local-deps.ts` picks up a republish.

## 3. Dependency rules (spec §9.3)

**Between packages.** `deps:check`, in `validate`, fails on any import this table forbids:

| Package | May import | Must not import |
| --- | --- | --- |
| `<app>-plugin` | `@betterapi/core` and the plugins it extends (required peers when the composition always registers them), `zod`, `better-call`, `xstate` in `domain/` only, and `@betterapi/client` in `client.ts` | React, any framework, `<app>-ui`, a database adapter package, a storage driver, `process.env`, any vendor SDK (vendors reach it as callbacks) |
| The plugin's browser subpaths: `/domain`, `/constants`, `/policies`, `/errors`, `/validators`, `/access`, `/types`, `/client` | What the folder table below allows | Server code, a database adapter package, a driver, Node built-ins: these subpaths ship to browsers |
| `<app>-ui` | The plugin's browser subpaths, `@betterapi/client`, the UI kits (`@aureusapps/ui-kit`, and each kit the product reuses), TanStack Query, Table and Form, and `xstate` with `@xstate/react` for a flow that runs by itself | The framework's router, server code, `fetch` outside the typed client |
| `apps/<app>-app` | All of the above, the UI kits, a database adapter package, drivers, vendor SDKs | Business rules, database calls outside better-api, endpoints besides the API mount |
| `e2e/` | Playwright, and the host app's `src/e2e/seeded-accounts.ts`, which imports nothing | The rest of the host app, the packages' internals |

**Inside the plugin.** The plugin is laid out like better-api's own plugins (`knowledge/plugin-writing.md`), with the product's own folders, and `knowledge/architecture.md`'s "Inside the plugin" says what each holds. Every import must pass two checks, and the check also fails on any cycle:
1. **Folder order.** A folder imports only what its row in the table below allows. The rows run from what changes least to the composition root, so "everything above" means every earlier row. Each row also names the building blocks the folder may reach ([A6](#1-principles-spec-91)).
2. **Module layers.** An adapter file imports only the adapter files of modules in lower layers.

Any folder may also `import type` from `types/`, whatever its row says. A type-only import is erased from the build, so the cycle check ignores it.

| Folder | May import |
| --- | --- |
| `constants` | Nothing |
| `error-codes.ts` | Core's `defineErrorCodes` |
| `domain/` | `constants`, `xstate` |
| `policies/` | `constants`, `domain/` |
| `validators/` | `constants`, `domain/`, `zod`, core's input validators |
| `schema.ts`, `create-schema.ts` | `constants`, core's `defineSchema` |
| `types/` | Anything, type-only |
| `access/` | `constants`, `policies/`, and the access control of each building block it extends, each named |
| `record-activity.ts` *(if audit)* | `constants`, `policies/`, and core's `recordActivity` |
| `adapter/` | Everything above, the **adapter files of lower-layer modules**, and the building blocks its rules involve, each named |
| `utils/` | Everything above except `adapter/` (it reaches the records through ports), and the building blocks it wraps, each named |
| `hooks/`, `database-hooks/` | Everything above |
| `api/` (`create-endpoint.ts`, `create-operation.ts`, `middlewares/`) | Everything above |
| `api/routes/helpers/` | Everything above |
| `api/routes/` | Everything above |
| `client.ts` | `@betterapi/client`, `constants`, `error-codes.ts`, `access/`, and the types (type-only) |
| `plugin.ts`, `init.ts`, `resolve-options.ts`, `activity.ts`, `index.ts` | Everything |
| `suites/`, `test-utils/` | Everything, and the building blocks' test helpers. Only tests import them. |

**Inside `<app>-ui`.** The folders run `types/`, `locales/`, `lib/`, `providers/`, `hooks/`, `components/shared/`, then the component folders. Each imports only what's before it, except that a component folder may import another to render it. The spec names any other exception.

**Module layers.** List them in the spec, lowest first. To place each module ([§4](#4-shared-record-rules-spec-50) defines registers and entries):
1. Registers that others refer to go at the bottom: tenant settings, catalogs, staff, then customers and the main subject (members, projects, orders…).
2. A module sits above every module it reads or validates. An appointment that names a case sits above cases.
3. An entry sits above its parent. A document that can belong to a test sits above tests.
4. Customer-facing reads (a portal) sit near the top, because they draw on everything. Messaging that reads portal state sits above the portal.
5. Modules in the same layer don't read each other. If two must, they go in different layers.

**References point down.** The record that holds a reference is the higher one, so no module has to validate a record it can't read. Where a link would point up, either a workflow sets it, or it's dropped and derived. Check every operation against the layers: an operation that needs a higher layer is a composed read or a workflow. This is the most common tangle in first drafts.

**Ports.** `utils/` never imports `adapter/`, so the shared services never depend on a module's tables. When a service needs an answer that only a module has, it declares a port in `<App>Ports`, and `resolve-options.ts` fills it from that module's adapter reads. Typical ports:
- tenant settings, such as the time zone;
- staff details, such as a license or qualification a capability depends on;
- customer-viewer resolution: a user's live links, and what they may see.

## 4. Shared record rules (spec §5.0)

Write these once, in §5.0, and the modules rely on them.

| Kind | Examples | Lifecycle |
| --- | --- | --- |
| **Entry** | The product's records of events: notes, orders, results, documents | One `lifecycle` field: `draft` → `final` → amended *n* times, or `voided`. It's one state machine in `domain/`, and the adapter writes its history. Domain statuses sit beside it. So entities don't each grow their own lifecycle, and the words for it don't drift (void, cancel, archive…). |
| **Register** | Current-state records: customers, subjects, catalogs, cases, appointments, message threads | Updated in place, and each update keeps the previous version in the record history. Marked `retired` with a reason, never deleted. |
| **Access record** | Invitations, links that grant access | Granted, then used, revoked or expired. Never deleted. |
| **Message** | One message in a thread | Append-only |

- **How an entry becomes final** is a table per entry type. Some entries are approved by a special capability. **Recorded** entries are final once saved.
- **Discard vs void.** A draft made in error is **discarded**, with the type's `update` permission. A final entry made in error is **voided**, with the capability if it was approved, else with `update`. They're two operations, so each has one fixed requirement.
- **Amendments** need a reason and keep the previous version. **Domain transitions** that end an entry (cancel, discontinue, complete) are operations of their own. Progress inside a draft is just a draft edit.
- **Every lifecycle is a state machine,** in XState 5 (`knowledge/state-machines.md`): the entries' shared one, one for each entry type or register with steps of its own, and the access records'. For each, the spec gives, in §5.0 or its module:
  - a Mermaid `stateDiagram-v2` with the states, the operations that move it and what each waits for;
  - a table of every operation in every state: allowed, done already, or refused with which error code. An empty cell is a rule nobody has decided;
  - what the state is read from: the dates and facts stored anyway, or one status column. Never both.
- **Transitions are idempotent.** Moving a record to the state it's already in succeeds without a write.
- Registers keep full history, and amendments keep the previous version. So there's no list of "identifying fields" to protect, and no special cases for concurrency.
- **`version`** is on every record. A stale write is refused with `RECORD_CHANGED`.
- **People on records are actor snapshots** (`{ userId, memberId?, name, … }`), as they were at the time, so records survive their author leaving.
- **The parent table** lists, for each entry type, the parents it may name. It's the only such list. Entries that create new work always have a parent, which keeps "read-only allows continuing work" consistent.
- **Derive rather than store.** List what's derived: states shown from other records, end dates, counts, usage.
- **Not records:** upload reservations, read markers, call logs for allowances, the allowance ledger *(if billing)*. They have no lifecycle, history or activity.
- **One constants module** holds every fixed value. A tenant setting exists only where tenants really differ. So no magic number lives in two places, and no option exists that nobody changes.
- **Nothing in the product deletes a record.** Records are deleted only when a tenant's contract ends, by an operator procedure, after export and notice.

## 5. Access, allowances and audience (spec §4 and §8)

- **The plugin owns the role model for every plugin.** One role table grants organization-plugin's, billing-plugin's *(if billing)* and the plugin's own permissions, and `init` installs it through `extendOrganizationAccessControl`. So roles are defined once, not per plugin.
  - *(if billing)* The host passes `billing({ organizationRoles: false })`, and the table also defines any seller roles the operator organization needs.
  - Seats count members, never role names.
- **A special right is a capability, not a label.** Signing, approving or publishing is one permission plus its conditions (a verified license or qualification, a session that isn't impersonated *(if platform admin)*), checked by one rule. So a qualification isn't recorded twice, as a role and as a profile flag.
  - A seat the capability defines counts the members whose roles grant it, so a custom role can't slip past.
  - *(if platform admin)* An impersonated session has the member's permissions, minus the special capability.
- *(if portal)* **End customers aren't organization members** when members would see the staff directory or use up seats. They're users linked to a customer record through an access record.
- *(if portal)* **Audience is declared on each field** in the schema: `staff` or `customer`, plus `customerEditable` where customers may edit. So there are no allowlist tables to keep in step.
  - Customer responses and types are built from it.
  - A record reaches the customer when its type is shown by default, or when it was shared. Each shareable type has a `share-<type>` and `unshare-<type>` pair, all behind one implementation.
- *(if billing)* **Plans are allowances.** The entitlements service in `utils/` works them out from the grants billing-plugin lists for the tenant's customer (`list-customer-features`; [building-blocks.md](building-blocks.md) says what billing answers and what it leaves to the product). So there are no feature flags, no plan names in code and no second trial concept:
  - a feature a plan lacks is an allowance of 0;
  - a **floor** (one staff seat, plus any capability seat) keeps a tenant's creator in, with no branching on subscription state, so a tenant can always set up;
  - the trial is billing's own price trial;
  - the operator organization isn't a tenant and has no allowances. It's the one special case to name.
- *(if billing)* **Access modes** come from the subscription:
  - `full` with a live subscription, `read_only` without;
  - read-only refuses only `start` operations (new work), and everything that `continue`s existing work stays allowed;
  - a downgrade never removes anything. It only refuses new additions beyond a limit.
- *(if billing)* **Seats are enforced in one place:** database hooks on organization-plugin's `member` model (create, role change) and on `organizationRole` updates. Never use request hooks on another plugin's endpoint paths.

## 6. Server composition and the host contract (spec §9.4)

Sketch the host's API instance in the spec, in fold order:

```ts
export const api = betterAPI({
  appName: "<App>",
  database: createDatabase(),           // transactions on: <app> writes are fail-closed
  plugins: [
    auth({ emailAndPassword: { enabled: true }, emailVerification: { sendVerificationEmail } }),
    admin({ adminUserIds, impersonationSessionDuration: 60 * 60 }),   // if platform admin
    organization({ dynamicAccessControl: { enabled: true }, sendInvitationEmail }),
    vault(),                            // credentials: billing's provider keys, vendor keys
    storage({ driver }),                // if files
    billing({ providers: [provider], organizationRoles: false }),   // if billing
    <app>({ billing: { projectId }, notify, /* vendor callbacks */ }),
    activity({ failClosed: <APP>_FAIL_CLOSED }),   // if audit: ["<app>:*"]
  ],
});
```

- **One composition.** The instance is the body of one function, `compose<App>API(dependencies)` in `apps/<app>-app/src/server/`, whose dependencies are what varies by deployment: the database, the storage driver *(if files)*, the payment provider adapter *(if billing)*, the mailer, the vendor callbacks and the rate limits. `src/lib/api.server.ts` calls it with the deployment's, read from the environment, and the e2e mode with memory and fakes ([§10](#10-host-app-e2e-example-docs-spec-9)). So the deployment and the browser tests run the same plugins in the same order, and a plugin added for one reaches the other.
- *(if social sign-in)* **Social providers come from the environment through auth-plugin's readers,** never hand-written `env("<PROVIDER>_CLIENT_ID")` checks. Each provider's credentials are `<PROVIDER>_CLIENT_ID` and `<PROVIDER>_CLIENT_SECRET`, and a provider whose variables are unset or empty is left out, so a deployment without an OAuth app for it doesn't offer it. `src/lib/api.server.ts` reads them and hands them to `compose<App>API` as its `socialProviders` dependency, typed with `SocialProviderConfig<"<provider>">`, and the e2e mode passes `{}`:
  - `readOAuthConfigsFromEnv("github", "google")` returns the `socialProviders` object directly, for providers that need nothing beyond their credentials;
  - `readOAuthConfigFromEnv("<provider>", { … })` returns one provider's options, or `undefined`, with that provider's other options merged in, such as `scope`. Use it for a provider that needs options, such as Cognito's `domain`, `region` and `userPoolId`, which the types require, and spread it in: `...(cognito && { cognito })`.
- **Order.** The product plugin comes after every plugin whose options its `init` reads or extends. activity comes last.
- **It grows by phase.** Phases 0 and 1 compose the building blocks alone, on their default roles. The product plugin joins in Phase 2's first slice, and `organizationRoles: false` *(if billing)* with it ([TODO.md](plan-templates.md#todomd)). Write §9.4 as the finished composition.
- **The host contract** is one numbered list in the spec, and nothing outside it is required ([A8](#1-principles-spec-91)):
  1. register the plugins in order;
  2. pass `notify`, one callback taking a typed union of notifications;
  3. pass the vendor callbacks;
  4. run `get<App>Migrations()` in the migrate script;
  5. call the server-only `sweep` on a schedule.
- **`init` checks** the plugin order, the required plugins and the options it relies on (`dynamicAccessControl`, `organizationRoles: false` *(if billing)*, fail-closed patterns *(if audit)*, `notify`). On a mismatch it throws `APIConfigError` naming the fix.
- **Never choose plugins with a runtime condition.** *(if billing)* Development uses `<app>({ billing: false })` with the same plugins, so the client's types stay exact.

## 7. Plugin internal design (spec §9.5 and §9.6)

The operation catalog goes in spec §9.6. Everything else here, including the generated test suites, goes in §9.5.

**Subpaths:** `.`, the browser subpaths [§3](#3-dependency-rules-spec-93) lists, and `/testing`, the test instance, which only tests import.

**The policy shape.** Each policy is keyed by surface and name:

| Field | Meaning |
| --- | --- |
| `surface` | `staff`, `customer` (or `portal`) *(if portal)*, `platform` *(if platform admin)* or `server` |
| `name` | The endpoint path under its surface |
| `requires` | One fixed requirement:<br>- a list of permissions, all required;<br>- `anyOf`;<br>- `member`;<br>- `self`;<br>- `portal` (a linked customer who owns the record) *(if portal)*;<br>- `session`;<br>- `public`;<br>- `none`.<br>An operation whose requirement would depend on a record's state or type is **split** in two (`discard-` vs `void-`, `share-<type>`), because `can()` and the agreement tests can't answer "update if it's a draft, approve if it's final". |
| `calls` | For a workflow, the commands it runs. `createOperation` **computes** the workflow's requirement from the commands' permissions, so a workflow never restates them. Calling a query adds nothing to the requirement. Instead, what a query returns is filtered by the calling member's read permission for that data. |
| `capability` | `true` for an operation that uses the special capability |
| `effect` | `read` or `write`. *(if billing)* A write is `start` (refused in read-only) or `continue` instead of `write`. It decides the endpoint's method and its impersonation scope. |
| `writes` *(if audit)* | `records` (an action is required), `draft` (no action), `non-records` (no action), `access` (a read that releases data; recorded, fail-closed) |
| `allowance` *(if billing)* | The allowance consumed, and how much. `createOperation` writes it to the ledger in the same transaction. |
| `activity` *(if audit)* | The action for a module operation's own record. Workflows declare none: their commands record their own, so every changed record gets exactly one entry. |

**`createOperation`**, in `api/create-operation.ts`, is the only way to register an operation (`knowledge/architecture.md`, Operations). An operation whose types depend on the API's options takes them as a type parameter, `Options`. `createOperation`:
1. mounts the surface's enforcement;
2. runs the handler in a transaction;
3. writes the ledger *(if billing)* and records the action *(if audit)*.

**Generated from the policies:** the operation catalog, the activity list, `get-<app>-access`, and the **test suites**, so no endpoint needs a hand-written test of its own. The suites are:
- the **security matrix**: every operation against another tenant, another customer *(if portal)*, a missing permission, read-only and a used-up allowance *(if billing)*;
- *(if platform admin)* in the security matrix, an impersonated session against the special capability, and an impersonation granted only `<app>:read`, which reaches every operation that reads and is refused every one that writes;
- the **lifecycle matrix**: every operation in every state of each machine ([spec §5.0](#4-shared-record-rules-spec-50)), through the endpoints, so an operation that doesn't ask its machine fails;
- the **agreement test**: `get-<app>-access` agrees with what the endpoints decide, for every role;
- the four built on the shared `suites/` at the root, which the skill copies: the **recorded writes** *(if audit)*, the **customers' ids** *(if portal)*, the **rate limits** and the **allowances** *(if billing)*.

**`get-<app>-access`** returns the operations a member may perform right now, plus the allowances and the access mode *(if billing)*. The UI's `can(operation)` is a lookup in it, so the UI never works out a rule again.

**Options** are only what really varies by deployment:
- `basePath` and `rateLimit`, as every better-api plugin has;
- `billing: { projectId } | false` *(if billing)*;
- `notify`;
- the vendor callbacks (each `{ provider, … }` when consent text must name the vendor);
- `schema`.

Everything else is a constant or a tenant setting.

**The plugin's own data on other plugins' models** is added as fields with `input: false`, never as 1:1 side tables. Seeding and guards are database hooks, each in the `database-hooks/` file for its rule. So no tenant is ever half-made, and nothing depends on another plugin's endpoint paths.

**Errors** are one table: condition → status → code. Use generic codes where the rule is generic: `RECORD_FINAL`, `RECORD_NOT_FINAL`, `RECORD_CHANGED`, and `<TENANT>_READ_ONLY` and `PLAN_LIMIT_REACHED` *(if billing)*.

## 8. Files, activity and notifications (spec §9)

- *(if files)* **Files.** The bucket's objects are app-owned, so they outlive whoever uploaded them.
  - The storage service in `utils/` holds the bucket, reservations, presigning, object reads and the stored-bytes ledger.
  - Object keys are `<organizationId>/<objectId>`, and a key is never trusted for authorization.
  - An upload is a reservation, confirmed into a record.
- *(if audit)* **Activity.**
  - Every product action is fail-closed (`<app>:*`).
  - Actions are named `<entity>.<past-tense verb>`, and declared from policies and commands.
  - Metadata holds field names and statuses, never content or old values. The record history holds the versions.
  - Declare the product's own scope types, with `canRead` assembled by the composition root.
  - The log is shown with the kits: organization-ui's `OrganizationActivityPage` for a tenant's, and activity-ui's `ActivityPage` for a scope of the product's own or, *(if platform admin)*, the whole platform's.
  - *(if platform admin)* If tenants must see support's impersonation, `createOperation` records a tenant-scoped `<tenant>.support_accessed` entry the first time an impersonated session reaches a tenant, because admin-plugin's own entries don't reach a tenant's log ([building-blocks.md](building-blocks.md)).
- **Notifications.** One `notify` callback with a typed union. A new kind joins the union, never a new option. The service in `utils/` that calls it queues each notification until the transaction commits (`knowledge/architecture.md`, Operations).

## 9. UI architecture (spec §9)

`<app>-ui` follows `knowledge/ui-writing.md`, which the spec cites rather than repeats: reusing the kits, ui-kit's primitives, a folder per component group and per page, lists, sheets and dialogs, data, links, accessibility and text. The spec adds only what's the product's own:

- **The inventory**, by folder: molecules (fields, selects, badges, including one `RecordStateBadge` for the lifecycle), component groups with their sheets and dialogs, and pages. Each names the kit component it reuses, or the ui-kit primitive it's built on. Kit components the product renders unchanged are listed too, with where they render.
- **The look:** the theme, as ui-kit's tokens in both themes, and the skin the interview chose ([building-blocks.md's skins](building-blocks.md#skins)), each a row in Decisions. A component never restyles around the skin: the skin draws the kits' parts from their attributes, and the product's own parts are built from those parts, so they wear it too. When users may choose, the account page adds ui-kit's `SkinRadioGroup`.
- **The design direction**, which `knowledge/ui-design.md` §2 has every screen follow: the idea in one sentence, drawn from the domain; the mood; the density, from how the users work; the palette and the type, as values for the theme's tokens that suit the skin; and the one or two details that make the product recognizable. Be concrete enough that two designers would draw similar screens: "calm and modern" isn't a direction. The user approves it on real screens at the end of Phase 1.
- **The navigation:** its groups and items in the user's words and order, who sees each, and how it works on a phone.
- **The voice and glossary**, which `knowledge/ui-copy.md` §4 and §5 use: how the product speaks, in a sentence or two. Then a table of each term users see, its meaning, the words not to use for it, and its form in each language of §3, with each language's register (formal or informal address).
- **The key screens:** what the user notices first on each, its primary action, and the nested composition of the two or three most important screens, as JSX with comments.
- **What a member may do** comes from `useAccess()`, which reads `get-<app>-access`. Hide what can't be used, and explain used-up allowances. The server still refuses on its own.
- **A table layout or a dialog form,** where the product needs one, since `knowledge/ui-writing.md` defaults to the list layout and to sheets.
- **Mobile and print** requirements, per screen.
- **Labels for organization-ui's `PermissionsSelector`** need a public labels API, which building-blocks.md lists as a [known gap](building-blocks.md#known-gaps). Until it lands, it's an upstream dependency in §13.3, and the product never writes the kit's translation keys.

## 10. Host app, e2e, example, docs (spec §9)

- **Routes.** Each page passes its tenant's id to every operation. The session's active organization is never used.
  - *(if landing page)* `/`, the landing page of the spec's §5, public and server-rendered or prerendered, designed in Phase 0 and updated in every round after, whose primary action leads where that subsection says once that exists, and becomes "Open `<App>`" for a signed-in visitor. Without a landing page, `/` sends a visitor to sign in;
  - Tenant pages under `/<tenants>/$slug/...`, so slugs never collide with app routes;
  - *(if portal)* a customer portal under `/portal`;
  - *(if platform admin)* the platform area under `/admin`, guarded by admin-plugin's `has-permission` (anyone else gets a 404);
  - `/onboarding`, the auth routes, and the API mount;
  - *(if platform admin)* `/admin/secrets`, vault-ui's `SecretsPage`, where the admins who choose keys manage the secrets they've stored. It's guarded like the pages that choose them ([A10](#1-principles-spec-91));
  - *(if user secrets)* `/account/secrets`, the same `SecretsPage` for a signed-in user's own secrets, linked from the account's navigation and needing only a session. Secrets belong to a user, not to a tenant, so neither page sits under `/<tenants>/$slug`, and neither shows another user's.
- **The skin's wiring.** Every app loads a skin, ui-kit's default `ui-sdk` included ([building-blocks.md](building-blocks.md#skins)).
  - **One skin for everyone:** the app's stylesheet imports `@aureusapps/ui-kit/styles/skins/<skin>.css` after ui-kit's `styles.css` (`ui-sdk`'s with `layer(components)`). `ThemeProvider` and `getThemeScript` both take that skin's entry of `BUILT_IN_SKINS` as their only one, and its name as `defaultSkin`.
  - **Users choose:** each skin gets a stylesheet of its own in the host app, `src/skins/<skin>.css`, importing ui-kit's, and the app's own stylesheet imports none. `ThemeProvider` takes `skins={BUILT_IN_SKINS}` and the chosen skin as `defaultSkin`; the server reads the skin cookie with `parseSkin`, sets `<html data-skin>` and links the skin's stylesheet with `SkinStylesheet`; and one `SkinStylesheets` at the root swaps it when users choose another.
- **The router's wiring.** The layout's ui-kit `NavigationProvider` hands the router each path a `PageLink` or `useOpenPage()` opens (`({ url }) => router.navigate({ href: url })`), so the host's links are `PageLink`s as well as the packages' ([ui-writing.md](../assets/project/knowledge/ui-writing.md) §5). A path the router doesn't serve, such as another app's under the same origin, loads in full (`reloadDocument`).
- **Page guards** are for routing only. Endpoints refuse on their own.
- **`apps/<app>-app/docs/`:** deployment, configuration (every environment variable), operations (backups, secret rotation, the scheduled sweep, migrations), support (impersonation policy *(if platform admin)*, read-only handling *(if billing)*, closing a tenant), seed and demo data, and the release checklist.
- **Scripts:**
  - `migrate`: better-api's migrations, activity's indexes *(if audit)*, `get<App>Migrations()`;
  - `scheduled`: the sweeps;
  - `seed`: a demo tenant with an account per role, whose records are the domain demo data the landing page shows *(if landing page)*;
  - *(if landing page)* `screenshots`: captures the product frames the landing page shows from the host app in its e2e mode with Playwright, so a changed screen reaches the page in one command;
  - `bootstrap <email>`: the first platform admin *(if platform admin)*, the operator organization, the billing project *(if billing)*.
- **The e2e mode.** `apps/<app>-app/src/e2e/api.server.ts` calls `compose<App>API` ([§6](#6-server-composition-and-the-host-contract-spec-94)) over the memory adapter, memory storage *(if files)*, billing's fake payment provider *(if billing)* and fake vendor callbacks, and seeds the fresh database when the server starts, reusing the steps of the host's own `seed` and `bootstrap` scripts. The host app's `dev:e2e` script serves it wherever the app imports `src/lib/api.server.ts`, through a swap that's active only there, so the production build never holds the fakes. [frameworks.md](frameworks.md#running-the-packages-from-source-and-the-e2e-mode) gives the command and the swap for each framework.
  - The seeded accounts live in `src/e2e/seeded-accounts.ts`, which imports nothing. `e2e/` imports it, the one import of the host app allowed, and only from `e2e/`.
  - *(if billing)* The fake provider's hosted pages, such as checkout and the portal, are plain HTML that the e2e API's handler serves under the API mount, not routes in the app's route tree.
- **`e2e/`** drives the host app in its e2e mode with Playwright, including keyboard and 320 px checks. Playwright's `webServer` starts it (`cwd: ../apps/<app>-app`, `bun run dev:e2e`) on a port of its own, apart from the dev server's. `dev:e2e` and the Playwright config both read it from `E2E_PORT`, with a default, and the API's base URL follows it, so a worktree's tests never reach an app running from main. The host app runs the packages from source ([§2](#2-monorepo-layout-spec-92)), so a package change reaches e2e with no build or republish.
- **`bun run screens`**, a root script over `e2e/screens.ts`: it starts the host app in its e2e mode the same way, signs in the seeded accounts and captures each screen in its main states, at 375 and 1440 pixels wide, in light and dark, into `e2e/.screens/`, which git ignores. It takes a screen's name to capture only that one. The images are for looking at, as `knowledge/ui-design.md` §7 says, never compared by pixels.
- *(if example app)* **`examples/<app>-ui-example`:** a showcase in the workspace, depending on both packages as `workspace:*` and running their source, with a memory adapter and `billing: false` *(if billing)*, a route per page, and a gallery of each component's `*.cases.tsx` states. It's for trying the packages by hand; `e2e/` never drives it.
- *(if docs site)* **The docs site:** `landing/` (Fumadocs, on TanStack Start and Vite) renders `docs/`, the MDX for both packages, written to `knowledge/docs-site.md`. Its pages are grouped into Get started, Concepts, Modules, Components, Pages, Reference (generated from policies, TSDoc and the schema) and Operations. `docs-examples/` compiles and tests every sample and preview the pages include, and a coverage test fails on any undocumented export.
