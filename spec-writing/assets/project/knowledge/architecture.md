# Architecture

How the code is shaped: the layers, where a piece goes, the direction of imports, the plugin's design and the packages' entries. Read it before a new file, folder, module or package, or a new dependency between pieces. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and `<App>` the same name in PascalCase, as `SPEC.md`'s header gives them.

SPEC §9 holds this product's own shape: its layout (§9.2), its import tables and module layers (§9.3), its composition (§9.4) and its plugin's design (§9.5). This file says how the pieces fit in every product on the stack; where the two differ, the spec holds. [code-standard.md](code-standard.md) says how each file is written.

## Layers

| Layer | Path | Owns |
| --- | --- | --- |
| Building blocks | `@betterapi/*`, the plugins, the UI kits | Sign-in, organizations and roles, billing, secrets, storage, activity; ui-kit's primitives and the kits' ready-made screens. Reused, never copied |
| Constants and domain | `packages/<app>-plugin/src/constants.ts`, `src/domain/` | Every fixed value, and the pure domain logic: the state machines that hold each lifecycle ([state-machines.md](state-machines.md)), what a status means. They import no package but `xstate`, in `domain/`, and the browser and the server share them |
| Plugin | `packages/<app>-plugin` | Every rule, model, operation, policy and error code. The only code that reads or writes the product's records |
| UI | `packages/<app>-ui` | Every screen and component of the product, reading the plugin through the typed client |
| Host app | `apps/<app>-app` | The wiring: the API instance, composed in one function, and its mount, the database adapter, drivers, vendor SDKs, routes, layouts, page guards, the theme and skin it wears, the landing page when the spec has one, its scripts (migrate, scheduled, seed, bootstrap), and its e2e mode: the same composition over memory and fakes, seeded, which its `dev:e2e` script serves. No business rule, no database call outside better-api, no endpoint besides the mount |
| Browser tests | `e2e/` | The Playwright tests, which start the host app in its e2e mode and drive it |
| Example app, when the spec has one | `examples/<app>-ui-example` | A showcase in the workspace, depending on both packages as `workspace:*`, with a route per page and a gallery of component states. The browser tests never drive it |
| Docs site, when the spec has one | `docs/`, `docs-examples/`, `landing/` | The pages, and the samples and previews they include |
| Workspace scripts | `scripts/` | Publishing to the local registry and refreshing local packages |

Imports go downward only: building blocks, constants and domain, the plugin, the UI, the host app. The UI imports only the plugin's browser subpaths, never its server entry. Nothing imports the host app, the example app or e2e, except that `e2e/` imports the host app's `src/e2e/seeded-accounts.ts`, which imports nothing. SPEC §9.3's package table is the exact rule, and Biome's `noRestrictedImports` and `deps:check` both enforce it.

## Where a piece goes

