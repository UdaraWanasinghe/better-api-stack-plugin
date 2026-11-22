# Plugin conventions

How `<app>-plugin` is laid out and written. It follows better-api's own plugins, auth, admin and organization, and adds what the product's design adds: policies, `createOperation`, pure domain logic and the generated suites. Read it before adding or changing anything in `packages/<app>-plugin`. The `plugin-writing` skill is the procedure that applies these rules: load it before adding or changing anything in `packages/<app>-plugin`.

`<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`, `get-<app>-access`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, and `<scope>` is the product's npm scope, as `SPEC.md`'s header gives them. The code examples use a product named `shop`, whose plugin is `shopPlugin`, with an `Order` record.

## Contents
- [1. The package](#1-the-package)
- [2. The layout](#2-the-layout)
- [3. The plugin](#3-the-plugin)
- [4. Options](#4-options)
- [5. Startup](#5-startup)
- [6. Constants, errors, schema and activity](#6-constants-errors-schema-and-activity)
- [7. Policies and access](#7-policies-and-access)
- [8. Data](#8-data)
- [9. Endpoints](#9-endpoints)
- [10. Validators and types](#10-validators-and-types)
- [11. Utilities](#11-utilities)
- [12. The client plugin](#12-the-client-plugin)
- [13. Tests](#13-tests)
- [14. Adding an operation](#14-adding-an-operation)
- [15. Before it ships](#15-before-it-ships)

## 1. The package

The package is `@<scope>/<app>-plugin`. Its entry points:

| Subpath | Holds | Runs in |
| --- | --- | --- |
| `.` | The plugin, its adapter, its public helpers and types (`src/index.ts`) | The server |
| `./client` | The client plugin ([§12](#12-the-client-plugin)) | Both |
| `./types` | The public types | Both, types only |
| `./errors` | The error codes | Both |
| `./constants` | The fixed values | Both |
| `./domain` | The pure domain logic | Both |
| `./policies` | The policies | Both |
| `./validators` | The validator builders ([§10](#10-validators-and-types)) | Both |
| `./access` | The statements and the roles | Both |
| `./testing` | The test instance ([§13](#13-tests)) | Tests only, unpublished in a release |

- Each subpath points at `dist/`, so a test, the typecheck or a sibling package that imports it by name loads the build: rebuild after a change.
- What each browser subpath may import at runtime is SPEC §9.3's folder table: none imports server code, a database adapter or a Node built-in. `import type` from anywhere is fine, since it's erased.
- `src/index.ts` never re-exports `client.ts`, which would pull `@betterapi/client` into every server bundle. A comment at its top says so.

## 2. The layout

```
src/
├── index.ts               the server entry
├── plugin.ts              shopPlugin and its alias
├── client.ts              shopClientPlugin and its alias
├── init.ts                createInit: the composition checks
├── resolve-options.ts     resolveShopOptions: the defaults, applied once, and the ports
├── constants.ts           every fixed value; a constants/ folder once it grows
├── error-codes.ts         SHOP_ERROR_CODES
├── schema.ts              the models, per feature
├── create-schema.ts       createSchema: the models merged with the app's schema option
├── activity.ts            SHOP_ACTIVITY, when the spec has audit
├── domain/                pure domain logic
├── policies/              every operation's policy, a file per resource
├── access/                the statements, the role table, hasPermission
├── adapter/               getShopAdapter, a file per resource
├── database-hooks/        a file per rule a hook enforces
├── hooks/                 request-scoped accessors: useShopAdapter, useShopEndpointContext
├── api/
│   ├── create-endpoint.ts   createShopEndpoint, createShopEndpointFn
│   ├── create-operation.ts  createOperation, createOperationFn
│   ├── middlewares/         the session middleware of each surface
│   └── routes/
│       ├── index.ts         createEndpoints
│       ├── <surface>/       <entity>-<action>.ts, one endpoint per file
│       └── helpers/         <route-file>-steps.ts, and reads several routes share
├── validators/            a builder per route file that takes a body
├── types/                 options, context, plugin, adapter, a file per resource and per resource's endpoints
├── utils/                 asserts, guards, parsers, session, the activity recorder, the services
├── suites/                the generated suites (SPEC §9.5)
└── test-utils/            getShopTestInstance, refused
```

A module of the spec, one resource in its layers, is spread across the layout by kind, as better-api's are: its models in `schema.ts`, its reads and writes in `adapter/<resource>.ts`, its policies in `policies/<resource>.ts`, its routes as `api/routes/<surface>/<entity>-*.ts`, and its types in `types/<resource>.ts` and `types/<resource>-endpoints.ts`. Every file is named for its resource, so one module's files sort together in each folder.

The design's other pieces each have one home:

| The spec's | Lives in |
| --- | --- |
| A write across modules (a workflow) | A route's steps, `api/routes/helpers/<route-file>-steps.ts`, calling each resource's commands ([Steps and helpers](#steps-and-helpers)) |
| A read across modules (a composed read) | A helper in `api/routes/helpers/`, reading each resource's adapter |
| The operation factory and its enforcement | `api/create-operation.ts` ([The factories](#the-factories)) |
| A service the operations share, such as storage or the allowance ledger | A file in `utils/` named for it |
| A port | `ShopPorts` in `types/options.ts`, filled in `resolve-options.ts` ([§11](#11-utilities)) |
| The lifecycle | Its transitions in `domain/`, its record history written by the adapter |

The folders here are the defaults. Where SPEC §9.2 names one differently, such as `domain/` after the domain, the spec's name holds, and SPEC §9.3's folder table says what each may import.

## 3. The plugin

`plugin.ts` holds the factory and its alias, nothing else:

```ts
export function shopPlugin<const PluginOptions extends ShopOptions = ShopOptions>(
  options: PluginOptions & ShopOptions = {} as PluginOptions,
): ShopPlugin<PluginOptions> {
  assertShopOptions(options);
  const shopOptions = resolveShopOptions<PluginOptions>(options);

  return definePlugin({
    id: "shop",
    basePath: shopOptions.basePath as ShopBasePath<PluginOptions>,
    init: createInit<PluginOptions>(shopOptions),
    endpoints: createEndpoints<PluginOptions>(shopOptions),
    schema: createSchema<PluginOptions>(shopOptions),
    databaseHooks: createDatabaseHooks<PluginOptions>(shopOptions),
    rateLimit: createRateLimit<PluginOptions>(shopOptions),
    options: shopOptions,
    $ERROR_CODES: SHOP_ERROR_CODES,
    $ACTIVITY: SHOP_ACTIVITY,
  });
}

/** Creates the plugin; the short alias of {@link shopPlugin}. */
export const shop = shopPlugin;
```

- **Names.** The factory is `<app>Plugin`, and its short alias `<app>` sits beside it in the same file. The docs and examples use the alias. Neither is deprecated.
- **`const PluginOptions`** keeps the literals the app writes, such as `basePath`, which the client's types read.
- **Fail at startup.** The options are checked before anything is built (`utils/asserts.ts`), so a mistake throws when the API starts, not on the first request.
- **Resolve once.** `resolveShopOptions` applies the defaults, and every factory takes its result, never the raw options.
- **One builder per field.** Each `definePlugin` field comes from a function over the resolved options, in that field's home: `createInit` in `init.ts`, `createEndpoints` in `api/routes/index.ts`, `createSchema` in `create-schema.ts`, `createDatabaseHooks` in `database-hooks/index.ts`, and the small ones, such as `createRateLimit`, in `utils/helpers.ts`.
- **One id.** The plugin's `id` literal is the same in `definePlugin`, `defineClientPlugin`, `withImpersonationScopes` and every `ctx.getPlugin` call.
- **Its type is written out.** `types/plugin.ts` declares `ShopPlugin<PluginOptions>` field by field, not as `ReturnType<typeof shopPlugin>`, which would be circular. Spelling it out pins `basePath` and `endpoints`, the two fields the typed client reads.
- **Its TSDoc** follows [docs-writing.md](docs-writing.md) §4. The paragraph after its summary says which plugins to register first, what the plugin adds to the schema, its `basePath` and client namespace, and what activity it records. `@throws` names what the startup checks refuse.

## 4. Options

- **`ShopOptions`**, in `types/options.ts`, holds only what varies by deployment (SPEC §9.5): `basePath`, `schema`, `rateLimit`, the product's callbacks (`notify`, the vendor callbacks), and the building blocks' settings it needs.
  - Every key is optional, with an explicit `| undefined`, and its TSDoc, its `@defaultValue` included, follows [docs-writing.md](docs-writing.md) §4.
  - A duration is in seconds, named `…ExpiresIn` or `…Duration`. A callback is named for what it does: `notify`, `sendReceiptEmail`.
  - A feature with settings of its own is a group, `{ enabled, … }`, as organization's `teams` is.
  - `schema` is `InferOptionSchema<ShopBaseSchema>`: the app renames models and fields and adds its own through it.
- **`resolveShopOptions`**, in `resolve-options.ts`, spreads the caller's keys, then applies each default with `??` from the constants, so a value the app sets always wins. It returns `ResolvedShopOptions<PluginOptions>`, cast back to keep the literal types the spread widens. It fills the ports ([§11](#11-utilities)). It's exported, because public helpers that take resolved options need a supported way to build them.
- **`ShopBasePath<PluginOptions>`** is the literal type of the configured `basePath`, or the default's.
- **Generic names are fixed.** `Options extends APIOptions` is the app's whole configuration, with every plugin. `PluginOptions extends ShopOptions` is the plugin's options as the app wrote them. The resolved options value is `shopOptions` wherever it's passed.

## 5. Startup

`init.ts` exports `createInit(shopOptions)`, which returns the `init` hook, `async (ctx: APIContext) => …`, and the type `ShopPluginInit`.

- **It checks the composition** (SPEC §9.4): the plugins the product needs are registered, in order, with the options it depends on. A failure throws `APIConfigError` and names the fix.
- **It installs the role table** through organization-plugin's `extendOrganizationAccessControl`:

  ```ts
  /**
   * Adds the shop's resources and each role's grants of them to the
   * organization plugin, once every plugin is built.
   */
  function addShopAccessControl(ctx: APIContext): void {
    const options = ctx.getPlugin("organization")?.options as
      | ResolvedOrganizationOptions<OrganizationOptions>
      | undefined;
    if (!options) return; // the composition checks refused this already
    extendOrganizationAccessControl(options, {
      statements: shopStatements,
      roles: SHOP_ROLE_TABLE,
    });
  }
  ```

  - The organization plugin reads its access controller and roles on each request, so the grants apply to its own endpoints (`hasPermission`, role assignment, dynamic roles) as well as the product's.
  - The statements are declared even when the app grants them through roles of its own, so its static or dynamic roles can still grant them.
  - A grant that names a resource or an action no statement declares throws `APIConfigError` at startup.
  - The organization plugin's types don't see the extension. To check the product's resources with types, the app passes the same statements to its own `createAccessControl`.
  - Platform roles go in the same way, through admin-plugin's `extendAdminAccessControl`, when the spec has platform admin.
- **It adapts to optional plugins** through `ctx.getPlugin("activity")`. It never picks plugins with a runtime condition.
- **Each step is a named function** in `init.ts`, with a JSDoc that says why it runs at startup, and the hook calls them in order.

## 6. Constants, errors, schema and activity

- **`constants.ts`** holds every fixed value: a default (`DEFAULT_SHOP_BASE_PATH`), a limit (`MAX_ORDER_PAGE_SIZE`), a list. Each has a doc comment that says what it's for and its unit ("in seconds"). It imports nothing, since it's served as `./constants`. Once it grows, it becomes a `constants/` folder, a file per subject, with an `index.ts`.
- **`error-codes.ts`** exports `SHOP_ERROR_CODES = defineErrorCodes({ ORDER_NOT_FOUND: "Order not found" })` and its type, `ShopErrorCodes`, served as `./errors`, which imports nothing but core's `defineErrorCodes`.
  - A code is SCREAMING_SNAKE_CASE, named for the condition. Its message is a short sentence.
  - A refusal is thrown as `APIError.from("NOT_FOUND", SHOP_ERROR_CODES.ORDER_NOT_FOUND)`, never with a message string of its own.
  - Generic rules have generic codes, as SPEC §9.5's error table lists them.
- **`schema.ts`** declares the models with `defineSchema`, a constant per feature (`orderModels`, `refundModels`), and their types.
  - A field only the plugin writes is `input: false`.
  - A field's descriptions carry translation keys (`metadata.createDescription: { key, value }`), so a form can translate them.
  - A list of values is a real `string[]` field, never a delimited string.
  - The plugin's data on another plugin's model is fields added to that model, `input: false`, never a side table.
- **`create-schema.ts`** exports `createSchema(shopOptions)`, which merges the app's `schema` option (`modelName`, `fields`, `additionalFields`) and adds the models a feature turns on.
- **`activity.ts`**, when the spec has audit, exports `SHOP_ACTIVITY = defineActivity(…)` from the actions the policies declare, named `<entity>.<past-tense verb>` (`order.canceled`), with `canRead` for each scope type the product owns, and the type `ShopActivityAction`.
  - `createOperation` records the action of an operation that writes one resource, from its policy ([The factories](#the-factories)). An operation that writes several declares none of its own: each command it calls records its own ([§7](#7-policies-and-access)), so every changed record gets exactly one entry.
  - An entry's label is what the record showed then, such as a number or a name. Its metadata holds facts, such as the fields changed and the statuses from and to, never a secret or a field's old value.

## 7. Policies and access

- **`policies/<resource>.ts`** holds one resource's policies and commands, in SPEC §9.5's shape, which lists every field a policy has. Each policy is keyed by surface and name. `policies/index.ts` spreads them into `POLICIES` and exports `getPolicy(surface, name)`. The activity actions are in `policies/actions.ts`.
- **A command** is one resource's write that an operation across resources calls. It's declared in `policies/` with its permission and its activity action, implemented in the resource's file in `adapter/`, and records its action when it runs, inside the operation's transaction. The operation's policy lists its commands in `calls`, and `createOperation` computes its requirement from theirs. A **query** is one resource's read, in the same file, and needs no declaration.
- **`get-<app>-access`** is generated from the policies, as the operation catalog is. It answers the operations the caller may perform right now, with the allowances and the access mode when the spec has billing. The UI's `can(operation)` reads it, so the UI never works a rule out again.
- **`access/`** holds:
  - `statement.ts`: the statements, the access controller from `createAccessControl`, and the roles;
  - the role table `init` installs ([§5](#5-startup));
  - `has-permission.ts`;
  - `extend-access-control.ts`, when another plugin may add statements to the product's roles from its own `init`.

## 8. Data

- **`adapter/index.ts`** exports `getShopAdapter(context)`, which returns a `ShopAdapter` (typed in `types/adapter.ts`) with a part per resource: `getShopAdapter(ctx).orders.findOrderById(orderId)`. It's never called a store.
- **`adapter/<resource>.ts`** holds one resource's reads and writes, named for the model: `findOrderById`, `listOrdersByCustomer`, `createOrder`. It exposes no generic create, update or delete. It's the only folder that reads or writes the product's tables, and a resource reads only the resources in layers below its own (SPEC §9.3).
- **Another plugin's records** are read through that plugin's adapter, such as `getAuthAdapter`, `getOrgAdapter` or `getBillingAdapter`, never from its tables.
- **A secret is a vault id** (SPEC §9.1). A field that holds a credential is `<name>SecretId`, a string naming a vault-plugin secret, never the value, and the validator takes the id. Only the resource's adapter file calls vault-plugin's `createVaultSecrets`:
  - **When a secret is chosen,** on create or on an update that names another, it checks the secret is the caller's with `revealSecret({ owner: userId, secretId })`. Vault's `SECRET_NOT_FOUND` becomes the plugin's own code, such as `SHOP_SECRET_NOT_FOUND`, which the UI words.
  - **When it's used,** it reads the value with `revealSecretById({ secretId })`, whoever owns it, answering a missing one with the same code.
  - **The value never leaves the server:** no response, log, error or activity metadata carries it. The id may be returned, so an edit form starts on it.
  - **The plugin never creates, changes or deletes the user's secret.** Pointing a record at another secret is an ordinary update of that record, recorded as one, not an operation of its own.
- **`database-hooks/<rule>.ts`** holds the hooks that enforce one rule, such as a seat count on organization's `member` model. `database-hooks/index.ts` joins them in `createDatabaseHooks(shopOptions)`, which closes over the resolved options.
- **`hooks/use-shop-*.ts`** are request-scoped accessors over the running endpoint's context, not React hooks: `useShopAdapter()`, `useShopEndpointContext()`, and a loader that caches a read for the rest of the request.

## 9. Endpoints

### The factories

- **`api/create-endpoint.ts`** exports two endpoint factories. Both wrap better-call's `createEndpoint`, run each handler inside `runWithEndpointContext` and apply `withImpersonationScopes("shop", options)`:
  - **`createShopEndpointFn<Options>()`**, the one ending in `Fn`, takes the API's options type and returns a factory whose endpoints infer their input and response types from the app's whole configuration: the fields the app adds to the plugin's models through `schema`'s `additionalFields`, the fields other plugins add, and the options the app wrote. It types the handler's `ctx` as `ShopEndpointContext<Options, …>` (`types/context.ts`). The server sees those types, and so does the client, through the generated client.
  - **`createShopEndpoint`** is the same without the API's options: its handler's `ctx` is typed with plain `APIOptions`.
- **Which one.** An endpoint whose input or response contains a type that depends on the API's options is built with the `Fn` factory: a model the app can extend, such as `InferOrderOutput<Options>`, or a body built from the schema, such as `buildCreateOrderValidator<Options, PluginOptions>(getResolvedDBSchema(apiOptions))`. Built with the plain factory, those types fall back to the base model, and the app's own fields vanish from the server's and the client's types while the data still carries them. Only an endpoint whose input and response don't change with the API's options, such as `{ ok: true }`, a count or a value from the constants, is built with `createShopEndpoint`.
- **`api/create-operation.ts`** exports the operation factories, the only way an operation is made, in the same two forms:
  - **`createOperationFn(apiOptions)`** takes the API's options themselves, infers `Options` from them, and returns `(policy, { description, input, handler }) => endpoint`, built on `createShopEndpointFn<Options>()`. It's for an operation whose types depend on the API's options.
  - **`createOperation(policy, { description, input, handler })`** is built on `createShopEndpoint`, for an operation whose types don't.

  `input` is the endpoint's validator, or its builder from `validators/`, which the `Fn` form calls with the API's schema. Either form:
  1. takes the path from the policy's surface and name, and the method from what it does: a read is GET, with its input as the query, and a write is POST, with its input as the body;
  2. mounts the surface's session middleware and enforces the policy's requirement, its effect and its allowance;
  3. runs the handler inside `runWithTransaction(ctx.context.adapter, …)`;
  4. writes the allowance ledger and records the operation's activity entry in that transaction, when the spec has billing or audit;
  5. builds the OpenAPI metadata: `operationId` is the endpoint key, the summary and description come from `description` ([docs-writing.md](docs-writing.md) §4), and the response schema from `buildOpenAPISchema(apiOptions, { model, action: "output" })`.

  So a route checks no permission its policy declares, opens no transaction and never calls `recordActivity` itself.
- **Impersonation scopes.** admin-plugin's `impersonationScopes` option can limit an impersonation session to some scopes, and a scoped session reaches only the endpoints that declare one of them in `metadata.impersonationScopes`.
  - Both endpoint factories give each endpoint the default scopes for its method, through `withImpersonationScopes("shop", options)`: `["shop", "shop:read"]` for a GET or a HEAD, and `["shop", "shop:write"]` for any other method. An impersonation granted `shop` reaches every endpoint of the plugin, and one granted `shop:read` reaches only those that read.
  - `createOperation` sends a read as a GET and a write as a POST, so the default is right for most operations.
  - An operation that only reads but is sent as a POST, such as one that hands out a presigned download link, declares its scopes itself: `impersonationScopes: impersonationScopesFor("shop", "read")` in its definition, which `createOperation` passes on as the endpoint's metadata. Its doc comment says why. Without it, a `shop:read` impersonation is refused an operation that only reads.
  - `impersonationScopes: null` lets any session call the endpoint. It's only for an endpoint that's safe whatever the session, such as a public one.
- **`api/middlewares/`** holds each surface's session middleware, `shopSessionMiddleware<Options>()` and its siblings, which narrow auth's `sessionMiddleware` to the plugin's session type.

### Route files

- **Where.** `api/routes/<entity>-<action>.ts`, one endpoint per file. With more than one surface, each route sits in its surface's folder, `api/routes/<surface>/<entity>-<action>.ts`, and its endpoint key starts with the surface: `staffCreateOrder`.
- **Named from its registered path, entity first:** the path's verb-first wording reversed. `/create-order` is `order-create.ts`, and `/list-orders` is `orders-list.ts`.
  - Spell the entity out, never abbreviated, and drop what the route's prefix already says.
  - Pluralize when the endpoint acts on many: `orders-list.ts`, against `order-get.ts`.
  - A nested entity keeps its outer noun first: `/add-order-item` is `order-item-add.ts`.
  - A qualifier trails the action, which keeps one entity's files together: `/list-customer-orders` is `orders-list-customer.ts`.
  - An endpoint with no entity in its path takes the one it acts on, or one that names its check.
- **The rule renames files only.** The exported endpoint keeps its verb-first camelCase name, the endpoint key, and the registered path is untouched.
- **Its shape:**

  ```ts
  /**
   * POST `/shop/staff/cancel-order`
   *
   * Cancels an order that hasn't shipped. An order already canceled is
   * answered as it is, without a write.
   */
  export const staffCancelOrder =
    () =>
    <Options extends APIOptions>(apiOptions: Options) =>
      createOperationFn(apiOptions)(getPolicy("staff", "cancel-order"), {
        description: "Cancels an order that hasn't shipped.",
        input: buildCancelOrderValidator,
        handler: async ({
          input,
          ctx,
        }): Promise<OrderResult<InferOrderOutput<Options>>> => {
          const { orders } = getShopAdapter(ctx);
          const order = requireFound({
            record: await orders.findOrderById(input.orderId),
            error: SHOP_ERROR_CODES.ORDER_NOT_FOUND,
          });
          refuseShippedOrder({ order, error: SHOP_ERROR_CODES.ORDER_SHIPPED });
          const canceled = await orders.cancelOrder(order);
          return { order: parseOrderOutput(ctx.context.options, canceled) };
        },
      });
  ```

- **Its two factories.** It returns an `Order`, which the app can extend, so it's built with `createOperationFn`: a factory over the API's options, `<Options extends APIOptions>(apiOptions: Options) => …`, inside a factory over the resolved options, `(shopOptions) => …`, which takes none here since the route reads none. A route built with `createOperation` exports the endpoint itself.
- **Its doc comment** opens with the method and the full path, then says what it does, what it refuses and its edge cases. The permission isn't repeated: the policy holds it.
- **Its handler** runs in this order: the loads and the guards on what they found, the writes, then the response. An email or a cookie goes only after the transaction commits, so a change that rolls back sends nothing.
- **Its response** is an object keyed by what it returns, `{ order }` or `{ orders, total }`, each record passed through `utils/parsers.ts` so a `returned: false` field never leaves the API.

### Steps and helpers

- **A long handler is a list of named steps**, in `api/routes/helpers/<route-file>-steps.ts`: functions named for what they do, such as `findCancelableOrder`, `assertRefundable` and `writeCancellation`, each with its JSDoc. The handler then reads as the list of its steps.
- **A write across resources** is a steps file calling each resource's commands ([§7](#7-policies-and-access)). Otherwise a route writes one resource at most.
- **A read several routes share**, or one spanning resources, is a helper named for what it reads, `api/routes/helpers/<concept>.ts`, such as `order-totals.ts`.

### The route index

`api/routes/index.ts` exports `createEndpoints(shopOptions)`. It imports each route by name, never through an `export *`, calls each route factory with the resolved options, and returns an object literal keyed by endpoint key. A value is the endpoint itself, for a route built with `createOperation`, or a factory over the API's options, for one built with `createOperationFn`, which better-api calls with the app's options as the API starts. The literal has no return-type annotation: the typed client infers each call from it, and naming a wider type would erase them. Endpoints a feature turns on are spread in only when it's on. `ShopEndpoints<PluginOptions>` is its return type, and `index.test-d.ts` pins it.

## 10. Validators and types

- **`validators/<route-file>.ts`** exports the builder of an endpoint's body, `buildCancelOrderValidator<Options, PluginOptions>(schema)`, over better-api's `buildInputValidator` with the route's `fields`, `ignore`, `include` and `action`. The route and the UI's forms both call it, so a form can't drift from its endpoint, and a route never calls `buildInputValidator` itself. `validators/index.ts` is served as `./validators`, so these files import only what SPEC §9.3's folder table lets `validators/` import.
- **A field the route owns carries its words.** It's described with `describeValidator`, its form default declared with `withDefaultInput`, and a shown field's label set with `withFormMeta`, keyed `shop.<endpointKey>.<field>.…`, never `.meta({ description })`.
- **`types/`** holds:
  - `options.ts`: `ShopOptions`, `ResolvedShopOptions`, `ShopBasePath` and `ShopPorts`;
  - `context.ts`: `ShopEndpointContext`, `GenericShopEndpointContext` for helpers several routes call, and `ShopSessionData`;
  - `plugin.ts`: `ShopPlugin`;
  - `adapter.ts`: `ShopAdapter`;
  - `<resource>.ts`: a model's types, inferred from the schema, such as `InferOrderOutput<Options>`;
  - `<resource>-endpoints.ts`: each endpoint's `Input` and `Response`, named from its endpoint key less its surface: `staffCancelOrder`'s are `CancelOrderInput` and `CancelOrderResponse`;
  - `index.ts`, served as `./types`, and re-exported from the root with `export type *`.
- **A response that wraps models** is a shape keyed on the models, such as `OrderResult<Order> = { order: Order }`. The handler annotates its result with that shape over the inferred model, `OrderResult<InferOrderOutput<Options>>`, never with an alias over `Options` or `PluginOptions`, which TypeScript compares too strictly between two apps' options. `CancelOrderResponse<Options>` is the same shape over the output models, exported for apps.

## 11. Utilities

`utils/` holds what several parts of the plugin use, a file per concern:

- `asserts.ts`: the startup checks, `assert…` and `ensure…Plugin`, which throw as the API starts;
- `guards.ts`: the request-time checks, named `require…` (throws unless it holds) and `refuse…` (throws when it holds). Each takes a data object that names the error code to throw, after the resolved options when it reads them;
- `parsers.ts`: `parseOrderOutput` and its siblings, which drop `returned: false` fields;
- `session.ts`: `getShopSessionFromCtx`;
- `record-shop-activity.ts`: the wrapper over core's `recordActivity` that `createOperation` calls, with the plugin's source and its actions' type;
- a file per service the operations share, named for it: `storage.ts`, `entitlements.ts`, `notify.ts`.

`utils/` never imports `adapter/`. What a service needs from the records is a port, a function in `ShopPorts`, which `resolve-options.ts` fills from the adapter's reads. So the services never depend on the domain's tables.

## 12. The client plugin

`client.ts` exports `shopClientPlugin(options?)`, built with `defineClientPlugin`:

- `id` is the plugin's id.
- `pathMethods` lists every endpoint that isn't POST, under the configured `basePath`, so the client sends each with its method.
- `getActions` holds only helpers that answer without calling the server.
- `$ERROR_CODES` is `SHOP_ERROR_CODES`, which `client.ts` also re-exports.

Its options, `ShopClientOptions`, mirror the server options the client needs, `basePath` first, each with TSDoc. Its short alias `shopClient` sits beside it, and `ShopClientPlugin` is its return type. It imports `@betterapi/client`, the constants, the error codes, the access statements, and the types (type-only).

## 13. Tests

Tests follow [testing.md](testing.md): §2 names their files, and §4 holds the plugin's test instance in `src/test-utils/`, served as `./testing`, and the generated suites in `src/suites/`.

## 14. Adding an operation

1. **Its policy**, in `policies/<resource>.ts`. A new activity action goes in `policies/actions.ts`.
2. **Its validator**, in `validators/<route-file>.ts`, when it takes a body.
3. **Its route**, in `api/routes/<surface>/<entity>-<action>.ts`, built by `createOperationFn` when its input or response depends on the API's options, else by `createOperation` ([The factories](#the-factories)).
4. **Its types**, in `types/<resource>-endpoints.ts`.
5. **Its endpoint key**, in `createEndpoints`, and in `client.ts`'s `pathMethods` when it's a GET.
6. **Its permission**, when it needs a new one: the statement in `access/statement.ts`, and the roles that grant it in the role table.
7. **Its sample input**, in `suites/operations.ts`, which the security matrix and the access agreement call it with.
8. **Its error codes**, in `error-codes.ts`, when it refuses with a new one.
9. **Its words**: the route's doc comment, its `description` and the TSDoc of its types, to [docs-writing.md](docs-writing.md) §4.

## 15. Before it ships

- [ ] **Layout.** Each file is in the folder this file names, named for its resource ([§2](#2-the-layout)).
- [ ] **Policy first.** The operation has a policy, and its route checks no permission the policy declares ([§7](#7-policies-and-access), [§9](#9-endpoints)).
- [ ] **One endpoint per file**, named from its path, keyed in `createEndpoints` ([§9](#9-endpoints)).
- [ ] **Data through the adapter.** No route or service reads a table, and `utils/` imports no `adapter/` ([§8](#8-data), [§11](#11-utilities)).
- [ ] **Browser subpaths stay browser-safe** ([§1](#1-the-package)).
- [ ] **Impersonation scopes.** An operation that only reads but is sent as a POST declares its read scope ([§9](#9-endpoints)).
- [ ] **Secrets.** A credential is a `<name>SecretId`, checked as the caller's when it's chosen and read by id, and its value is in no response, log, error or activity entry ([§8](#8-data)).
- [ ] **Types from the app.** An endpoint whose input or response depends on the API's options is built with the `Fn` factory, and has its type test ([§9](#9-endpoints)).
- [ ] **Types and words.** Its input and response types are exported, its TSDoc and OpenAPI metadata follow [docs-writing.md](docs-writing.md) §4 ([§10](#10-validators-and-types)).
- [ ] **Tests.** It has a sample input in the suites, and tests of what's its own ([§13](#13-tests)).
- [ ] **Checks.** `bun run validate` passes, `deps:check` among it.
