# The generic architecture

This is the structure a better-api product converges on once its design is untangled, written with `<app>` placeholders. Use it as the default for §5.0 and §9 of the spec. Every element is there to prevent a specific tangle; [untangle-rules.md](untangle-rules.md) says which. Drop an element only when its tangle can't occur in this product, or, for the docs site and the example app, when the user left it out in the interview. Record each drop in the spec's Decisions table. Adapt the names to the domain: `domain/` can take the domain's own name, for example.

## Contents
1. [Principles](#1-principles)
2. [Monorepo layout](#2-monorepo-layout)
3. [Dependency rules](#3-dependency-rules)
4. [Shared record rules (spec §5.0)](#4-shared-record-rules-spec-50)
5. [Access, allowances and audience](#5-access-allowances-and-audience)
6. [Server composition and the host contract](#6-server-composition-and-the-host-contract)
7. [Plugin internal design](#7-plugin-internal-design)
8. [Files, activity and notifications](#8-files-activity-and-notifications)
9. [UI architecture](#9-ui-architecture)
10. [Host app, example, docs, e2e](#10-host-app-example-docs-e2e)

## 1. Principles

State these in §9.1, adapted. One test covers them all: **pieces that change together live together, pieces that don't aren't tied, and everything depends on what changes less.**

- **A1. Where things go.** Rules live in `<app>-plugin`, screens in `<app>-ui`, and the wiring in `apps/<app>-app`. The app holds no endpoint besides the API mount, no database call and no business rule.
- **A2. One plugin, modules by domain, in layers.**
  - Each module owns its routes, tables, queries and commands.
  - A module reads only the queries of modules in **lower** layers.
  - **Aggregates** compose reads across modules. **Workflows** compose writes across modules.
- **A3. Every operation is declared once, as a policy.** The endpoint factory, the enforcement middleware, the UI's `can()`, the activity actions and the docs site's reference, if there is one, all read it.
- **A4. Fixed values live in `./constants`, pure domain logic in `./domain`.** Both are import-free and shared by browser and server, so the two can't drift.
- **A5. Separate surfaces.** Staff, end-customer (portal), platform and server operations each have their own policies. Customer responses are projected from each field's declared audience.
- **A6. A building block is reached only where a rule about it lives.** A table lists, per building block, every folder that touches it.
- **A7. Depend on what changes less.** The order is: constants → domain, policies, history → kernel → modules (layered) → workflows and aggregates → composition root → app.
- **A8. Derive rather than store.** Store each relationship once, on the child. References point down the layers.
- **A9. Explicit, checked composition.** The plugin's `init` verifies what the host must configure, and names the fix when it's wrong.
- **A10. Compose, don't fork.** A gap in a building block goes upstream, listed as a dependency. The product never carries a workaround copy.

## 2. Monorepo layout

```
<app>/                                  Bun workspaces monorepo, its own git repository
├── SPEC.md · TODO.md · BACKLOG.md · CLAUDE.md
├── DOCS.md                             copy of better-api's documentation rules, byte for byte
├── COMPONENTS.md                       copy of ui-kit's component rules, byte for byte
├── apps/
│   └── <app>-app/                      @<scope>/<app>-app: the <framework> host
│       ├── docs/                       the app's own docs: deploy, configure, operate, support
│       ├── src/…                       the API instance (plugins in fold order), the API mount, the typed
│       │                               client, kit screens on routes, layouts, page guards
│       └── scripts/                    migrate, scheduled sweep, seed, bootstrap
├── packages/
│   ├── <app>-plugin/                   @<scope>/<app>-plugin: every rule, model, operation, error code
│   └── <app>-ui/                       @<scope>/<app>-ui: every screen and component of the product
├── examples/                           example app only
│   └── <app>-ui-example/               standalone app installing both packages from the registry
├── docs/                               docs site only: the MDX for both packages, written to DOCS.md
├── docs-examples/                      docs site only: every sample and preview the docs include, compiled and tested
├── landing/                            docs site only: Fumadocs on TanStack Start + Vite, as the other kits'
├── e2e/                                Playwright tests of <app>-ui on the example app, or on the host app without one
└── scripts/                            publish to the local registry, refresh deps, release, test preload
```

- The docs site and the example app are in the tree only if the user chose them in the interview. The Decisions table names whichever was left out.
- Versions live in the root `catalog`, referenced as `catalog:`.
- The plugin follows better-api's own `zod` (3), `better-call` and `@better-fetch/fetch` versions. The UI takes zod 4 from a named `ui` catalog.
- Every package exports a `dev-source` condition, so tests run from source.
- Packages install from the local Verdaccio registry, as better-billing's do.

## 3. Dependency rules

**Between packages.** Biome's `noRestrictedImports` enforces these, and a dependency-graph check in `validate` fails on any import against the arrows:

| Package | May import | Must not import |
| --- | --- | --- |
| `<app>-plugin` | `@betterapi/core` and the plugins it extends (required peers when the composition always registers them), `zod`, `better-call` | React, any framework, `<app>-ui`, a database adapter, a storage driver, `process.env`, any vendor SDK (vendors reach it as callbacks) |
| `<app>-plugin/domain`, `/constants`, `/policies`, `/errors` | Nothing at runtime | Everything: they ship to browsers |
| `<app>-ui` | The plugin's public subpaths, `@betterapi/client`, `@aureusapps/ui-kit`, TanStack Query, Table and Form | The framework's router, server code, `fetch` outside the typed client |
| `apps/<app>-app` | All of the above, the UI kits, a database adapter, drivers, vendor SDKs | Business rules, database calls outside better-api, endpoints besides the API mount |

**Inside the plugin.** Every folder has a row, and the check rejects cycles:

| Folder | Holds | May import |
| --- | --- | --- |
| `constants/` | Every fixed value and list | Nothing |
| `domain/`, `policies/` | Pure domain logic; every operation's policy, plus every command's permission and action | `constants/` |
| `history/` | The lifecycle and the record history | `constants/` |
| `kernel/` | `createOperation`, enforcement for every surface, the role table and special-capability rules, entitlements and the allowance ledger, the storage service (if files), access evaluation, the activity recorder, the record-number service, the **ports** | Everything above, and its building blocks |
| `modules/<m>/` | Schema, routes, queries, commands, adapter, database hooks, endpoint types | Everything above, the **queries of lower-layer modules**, its own building blocks |
| `workflows/<w>/` | Writes across modules, or writes that need a higher layer's data | Everything above `modules/`, and modules' commands and queries |
| `aggregates/<a>/` | Reads across modules | Everything above `modules/`, and modules' queries |
| `plugin.ts`, `init.ts` | The composition root | Everything |

**Module layers.** List them in the spec, lowest first. To find them:
1. Registers others refer to go at the bottom: tenant settings, catalogs, staff, then customers and the main subject (members, projects, orders…).
2. A module goes above every module it needs to read or validate. An appointment that names a case sits above cases.
3. Entries sit above their parents. A document that can belong to a test sits above tests.
4. Customer-facing reads (a portal) sit near the top, because they compose everything. Messaging that reads portal state sits above it.
5. Modules in one layer don't read each other. If two must, they aren't one layer.

**References point down.** The record that refers is the higher one. Where a link would point up, either a workflow sets it, or it's dropped and derived. Check every operation against the layers: an operation needing a higher layer is an aggregate or a workflow. That's the most common tangle in first drafts.

**Ports.** The kernel never imports a module. When it needs an answer only a module has, it declares a port, and the composition root fills it from that module's queries. Typical ports:
- tenant settings, such as the time zone;
- staff details, such as a licence or qualification a capability depends on;
- customer-viewer resolution: a user's live links and what they may see.

## 4. Shared record rules (spec §5.0)

Write these once, in §5.0. The modules then rely on them.

| Kind | Examples | Lifecycle |
| --- | --- | --- |
| **Entry** | The product's records of events: notes, orders, results, documents | One `lifecycle` field owned by `history/`: `draft` → `final` → amended *n* times, or `voided` |
| **Register** | Current-state records: customers, subjects, catalogs, cases, appointments, message threads | Updated in place; every update keeps the previous version in the record history. `retired` with a reason, never deleted. |
| **Access record** | Invitations, links that grant access | Granted, then used, revoked or expired. Never deleted. |
| **Message** | One message in a thread | Append-only |

- **How an entry becomes final** is a table per type. Some entries are approved by a special capability; **recorded** entries are final once saved.
- **Discard vs void.** A draft made in error is **discarded** (with the type's `update`). A final entry made in error is **voided** (with the capability if it was approved, else `update`). Two operations, so each has one fixed requirement.
- **Amendments** need a reason and keep the previous version. **Domain transitions** that end an entry (cancel, discontinue, complete) are their own operations. Progress inside a draft is a draft edit.
- **Transitions are idempotent.** Moving a record to the state it already holds succeeds without a write.
- **`version`** on every record. A stale write is refused with `RECORD_CHANGED`.
- **People on records are actor snapshots** (`{ userId, memberId?, name, … }`), as they were, so records survive their author leaving.
- **The parent table** lists, per entry type, the parents it may name: the only list. Entries that create new work always have a parent. That's what keeps "read-only allows continuing work" consistent.
- **Derive rather than store.** List what's derived: states shown from other records, end dates, counts, usage.
- **Not records:** upload reservations, read markers, call logs for allowances, the allowance ledger. They have no lifecycle, history or activity.
- **One constants module** lists every fixed value. A tenant setting exists only where tenants genuinely differ.
- **Nothing in the product deletes a record.** Deletion happens only when a tenant's contract ends, by operator procedure after export and notice.

## 5. Access, allowances and audience

- **The plugin owns the role model across plugins.**
  - One role table grants organization-plugin's, billing-plugin's and the plugin's own permissions. `init` installs it through `extendOrganizationAccessControl`.
  - The host passes `billing({ organizationRoles: false })`. The table also defines any seller roles the operator organization needs.
  - Seats count members, never role names.
- **A special right is a capability, not a label.** Signing, approving or publishing is one permission plus its conditions (a verified licence or qualification, a session that isn't impersonated), checked by one rule.
  - A seat that the capability defines counts the members whose roles grant it, so a custom role can't slip past.
  - An impersonated session acts with the member's permissions, minus the special capability.
- **End customers aren't organization members** when members would see the staff directory or use up seats. They're users linked to a customer record, through an access record.
- **Audience is declared on each field** in the schema (`staff` or `customer`), and `customerEditable` where customers may edit.
  - Customer responses and types are projected from it.
  - A record reaches the customer when its type shows by default, or when it was shared. Sharing is a `share-<type>` and `unshare-<type>` pair per shareable type, all behind one implementation.
- **The server returns codes and numbers; the UI words them.**
- **Plans are allowances**, resolved by the kernel from the grants billing-plugin answers for a customer (`list-customer-features`, unmerged; billing decides no access and combines no limits):
  - a feature a plan lacks is an allowance of 0;
  - a **floor** (one staff seat, plus any capability seat) keeps a tenant's creator, with no branching on subscription state;
  - the trial is billing's own price trial;
  - the operator organization isn't a tenant: it has no allowances, and is the one special case to name.
- **Access modes** come from the subscription:
  - `full` with a live subscription, `read_only` without;
  - read-only refuses only `start` operations (beginning new work); everything that `continue`s existing work stays allowed;
  - a downgrade never removes anything, and only refuses new additions beyond a limit.
- **Seats are enforced in one place:** database hooks on organization-plugin's `member` model (create, role change) and on `organizationRole` updates. Never request hooks on another plugin's endpoint paths.
- **The plugin's own data on other plugins' models** is added as fields, `input: false`. There are no 1:1 side tables. Seeding and guards are database hooks in the module whose rule they are.

## 6. Server composition and the host contract

Sketch the host's API instance in the spec, in fold order:

```ts
export const api = betterAPI({
  appName: "<App>",
  database: createDatabase(),           // transactions on: <app> writes are fail-closed
  plugins: [
    auth({ emailAndPassword: { enabled: true }, emailVerification: { sendVerificationEmail } }),
    admin({ adminUserIds, impersonationSessionDuration: 60 * 60 }),
    organization({ dynamicAccessControl: { enabled: true }, sendInvitationEmail }),
    vault(),                            // billing keeps provider keys here
    storage({ driver }),                // if the product stores files
    billing({ providers: [provider], organizationRoles: false }),
    <app>({ billing: { projectId }, notify, /* vendor callbacks */ }),
    activity({ failClosed: <APP>_FAIL_CLOSED }),   // ["<app>:*"]
  ],
});
```

- **Order.** The product plugin comes after every plugin whose options its `init` reads or extends. activity comes last.
- **The host contract** is one numbered list in the spec, and it's the whole of it:
  1. register the plugins in order;
  2. pass `notify`, one callback taking a typed union of notifications;
  3. pass the vendor callbacks;
  4. run `get<App>Migrations()` in the migrate script;
  5. call the server-only `sweep` on a schedule.
- **`init` verifies** order, required plugins and the options it depends on (`dynamicAccessControl`, `organizationRoles: false`, fail-closed patterns, `notify`). It throws `APIConfigError` naming the fix.
- **Never pick plugins with a runtime condition.** Development uses `<app>({ billing: false })` and keeps the same plugins, so the client's types stay exact.

## 7. Plugin internal design

**Subpaths:**
- `.`
- `./client` (`<app>ClientPlugin`)
- `./policies`
- `./domain`
- `./constants`
- `./errors` (`<APP>_ERROR_CODES`)
- `./validators`

**The policy shape.** Policies are keyed by surface and name:

| Field | Meaning |
| --- | --- |
| `surface` | `staff`, `customer` (or `portal`), `platform` or `server` |
| `name` | The endpoint path under its surface |
| `requires` | One fixed requirement:<br>- a list of permissions, all required;<br>- `anyOf`;<br>- `member`;<br>- `self`;<br>- `portal` (a linked customer who owns the record);<br>- `session`;<br>- `public`;<br>- `none`.<br>An operation whose requirement depends on a record's state or type is **split**. |
| `calls` | For a workflow, the commands it runs. The factory **computes** its requirement from the commands' declared permissions. Queries add no requirement: a handler calls lower-layer queries under its own authority, and data returned from another module is filtered by that data's read permission. |
| `capability` | `true` for an operation that exercises the special capability |
| `effect` | `read`, `start` (refused in read-only) or `continue` |
| `writes` | `records` (an action is required), `draft` (no action), `non-records` (no action), `access` (a read that releases data; recorded, fail-closed) |
| `allowance` | The allowance consumed, and how much. The factory writes it to the ledger in the same transaction. |
| `activity` | The action for a module operation's own record. Workflows declare none: their commands record their own, so every changed record gets exactly one entry. |

**The factory** (`createOperation`) is the only way to register an operation:
1. it mounts the surface's enforcement;
2. it runs the handler in a transaction;
3. it writes the ledger and records the action.

The operation catalog, the activity list and `get-<app>-access` are generated from the policies.

**`get-<app>-access`** returns the operations a member may perform right now, the allowances and the access mode. The UI's `can(operation)` is a lookup in it, so the UI never re-derives a rule.

**Options** are only what genuinely varies by deployment:
- `billing: { projectId } | false`;
- `notify`;
- the vendor callbacks (each `{ provider, … }` when consent text must name the vendor);
- `schema`.

Everything else is a constant or a tenant setting.

**Errors** are one table: condition → status → code. Use generic codes where the rule is generic (`RECORD_FINAL`, `RECORD_NOT_FINAL`, `RECORD_CHANGED`, `<TENANT>_READ_ONLY`, `PLAN_LIMIT_REACHED`).

## 8. Files, activity and notifications

- **Files.** If the product stores files:
  - the kernel's storage service holds the bucket, reservations, presigning, reading objects and the stored-bytes ledger;
  - object keys are `<organizationId>/<objectId>`, and the key is never trusted for authorization;
  - an upload is a reservation, confirmed into a record.

  Check storage-plugin for app-owned objects and a server-side API (put, get, head, delete, presign). If they're missing, they're a Phase 0 upstream prerequisite, with no interim workaround.
- **Activity.**
  - Every product action is fail-closed (`<app>:*`).
  - Actions are named `<entity>.<past-tense verb>`, declared from policies and commands.
  - Metadata holds field names and statuses, never content or old values. The record history holds versions.
  - Declare the product's own scope types, with `canRead` assembled by the composition root.
  - If tenants must see support's impersonation, the kernel records a tenant-scoped `<tenant>.support_accessed` entry the first time an impersonated session reaches a tenant. admin-plugin's own entries aren't tenant-scoped.
- **Notifications.** One `notify` callback with a typed union. New kinds join the union; there are no new options.

## 9. UI architecture

- **The kit rules.** `<app>-ui` follows `COMPONENTS.md`:
  - it composes ui-kit's core;
  - components are compound parts with a default assembly, and a part that does the work stands alone;
  - pages wrap core `PageLayout`;
  - WCAG 2.2 AA;
  - a `<app>` translation namespace.
- **Group components by module, mirroring the plugin.** Show the nested composition of the two or three most important screens in the spec, as JSX with comments.
- **The inventory:** molecules (fields, selects, badges, including one `RecordStateBadge` for the lifecycle), organisms, and pages.
- **Data** goes through the typed client only. Prefetchable query keys come from hooks.
- **What a member may do** comes from `useAccess()`, which reads `get-<app>-access`. Hide what can't be used, and explain used-up allowances. The server still refuses on its own.
- **Words.** Errors, warnings and codes are worded from translations, saying what to do.
- **No router import.** Links come from the host as props.
- **Labels for organization-ui's `PermissionsSelector`** go through its public API, never by writing its translation keys. If the API is missing, it's a dependency.
- **Mobile and print** requirements are stated per screen.

## 10. Host app, example, docs, e2e

- **Routes.**
  - Tenant pages under `/<tenants>/$slug/...`, so slugs never collide with app routes;
  - a customer portal under `/portal`;
  - the platform area under `/admin`, guarded by admin-plugin's `has-permission` (anyone else gets a 404);
  - `/onboarding`, the auth routes, and the API mount.

  Each page passes its tenant's id to every operation. The session's active organization is never used.
- **Page guards** are for routing only: endpoints refuse on their own.
- **`apps/<app>-app/docs/`:** deployment, configuration (every environment variable), operations (backups, secret rotation, the scheduled sweep, migrations), support (impersonation policy, read-only handling, closing a tenant), seed and demo data, release checklist.
- **Scripts:**
  - `migrate`: better-api's migrations, activity's indexes, `get<App>Migrations()`;
  - `scheduled`: the sweeps;
  - `seed`: a demo tenant with an account per role;
  - `bootstrap <email>`: the first platform admin, the operator organization, the billing project.
- **`examples/<app>-ui-example`** (example app only): a standalone app installing the published packages, with a memory adapter and `billing: false`, a route per page, and a gallery of each component's `*.cases.tsx` states.
- **`e2e/`:** Playwright, including keyboard and 320 px checks. It drives the example app, or, without one, the host app on the seed's demo tenant.
- **`landing/` and `docs/`** (docs site only): pages grouped into Get started, Concepts, Modules, Components, Pages, Reference (generated from policies, TSDoc and the schema) and Operations. A coverage test fails on any undocumented export.