| A piece that | Goes in |
| --- | --- |
| Decides whether something is allowed, valid or what it becomes | The plugin. [Its layout](#the-layout) names the folder: a policy, a validator, `domain/`, an adapter command |
| Is a fixed value, or pure logic, that the browser needs too | `constants.ts` or `domain/`, reached through the plugin's browser subpaths |
| Says what a record allows in each of its states | Its machine, `domain/<resource>-machine.ts` ([state-machines.md](state-machines.md)) |
| Reads or writes one module's records | The module's file in the plugin's `adapter/` |
| Reads across modules, or writes across them | A composed read in `api/routes/helpers/`, or a workflow in a route's steps file, calling each module's commands |
| Is a service several operations share | A file in the plugin's `utils/`, reaching the records through ports |
| Is a screen or a component | The UI package, in the folder [ui-writing.md](ui-writing.md) §3 names |
| Is a section, a word or a visual of the landing page | The host app's `src/landing/`, as [landing-page.md](landing-page.md) §6 says. It shows the UI package's components, and never changes them |
| Is the UI's logic that isn't JSX, or a hook other components call | The UI package's `src/lib`, or `src/hooks` |
| Varies by deployment: an environment variable, a driver, a vendor SDK, a schedule | The host app, handed to the plugin as an option or a callback |
| Is missing from a building block | Upstream, as one of SPEC §13.3's dependencies, never a copy here |
| Is missing from the design, and needs the user to decide it | `BACKLOG.md` |

## Inside the plugin

`<app>-plugin` is a better-api plugin, written to [plugin-writing.md](plugin-writing.md), and the `plugin-writing` skill applies those rules. This section is what the product's design adds to them: modules in layers, policies, `createOperation`, pure domain logic, ports and the generated suites. Where the two differ, this section holds, and SPEC §9 holds over both. The examples use a product named `shop`, whose plugin is `shopPlugin`, with an `Order` record; `<APP>` is the product's name in SCREAMING_SNAKE_CASE.

### The layout

The plugin's layout is plugin-writing.md §2's, with the product's own folders, the files that have grown into folders, and the options' resolver at the root:

```
src/
├── index.ts, plugin.ts, client.ts, init.ts    as plugin-writing.md §2 says
├── resolve-options.ts     resolveShopOptions: the defaults, applied once, and the ports
├── constants.ts           every fixed value; a constants/ folder once it grows
├── error-codes.ts         SHOP_ERROR_CODES
├── schema.ts              the models, a constant per feature
├── create-schema.ts       createSchema: the models merged with the app's schema option
├── activity.ts            SHOP_ACTIVITY, when the spec has audit
├── domain/                pure domain logic, with a <resource>-machine.ts per lifecycle
├── policies/              every operation's policy, a file per resource
├── access/                the statements, the role table, hasPermission
├── record-activity.ts     recordShopActivity, the activity wrapper, when the spec has audit
├── adapter/               getShopAdapter, a file per resource
├── database-hooks/        a file per rule a hook enforces
├── hooks/                 request-scoped accessors: useShopAdapter, useShopEndpointContext
├── api/
│   ├── create-endpoint.ts   createShopEndpoint
│   ├── create-operation.ts  createOperation
│   ├── middlewares/         the session middleware of each surface
│   └── routes/
│       ├── index.ts         createEndpoints
│       ├── <surface>/       <entity>-<action>.ts, one endpoint per file
│       └── helpers/         <route-file>-steps.ts, and reads several routes share
├── validators/            a builder per route file that takes a body
├── types/                 options, context, plugin, adapter, a file per resource and per resource's endpoints
├── utils/                 asserts, guards, parsers, session, the services
├── suites/                the generated suites (SPEC §9.5)
└── test-utils/            getShopTestInstance, refused
```

A module, one resource in its layers, is spread across the layout by kind: its models in `schema.ts`, its reads and writes in `adapter/<resource>.ts`, its policies in `policies/<resource>.ts`, its routes as `api/routes/<surface>/<entity>-*.ts`, and its types in `types/<resource>.ts` and `types/<resource>-endpoints.ts`. Every file is named for its resource, so one module's files sort together in each folder. Where SPEC §9.2 names a folder differently, such as `domain/` after the domain, the spec's name holds.

The design's other pieces each have one home:

| The spec's | Lives in |
| --- | --- |
| A write across modules (a workflow) | A route's steps, `api/routes/helpers/<route-file>-steps.ts`, calling each resource's commands |
| A read across modules (a composed read) | A helper in `api/routes/helpers/`, reading each resource's adapter |
| `createOperation` and its enforcement | `api/create-operation.ts` ([Operations](#operations)) |
| A service the operations share, such as storage or the allowance ledger | A file in `utils/` named for it: `storage.ts`, `entitlements.ts`, `notify.ts` |
| A port | `<App>Ports` in `types/options.ts`, filled in `resolve-options.ts` |
| The activity wrapper (plugin-writing.md §7) | `record-activity.ts` at the root, not `utils/`: the commands in `adapter/` call it, and `adapter/` imports no `utils/` |
| A lifecycle | Its state machine in `domain/<resource>-machine.ts`, asked by the operations and the screens ([state-machines.md](state-machines.md)); its record history written by the adapter |

### Imports

Every import in the plugin passes two checks, and `deps:check` fails on either and on any cycle:

1. **Folder order.** The folders run from `constants`, which changes least, up to the composition root (`plugin.ts`, `init.ts`, `resolve-options.ts`, `activity.ts`, `index.ts`), which alone imports everything. A folder imports only what its row in SPEC §9.3's folder table allows, and reaches a building block only where that row names it.
2. **Module layers.** A module reads only the modules in lower layers, as SPEC §9.3 ranks them. A reference points down: the record that holds it is the higher one. An operation that needs a higher layer is a composed read or a workflow.

Any folder may also `import type` from `types/`: a type-only import is erased from the build, so the cycle check ignores it.

`utils/` never imports `adapter/`. A service that needs an answer only a module has declares a port, a function in `<App>Ports`, and `resolve-options.ts` fills it from that module's adapter reads. So the services never depend on the domain's tables.

### Options and startup

- **`<App>Options`** holds only what varies by deployment (SPEC §9.5): `basePath`, `schema`, `rateLimit`, the product's callbacks (`notify`, the vendor callbacks), and the building blocks' settings it needs.
- **`resolve<App>Options`**, in `resolve-options.ts`, applies the defaults as plugin-writing.md §4 says, and fills the ports.
- **`init` checks the composition** SPEC §9.4 lists: the plugins the product needs are registered, in order, with the options it depends on.
- **`init` installs the role table** through organization-plugin's `extendOrganizationAccessControl`:

  ```ts
  /** The plugins the shop needs, as the API's options hold them. */
  type ShopAPIOptions = {
    plugins: [OrganizationPlugin<OrganizationOptions>];
  };

  /** The startup context once `ensureShopPlugins` has checked it. */
  type ShopInitContext = Pick<APIContext<ShopAPIOptions>, "getPlugin">;

  /**
   * Refuses an API without the plugins the shop needs.
   *
   * @throws {APIConfigError} When the organization plugin isn't registered.
   */
  function ensureShopPlugins(
    ctx: Pick<APIContext, "getPlugin">,
  ): asserts ctx is ShopInitContext {
    if (!ctx.getPlugin("organization")) {
      throw new APIConfigError(
        "Add `organization()` to your `plugins` array before `shop()`.",
      );
    }
  }

  /**
   * Adds the shop's resources and each role's grants of them to the
   * organization plugin, once every plugin is built.
   */
  function addShopAccessControl(ctx: ShopInitContext): void {
    const { options } = ctx.getPlugin("organization");
    extendOrganizationAccessControl(options, {
      statements: shopStatements,
      roles: SHOP_ROLE_TABLE,
    });
  }

  export const createInit = () => async (ctx: APIContext) => {
    ensureShopPlugins(ctx);
    addShopAccessControl(ctx);
  };
  ```

  - **`getPlugin` needs no cast.** It answers a plugin with the type the context's options give it, so a context typed with `ShopAPIOptions` answers the organization plugin, never `null`, with its resolved options. `init` is handed a bare `APIContext`, which the composition check narrows, so a step that runs before the check doesn't compile. Another plugin the product needs joins the `plugins` tuple and the check together.
  - The organization plugin reads its access controller and roles on each request, so the grants apply to its own endpoints (`hasPermission`, role assignment, dynamic roles) as well as the product's.
  - The statements are declared even when the app grants them through roles of its own, so its static or dynamic roles can still grant them.
  - A grant that names a resource or an action no statement declares throws `APIConfigError` at startup.
  - The organization plugin's types don't see the extension. To check the product's resources with types, the app passes the same statements to its own `createAccessControl`.
  - Platform roles go in the same way, through admin-plugin's `extendAdminAccessControl`, when the spec has platform admin.
- **Generic rules have generic codes** in `<APP>_ERROR_CODES`, as SPEC §9.5's error table lists them.

### Policies and access

- **`policies/<resource>.ts`** holds one resource's policies and commands, in SPEC §9.5's shape, which lists every field a policy has. Each policy is keyed by surface and name. `policies/index.ts` spreads them into `POLICIES` and exports `getPolicy(surface, name)`. The activity actions are in `policies/actions.ts`, and `activity.ts` declares them.
- **A command** is one resource's write that an operation across resources calls. It's declared in `policies/` with its permission and its activity action, implemented in the resource's file in `adapter/`, and records its action through `record-activity.ts` when it runs, inside the operation's transaction. The operation's policy lists its commands in `calls`, and `createOperation` computes its requirement from theirs. A **query** is one resource's read, in the same file, and needs no declaration.
- **`get-<app>-access`** is generated from the policies, as the operation catalog is. It answers the operations the caller may perform right now, with the allowances and the access mode when the spec has billing. The UI's `can(operation)` reads it, so the UI never works a rule out again.
- **`access/`** holds plugin-writing.md §8's files, and the role table `init` installs.

### Data

- **`adapter/index.ts`** exports `get<App>Adapter(context)`, with a part per resource: `getShopAdapter(ctx).orders.findOrderById(orderId)`. A resource's file reads only the resources in layers below its own.
- **`database-hooks/<rule>.ts`** holds the hooks that enforce one rule, such as a seat count on organization's `member` model, joined by `database-hooks/index.ts`.
- **A secret is a vault id** (SPEC §9.1). A field that holds a credential is `<name>SecretId`, a string naming a vault-plugin secret, never the value, and the validator takes the id. Only the resource's adapter file calls vault-plugin's `createVaultSecrets`:
  - **When a secret is chosen,** on create or on an update that names another, it checks the secret is the caller's with `revealSecret({ owner: userId, secretId })`. Vault's `SECRET_NOT_FOUND` becomes the plugin's own code, such as `SHOP_SECRET_NOT_FOUND`, which the UI words.
  - **When it's used,** it reads the value with `revealSecretById({ secretId })`, whoever owns it, answering a missing one with the same code.
  - **The value never leaves the server:** no response, log, error or activity metadata carries it. The id may be returned, so an edit form starts on it.
  - **The plugin never creates, changes or deletes the user's secret.** Pointing a record at another secret is an ordinary update of that record, recorded as one, not an operation of its own.

### Operations

- **`api/create-operation.ts`** exports **`createOperation(policy, { description, input, response, handler, activity, method })`**, built on `createShopEndpoint`, the only way an operation is made. `input` is the endpoint's validator. `response` names the model the answer holds, `{ model: "order", key: "order" }`, with `shape: "page"` for a list's. `activity`, when the spec has audit, maps the result to the entry of the policy's action. It:
  1. takes the path from the policy's surface and name, and the method from the policy's `effect`: a `read` is GET, with its input as the query, and any other is POST, with its input as the body. `method: "POST"` sends a read as a POST;
  2. mounts the surface's session middleware and enforces the policy's requirement, its effect and its allowance;
  3. runs the handler inside `runWithTransaction(ctx.context.adapter, …)`;
  4. writes the allowance ledger and records the operation's activity entry in that transaction, when the spec has billing or audit;
  5. builds the OpenAPI metadata from `description`, the policy's endpoint key and `response`.

  So a route checks no permission its policy declares, opens no transaction and never calls `recordActivity` itself. An operation that writes several resources declares no activity action of its own: each command it calls records its own, so every changed record gets exactly one entry.
- **After the commit.** The handler runs inside the transaction, so it never sends anything directly. `utils/notify.ts` queues each notification with core's `queueAfterTransactionHook` (`@betterapi/core/context`), which runs it once the transaction commits and drops it on a rollback, so a handler just calls it. Anything else that must wait for the commit, such as a cookie, is queued the same way. A queued hook that throws is logged and doesn't fail the request.
- **Values or functions.** An operation's `input` and `response` are values, or functions of the API's options, `(apiOptions) => …`, when they're built from the API's models. `createOperation` passes `input` on as the endpoint's `body` or `query` and reads `response` as it builds `metadata.openapi`, so each API calls them once, as it starts (plugin-writing.md §10).
- **`Options`.** An operation whose input or response depends on the API's options takes the type parameter plugin-writing.md §10 describes, declares its handler's return type with it, and passes `<Options>` to its parsers. Any other operation has none.
- **Impersonation scopes.** An operation that only reads but is sent as a POST, such as one that hands out a presigned download link, passes `method: "POST"`. Its policy's `effect` stays `read`, so `createOperation` gives the endpoint `impersonationScopesFor("shop", "read")` in its metadata, and the route declares no scopes itself.
- **Route files** sit in their surface's folder, `api/routes/<surface>/<entity>-<action>.ts`, when there's more than one surface, and the endpoint key starts with the surface: `staffCancelOrder`. Its types are named from the key less its surface: `CancelOrderInput` and `CancelOrderResponse`.
- **A route's shape:**

  ```ts
  /**
   * POST `/shop/staff/cancel-order`
   *
   * Cancels an order that hasn't shipped. An order already canceled is
   * answered as it is, without a write.
   */
  export const staffCancelOrder = <
    PluginOptions extends ShopOptions,
    Options extends APIOptions = APIOptions,
  >() =>
    createOperation(getPolicy("staff", "cancel-order"), {
      description: "Cancels an order that hasn't shipped.",
      input: (apiOptions) =>
        buildCancelOrderValidator<Options, PluginOptions>(
          getResolvedDBSchema(apiOptions),
        ),
      response: { model: "order", key: "order" },
      handler: async ({
        input,
        ctx,
      }): Promise<OrderResult<InferOrderOutput<Options>>> => {
        const { orders } = getShopAdapter(ctx);
        const order = requireFound({
          record: await orders.findOrderById(input.orderId),
          error: SHOP_ERROR_CODES.ORDER_NOT_FOUND,
        });
        const isDoneAlready = requireOrderStep(order, { type: "cancel-order" });
        const canceled = isDoneAlready ? order : await orders.cancelOrder(order);
        return {
          order: parseOrderOutput<Options>(ctx.context.options, canceled),
        };
      },
      activity: ({ order }) => ({
        target: { id: order.id, label: order.number },
      }),
    });
  ```

  Its doc comment doesn't repeat the permission: the policy holds it. It's a function, of the resolved options when it reads them, `(shopOptions) => createOperation(…)`, and of none here. A route that needs neither the resolved options nor `Options` exports the endpoint itself. `createEndpoints` calls each function, `staffCancelOrder: staffCancelOrder<PluginOptions, Options>()`, so every value it returns is an endpoint.
- **A write across resources** is a steps file calling each resource's commands. Otherwise a route writes one resource at most.

### Tests

The plugin's test instance is `get<App>TestInstance()`, served as `./testing`, and the generated suites are in `src/suites/` ([testing.md](testing.md) §4). A new operation adds its sample input to its resource's file in `suites/operations/`, not a copy of what the suites check.

### Adding an operation

plugin-writing.md §15, with the product's steps:

1. **Its policy**, in `policies/<resource>.ts`. A new activity action goes in `policies/actions.ts`.
2. **Its validator**, in `validators/<route-file>.ts`, when it takes a body.
3. **Its route**, in `api/routes/<surface>/<entity>-<action>.ts`, built by `createOperation`, with an `Options` type parameter when its input or response depends on the API's options.
4. **Its types**, in `types/<resource>-endpoints.ts`.
5. **Its endpoint key**, in `createEndpoints`, and in `client.ts`'s `pathMethods` when its call doesn't say its method.
6. **Its permission**, when it needs a new one: the statement in `access/statement.ts`, and the roles that grant it in the role table.
7. **Its sample input**, in `suites/operations/<resource>.ts`.
8. **Its error codes**, in `error-codes.ts`, when it refuses with a new one.
9. **Its words**: the route's doc comment, its `description` and the TSDoc of its types, to [docs-writing.md](docs-writing.md) §4.

### Before the plugin ships

On top of plugin-writing.md §16:

- [ ] **Policy first.** The operation has a policy, and its route checks no permission the policy declares, opens no transaction and records no activity ([Operations](#operations)).
- [ ] **Placed.** Each file is in the folder [The layout](#the-layout) names, and its imports pass both [checks](#imports): no route or service reads a table, and `utils/` imports no `adapter/`.
- [ ] **Secrets.** A credential is a `<name>SecretId`, checked as the caller's when it's chosen and read by id, and its value is in no response, log, error or activity entry ([Data](#data)).
- [ ] **Suites.** The operation has its sample input in `suites/operations/<resource>.ts` ([Tests](#tests)).

## Inside the UI package

| Folder | Owns |
| --- | --- |
| `src/lib` | React-free logic: the query keys, the reads-again table, what a status shows, and the machine of a flow that runs by itself ([state-machines.md](state-machines.md) §4). Tested without rendering |
| `src/hooks` | A hook per endpoint family, and the hooks components share. Exported |
| `src/components/shared/` | Code several component folders share. It imports no component folder |
| `src/components/<folder>/` | A component group, a page, or a component that stands alone, a folder each |
| `src/providers/` | `<App>Provider`, rendered inside the kits' providers |
| `src/locales/` | Every word the package shows, in its own namespace: a folder per language, with a file per component folder |

Imports go downward: `lib`, `hooks`, `components/shared/`, the component folders. A component folder imports another only to render it, as a page renders its group. Logic or a hook only one component uses lives in its folder, unexported. A component composes only the levels below its own, from ui-kit's atoms to the kits' organisms ([ui-writing.md](ui-writing.md)'s introduction). The UI imports no router and calls no `fetch`: links go through core `PageLink`, and requests through the typed client.

## Package entries

- **The plugin:** `.` for the server, and the browser subpaths `/client`, `/types`, `/errors`, `/constants`, `/domain`, `/policies`, `/validators` and `/access`, which ship to browsers and so import no server code, database adapter or Node built-in. `/testing` is for tests only. [plugin-writing.md](plugin-writing.md) §1 lists what a plugin's subpaths hold; `/domain` holds the pure domain logic, `/policies` the policies, and `/testing` the test instance.
- **The UI package:** `.`, which re-exports every component folder's `index.ts`, the hooks, the provider and the public types, and `/testing`, the fake API of `src/test/`, which the landing page's demo and the docs' previews run. The test harness isn't in it.
- **Every export is public API.** What an app doesn't use is tagged `@internal` ([docs-writing.md](docs-writing.md) §4), and a removed export is a breaking change.
- **What an import of another package by name loads.** Each package's `exports` lead every subpath with a `@<app>/source` condition pointing at its `src/`, then its built `dist`. The host app and the example app turn the condition on, so their dev servers and e2e run the packages' source with no build. Tests and the typecheck don't, so they load `dist`: build a package after changing it, before testing the packages that import it.
- **Between workspaces, a dependency is `workspace:*`,** never a version from the registry.
