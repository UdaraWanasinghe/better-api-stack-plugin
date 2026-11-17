# The generic architecture

This is the structure a better-api product converges on, written with `<app>` placeholders. Use it as the default design: each section's heading names the spec section it becomes. Every element is there to prevent a specific tangle; where that tangle isn't obvious, it's named beside the element ("so…"). Drop an element only when its tangle can't occur in this product, and record that in the spec's Decisions table. An element tagged *(if <part>)* goes with an optional part: one the interview asks about, by the name SKILL.md gives it, or the docs site ([§2](#2-monorepo-layout-spec-92)). When a part is out of scope, its tagged elements go, and so does every mention of what it brings anywhere else: billing's allowances, read-only mode and plugin options; audit's activity actions; platform admin's impersonation; the portal's customers. Adapt the names to the domain: `domain/` can take the domain's own name, for example.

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
10. [Host app, example, docs, e2e (spec §9)](#10-host-app-example-docs-e2e-spec-9)

## 1. Principles (spec §9.1)

State these in §9.1, adapted, each pointing to the section of the spec that holds its rule, so no rule is written twice. One test covers them all: **pieces that change together live together, pieces that don't aren't tied, and everything depends on what changes less.**

- **A1. Where things go.** Rules live in `<app>-plugin`, screens in `<app>-ui`, and the wiring in `apps/<app>-app`. The app holds no endpoint besides the API mount, no database call and no business rule ([spec §9.3](#3-dependency-rules-spec-93)).
- **A2. One plugin, modules by domain, in layers.**
  - A module is one resource: its models, its adapter file (its reads and writes), its policies, routes and types, laid out as `PLUGINS.md` says.
  - A module reads only the adapter files of modules in **lower** layers.
  - **Aggregates** compose reads across modules, in route helpers. **Workflows** compose writes across modules, as a route's steps.

  So modules have no cycles, and a low module never asks a high one for derived data ([spec §9.3](#3-dependency-rules-spec-93)).
- **A3. Every operation is declared once, as a policy.** The operation factory (`createOperation`) and its enforcement, the UI's `can()` and the activity actions all read it, and so does the docs site's reference *(if docs site)*. So permissions aren't written in four places, no endpoint has to remember its middleware, and the UI can't disagree with the server ([spec §9.5](#7-plugin-internal-design-spec-95-and-96)).
- **A4. Fixed values live in `./constants`, pure domain logic in `./domain`.** Both import no package and are shared by browser and server, so the two can't drift ([spec §5.0](#4-shared-record-rules-spec-50)).
- **A5. Separate surfaces.** Staff, end-customer *(if portal)*, platform *(if platform admin)* and server operations each have their own policies. Customer responses are projected from each field's declared audience ([spec §4](#5-access-allowances-and-audience-spec-4-and-8)).
- **A6. A building block is reached only where a rule about it lives.** The folder table in [spec §9.3](#3-dependency-rules-spec-93) names the building blocks each folder may reach.
- **A7. Depend on what changes less.** The plugin's folder table orders its folders from `constants/`, which changes least, to the composition root, and the app sits above it all ([spec §9.3](#3-dependency-rules-spec-93)).
- **A8. Derive rather than store.** Store each relationship once, on the child. References point down the layers. So no stored value goes stale, and no background job keeps copies in step ([spec §9.3](#3-dependency-rules-spec-93), [§5.0](#4-shared-record-rules-spec-50)).
- **A9. Explicit, checked composition.** The plugin's `init` verifies what the host must configure, and names the fix when it's wrong. So host config can't drift from the plugin's internals unnoticed ([spec §9.4](#6-server-composition-and-the-host-contract-spec-94)).
- **A10. Compose, don't fork.** A gap in a building block goes upstream, listed as a dependency in spec §13.3 ([building-blocks.md](building-blocks.md) tells a gap from a deliberate scope). The product never carries a workaround copy that rebuilds another library's internals.
- **A11. Secrets live in the vault.** Every credential the product holds is a vault-plugin secret, and a record keeps only its id (`<name>SecretId`), never the value: a vendor's API key, a webhook signing secret, a token for another service. The person who sets one picks a secret of their own, or stores a new one, with vault-ui's secret select; the plugin checks it's theirs when it's chosen and reads it by id from then on, as billing-plugin does with its payment-provider keys ([PLUGINS.md](PLUGINS.md) §8, [DESIGN.md](DESIGN.md) §7). An app-owned secret (owner `null`) holds only what no one enters, such as a value the server generates. The host's own configuration stays in environment variables: `API_SECRET(S)`, the database URL, the mail server. So no credential sits in a record, a form's request or a log, one rotation path covers them all, and users manage theirs in one place.

## 2. Monorepo layout (spec §9.2)

```
<app>/                                  Bun workspaces monorepo, its own git repository
├── …                                   the project files SKILL.md lists
├── apps/
│   └── <app>-app/                      @<scope>/<app>-app: the <framework> host
│       ├── docs/                       the app's own docs: deploy, configure, operate, support
│       ├── src/…                       the API instance (plugins in fold order), the API mount, the typed
│       │                               client, kit screens on routes, layouts, page guards
│       └── scripts/                    migrate, scheduled sweep, seed, bootstrap
├── packages/
│   ├── <app>-plugin/                   @<scope>/<app>-plugin: every rule, model, operation, error code
│   └── <app>-ui/                       @<scope>/<app>-ui: every screen and component of the product
├── examples/
│   └── <app>-ui-example/               standalone app installing both packages from the registry
├── e2e/                                Playwright tests of <app>-ui on the example
├── docs/, docs-examples/, landing/     the docs site (if docs site)
└── scripts/                            the workspace scripts: copied by the skill, wired in by Phase 0
```

- **The docs site** (`docs/`, `docs-examples/`, `landing/`, [§10](#10-host-app-example-docs-e2e-spec-9)) is in the layout only when the user asked for it (SKILL.md's interview says when). Without it, the spec's Decisions table says it's off, so an agent building from `DOCS.md` doesn't add it back, and `DOCS.md` still governs TSDoc and the host app's own docs.
- Versions live in the root `catalog`, referenced as `catalog:`.
- The plugin follows the `zod`, `better-call` and `@better-fetch/fetch` versions better-api pins. The UI takes the UI kits' `zod` from a named `ui` catalog.
- Every package exports a `dev-source` condition, so tests run from source.
- Packages install from a local Verdaccio registry (`http://localhost:4873`): `scripts/local-registry.ts` publishes to it, and `scripts/refresh-local-deps.ts` picks up a republish.

## 3. Dependency rules (spec §9.3)

**Between packages.** Biome's `noRestrictedImports` enforces these, and a dependency-graph check in `validate` fails on any import against the arrows:

| Package | May import | Must not import |
| --- | --- | --- |
| `<app>-plugin` | `@betterapi/core` and the plugins it extends (required peers when the composition always registers them), `zod`, `better-call`, and `@betterapi/client` in `client.ts` | React, any framework, `<app>-ui`, a database adapter, a storage driver, `process.env`, any vendor SDK (vendors reach it as callbacks) |
| The plugin's browser subpaths: `/domain`, `/constants`, `/policies`, `/errors`, `/validators`, `/access`, `/types`, `/client` | What the folder table below allows | Server code, a database adapter, a driver, Node built-ins: they ship to browsers |
| `<app>-ui` | The plugin's browser subpaths, `@betterapi/client`, the UI kits (`@aureusapps/ui-kit`, and each kit the product reuses), TanStack Query, Table and Form | The framework's router, server code, `fetch` outside the typed client |
| `apps/<app>-app` | All of the above, the UI kits, a database adapter, drivers, vendor SDKs | Business rules, database calls outside better-api, endpoints besides the API mount |

**Inside the plugin.** The plugin is laid out as better-api's own plugins are, and `PLUGINS.md` says what each folder holds. The design's words for its parts:
- a **module** is one resource of the domain, such as orders: its models, its file in `adapter/`, its policies, its routes and its types;
- a **layer** is a rank of modules ([below](#3-dependency-rules-spec-93)), and a module reads only the modules in lower layers;
- a **query** is a module's read, and a **command** is a module's write that an operation across modules calls, declared in `policies/` with its permission and its activity action;
- a **workflow** is an operation that writes several modules, through their commands, as a route's steps file, and an **aggregate** is a read across modules, as a route helper.

Every folder has a row, naming what it may import and the building blocks it may reach ([A6](#1-principles-spec-91)). The check fails on any import against these rows, on an adapter file importing a higher layer's, and on any cycle:

| Folder | May import |
| --- | --- |
| `constants` | Nothing |
| `error-codes.ts` | Core's `defineErrorCodes` |
| `domain/` | `constants` |
| `policies/` | `constants`, `domain/` |
| `validators/` | `constants`, `domain/`, `zod`, core's input validators |
| `schema.ts`, `create-schema.ts` | `constants`, core's `defineSchema` |
| `types/` | Anything, type-only |
| `access/` | `constants`, `policies/`, and the access control of the building blocks it extends, each named |
| `adapter/` | Everything above, the **adapter files of lower-layer modules**, and the building blocks its rules involve, each named |
| `utils/` | Everything above but `adapter/`, which it reaches through the ports, and the building blocks it wraps, each named |
| `hooks/`, `database-hooks/` | Everything above |
| `api/` (`create-endpoint.ts`, `create-operation.ts`, `middlewares/`) | Everything above |
| `api/routes/helpers/` | Everything above |
| `api/routes/` | Everything above |
| `client.ts` | `@betterapi/client`, `constants`, `error-codes.ts`, `access/`, and the types (type-only) |
| `plugin.ts`, `init.ts`, `resolve-options.ts`, `activity.ts`, `index.ts` | Everything |
| `suites/`, `test-utils/` | Everything, and the building blocks' test helpers. Only tests import them. |

**Module layers.** List them in the spec, lowest first. To find them:
1. Registers others refer to go at the bottom: tenant settings, catalogs, staff, then customers and the main subject (members, projects, orders…).
2. A module goes above every module it needs to read or validate. An appointment that names a case sits above cases.
3. Entries sit above their parents. A document that can belong to a test sits above tests.
4. Customer-facing reads (a portal) sit near the top, because they compose everything. Messaging that reads portal state sits above it.
5. Modules in one layer don't read each other. If two must, they aren't one layer.

**References point down.** The record that refers is the higher one, so no module validates a record it may not read. Where a link would point up, either a workflow sets it, or it's dropped and derived. Check every operation against the layers: an operation needing a higher layer is an aggregate or a workflow. That's the most common tangle in first drafts.

**Ports.** `utils/` never imports `adapter/`, so the services never depend on the domain's tables. When a service needs an answer only a resource has, it declares a port in `<App>Ports`, and `resolve-options.ts` fills it from that resource's adapter reads. Typical ports:
- tenant settings, such as the time zone;
- staff details, such as a license or qualification a capability depends on;
- customer-viewer resolution: a user's live links and what they may see.

## 4. Shared record rules (spec §5.0)

Write these once, in §5.0. The modules then rely on them.

| Kind | Examples | Lifecycle |
| --- | --- | --- |
| **Entry** | The product's records of events: notes, orders, results, documents | One `lifecycle` field, its transitions in `domain/` and its history written by the adapter: `draft` → `final` → amended *n* times, or `voided`. Domain statuses sit beside it, so entities don't each grow a lifecycle and the vocabulary doesn't drift (void, cancel, archive…). |
| **Register** | Current-state records: customers, subjects, catalogs, cases, appointments, message threads | Updated in place; every update keeps the previous version in the record history. `retired` with a reason, never deleted. |
| **Access record** | Invitations, links that grant access | Granted, then used, revoked or expired. Never deleted. |
| **Message** | One message in a thread | Append-only |

- **How an entry becomes final** is a table per type. Some entries are approved by a special capability; **recorded** entries are final once saved.
- **Discard vs void.** A draft made in error is **discarded** (with the type's `update`). A final entry made in error is **voided** (with the capability if it was approved, else `update`). Two operations, so each has one fixed requirement.
- **Amendments** need a reason and keep the previous version. **Domain transitions** that end an entry (cancel, discontinue, complete) are their own operations. Progress inside a draft is a draft edit.
- **Transitions are idempotent.** Moving a record to the state it already holds succeeds without a write.
- Because registers keep full history and amendments keep the previous version, there's no list of "identifying fields" to protect, and no concurrency special cases.
- **`version`** on every record. A stale write is refused with `RECORD_CHANGED`.
- **People on records are actor snapshots** (`{ userId, memberId?, name, … }`), as they were, so records survive their author leaving.
- **The parent table** lists, per entry type, the parents it may name: the only list. Entries that create new work always have a parent. That's what keeps "read-only allows continuing work" consistent.
- **Derive rather than store.** List what's derived: states shown from other records, end dates, counts, usage.
- **Not records:** upload reservations, read markers, call logs for allowances, the allowance ledger *(if billing)*. They have no lifecycle, history or activity.
- **One constants module** lists every fixed value. A tenant setting exists only where tenants genuinely differ. So no magic number lives in two places, and no option exists that nobody changes.
- **Nothing in the product deletes a record.** Deletion happens only when a tenant's contract ends, by operator procedure after export and notice.

## 5. Access, allowances and audience (spec §4 and §8)

- **The plugin owns the role model across plugins.**
  - One role table grants organization-plugin's, billing-plugin's *(if billing)* and the plugin's own permissions. `init` installs it through `extendOrganizationAccessControl`.
  - *(if billing)* The host passes `billing({ organizationRoles: false })`. The table also defines any seller roles the operator organization needs.
  - Seats count members, never role names.
  - So roles are defined once, not per plugin.
- **A special right is a capability, not a label.** Signing, approving or publishing is one permission plus its conditions (a verified license or qualification, a session that isn't impersonated *(if platform admin)*), checked by one rule, so a qualification isn't recorded twice (a role and a profile flag).
  - A seat that the capability defines counts the members whose roles grant it, so a custom role can't slip past.
  - *(if platform admin)* An impersonated session acts with the member's permissions, minus the special capability.
- *(if portal)* **End customers aren't organization members** when members would see the staff directory or use up seats. They're users linked to a customer record, through an access record.
- *(if portal)* **Audience is declared on each field** in the schema (`staff` or `customer`), and `customerEditable` where customers may edit. So there are no allowlist tables that must agree.
  - Customer responses and types are projected from it.
  - A record reaches the customer when its type shows by default, or when it was shared. Sharing is a `share-<type>` and `unshare-<type>` pair per shareable type, all behind one implementation.
- *(if billing)* **Plans are allowances**, resolved by the entitlements service in `utils/` from the grants billing-plugin lists for the tenant's customer (`list-customer-features`; what billing answers, and what it leaves to the product, is in [building-blocks.md](building-blocks.md)). So there are no feature flags, no plan names in code and no second trial concept:
  - a feature a plan lacks is an allowance of 0;
  - a **floor** (one staff seat, plus any capability seat) keeps a tenant's creator, with no branching on subscription state, so no tenant is ever unable to set up;
  - the trial is billing's own price trial;
  - the operator organization isn't a tenant: it has no allowances, and is the one special case to name.
- *(if billing)* **Access modes** come from the subscription:
  - `full` with a live subscription, `read_only` without;
  - read-only refuses only `start` operations (beginning new work); everything that `continue`s existing work stays allowed;
  - a downgrade never removes anything, and only refuses new additions beyond a limit.
- *(if billing)* **Seats are enforced in one place:** database hooks on organization-plugin's `member` model (create, role change) and on `organizationRole` updates. Never request hooks on another plugin's endpoint paths.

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

- **Order.** The product plugin comes after every plugin whose options its `init` reads or extends. activity comes last.
- **The host contract** is one numbered list in the spec, and it's the whole of it ([A9](#1-principles-spec-91)):
  1. register the plugins in order;
  2. pass `notify`, one callback taking a typed union of notifications;
  3. pass the vendor callbacks;
  4. run `get<App>Migrations()` in the migrate script;
  5. call the server-only `sweep` on a schedule.
- **`init` verifies** order, required plugins and the options it depends on (`dynamicAccessControl`, `organizationRoles: false` *(if billing)*, fail-closed patterns *(if audit)*, `notify`). It throws `APIConfigError` naming the fix.
- **Never pick plugins with a runtime condition.** *(if billing)* Development uses `<app>({ billing: false })` and keeps the same plugins, so the client's types stay exact.

## 7. Plugin internal design (spec §9.5 and §9.6)

The operation catalog goes in spec §9.6; everything else here, the generated test suites included, in §9.5.

**Subpaths:** `.`, and the browser subpaths [§3](#3-dependency-rules-spec-93) lists.

**The policy shape.** Policies are keyed by surface and name:

| Field | Meaning |
| --- | --- |
| `surface` | `staff`, `customer` (or `portal`) *(if portal)*, `platform` *(if platform admin)* or `server` |
| `name` | The endpoint path under its surface |
| `requires` | One fixed requirement:<br>- a list of permissions, all required;<br>- `anyOf`;<br>- `member`;<br>- `self`;<br>- `portal` (a linked customer who owns the record) *(if portal)*;<br>- `session`;<br>- `public`;<br>- `none`.<br>An operation whose requirement depends on a record's state or type is **split** (`discard-` vs `void-`, `share-<type>`), since `can()` and the agreement tests can't answer "update (draft) or approve (final)". |
| `calls` | For a workflow, the commands it runs. The factory **computes** its requirement from the commands' declared permissions, so a workflow never restates other modules' permissions. Queries add no requirement: a handler calls lower-layer queries under its own authority, and data returned from another module is filtered by that data's read permission. |
| `capability` | `true` for an operation that exercises the special capability |
| `effect` *(if billing)* | `read`, `start` (refused in read-only) or `continue` |
| `writes` *(if audit)* | `records` (an action is required), `draft` (no action), `non-records` (no action), `access` (a read that releases data; recorded, fail-closed) |
| `allowance` *(if billing)* | The allowance consumed, and how much. The factory writes it to the ledger in the same transaction. |
| `activity` *(if audit)* | The action for a module operation's own record. Workflows declare none: their commands record their own, so every changed record gets exactly one entry. |

**The factory** (`createOperation`, and `createOperationFn` for an operation whose types depend on the API's options, both in `api/create-operation.ts`, as `PLUGINS.md` §9 says) is the only way to register an operation:
1. it mounts the surface's enforcement;
2. it runs the handler in a transaction;
3. it writes the ledger *(if billing)* and records the action *(if audit)*.

The operation catalog, the activity list and `get-<app>-access` are generated from the policies. So are the **generated test suites**, so no endpoint needs a hand-written copy:
- the security matrix: every operation against another tenant, another customer *(if portal)*, a missing permission, read-only and a used-up allowance *(if billing)*, and, *(if platform admin)*, an impersonated session for the special capability, and an impersonation granted only `<app>:read`, which reaches every operation that reads and is refused every one that writes;
- the lifecycle matrix over every entry type ([spec §5.0](#4-shared-record-rules-spec-50));
- the agreement of `get-<app>-access` with what the endpoints decide, for every role.

**`get-<app>-access`** returns the operations a member may perform right now, and the allowances and the access mode *(if billing)*. The UI's `can(operation)` is a lookup in it, so the UI never re-derives a rule.

**Options** are only what genuinely varies by deployment:
- `basePath` and `rateLimit`, as every better-api plugin has;
- `billing: { projectId } | false` *(if billing)*;
- `notify`;
- the vendor callbacks (each `{ provider, … }` when consent text must name the vendor);
- `schema`.

Everything else is a constant or a tenant setting.

**The plugin's own data on other plugins' models** is added as fields, `input: false`. There are no 1:1 side tables. Seeding and guards are database hooks, in the file of `database-hooks/` whose rule they are, so no tenant is half-made and nothing depends on another plugin's endpoint paths.

**Errors** are one table: condition → status → code. Use generic codes where the rule is generic (`RECORD_FINAL`, `RECORD_NOT_FINAL`, `RECORD_CHANGED`, and `<TENANT>_READ_ONLY` and `PLAN_LIMIT_REACHED` *(if billing)*).

## 8. Files, activity and notifications (spec §9)

- *(if files)* **Files.**
  - the storage service in `utils/` holds the bucket, reservations, presigning, reading objects and the stored-bytes ledger;
  - object keys are `<organizationId>/<objectId>`, and the key is never trusted for authorization;
  - an upload is a reservation, confirmed into a record.

  The bucket's objects are app-owned, so they outlive whoever uploaded them.
- *(if audit)* **Activity.**
  - Every product action is fail-closed (`<app>:*`).
  - Actions are named `<entity>.<past-tense verb>`, declared from policies and commands.
  - Metadata holds field names and statuses, never content or old values. The record history holds versions.
  - Declare the product's own scope types, with `canRead` assembled by the composition root.
  - *(if platform admin)* If tenants must see support's impersonation, `createOperation` records a tenant-scoped `<tenant>.support_accessed` entry the first time an impersonated session reaches a tenant, since admin-plugin's own entries don't reach a tenant's log ([building-blocks.md](building-blocks.md)).
- **Notifications.** One `notify` callback with a typed union. New kinds join the union; there are no new options.

## 9. UI architecture (spec §9)

`<app>-ui` follows `DESIGN.md`, which the spec cites rather than restates: reusing the kits, ui-kit's primitives, the folder per component group and per page, lists, sheets and dialogs, data, links, accessibility and text. The spec adds only what's the product's own:

- **The inventory**, by folder: molecules (fields, selects, badges, including one `RecordStateBadge` for the lifecycle), component groups with their sheets and dialogs, and pages. Each names the kit component it reuses, or the ui-kit primitive it's built on. The kits' components the product renders as they are are listed too, with where they render.
- **The key screens:** the nested composition of the two or three most important screens, as JSX with comments.
- **What a member may do** comes from `useAccess()`, which reads `get-<app>-access`. Hide what can't be used, and explain used-up allowances. The server still refuses on its own.
- **A table layout or a dialog form,** where the product needs one, since `DESIGN.md` defaults to the list layout and to sheets.
- **Mobile and print** requirements, per screen.
- **Labels for organization-ui's `PermissionsSelector`** need a public labels API, which building-blocks.md lists as a [known gap](building-blocks.md#known-gaps). Until it lands, it's an upstream dependency in §13.3, and the product never writes the kit's translation keys.

## 10. Host app, example, docs, e2e (spec §9)

- **Routes.**
  - Tenant pages under `/<tenants>/$slug/...`, so slugs never collide with app routes;
  - *(if portal)* a customer portal under `/portal`;
  - *(if platform admin)* the platform area under `/admin`, guarded by admin-plugin's `has-permission` (anyone else gets a 404);
  - `/onboarding`, the auth routes, and the API mount;
  - *(if platform admin)* `/admin/secrets`, vault-ui's `SecretsPage`, where the admins who choose keys manage the secrets they've stored, guarded like the pages that choose them ([A11](#1-principles-spec-91)). Secrets show only in the admin area, never among a tenant's pages.

  Each page passes its tenant's id to every operation. The session's active organization is never used.
- **Page guards** are for routing only: endpoints refuse on their own.
- **`apps/<app>-app/docs/`:** deployment, configuration (every environment variable), operations (backups, secret rotation, the scheduled sweep, migrations), support (impersonation policy *(if platform admin)*, read-only handling *(if billing)*, closing a tenant), seed and demo data, release checklist.
- **Scripts:**
  - `migrate`: better-api's migrations, activity's indexes *(if audit)*, `get<App>Migrations()`;
  - `scheduled`: the sweeps;
  - `seed`: a demo tenant with an account per role;
  - `bootstrap <email>`: the first platform admin *(if platform admin)*, the operator organization, the billing project *(if billing)*.
- **`examples/<app>-ui-example`:** a standalone app installing the published packages, with a memory adapter and `billing: false` *(if billing)*, a route per page, and a gallery of each component's `*.cases.tsx` states. `e2e/` drives it with Playwright, including keyboard and 320 px checks.
- *(if docs site)* **The docs site:** `landing/` (Fumadocs, on TanStack Start and Vite) renders `docs/`, the MDX for both packages, written to `DOCS.md`. Its pages are grouped into Get started, Concepts, Modules, Components, Pages, Reference (generated from policies, TSDoc and the schema) and Operations. `docs-examples/` compiles and tests every sample and preview the pages include, and a coverage test fails on any undocumented export.
