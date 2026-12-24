# Plugin conventions

How a better-api plugin is laid out and written, whichever repository it lives in. better-api's own plugins are the reference: admin-plugin and organization-plugin follow every rule here, and admin-plugin's files are the examples below. The `plugin-writing` skill is the procedure that applies these rules: load it before adding or changing anything in a plugin's package.

`<name>` is the plugin's name in kebab-case, as in its package and paths (`<name>-plugin`), and in camelCase in code (`<name>Plugin`); `<Name>` is the same name in PascalCase, and `<NAME>` in SCREAMING_SNAKE_CASE.

A repository can build on these rules, such as with folders of its own design. Its own notes say what it adds, and where they differ from this file, they hold.

## Contents
- [1. The package](#1-the-package)
- [2. The layout](#2-the-layout)
- [3. The plugin](#3-the-plugin)
- [4. Options](#4-options)
- [5. Startup](#5-startup)
- [6. Constants, errors and schema](#6-constants-errors-and-schema)
- [7. Activity](#7-activity)
- [8. Access](#8-access)
- [9. Data](#9-data)
- [10. Endpoints](#10-endpoints)
- [11. Validators and types](#11-validators-and-types)
- [12. Utilities](#12-utilities)
- [13. The client plugin](#13-the-client-plugin)
- [14. Tests](#14-tests)
- [15. Adding an endpoint](#15-adding-an-endpoint)
- [16. Before it ships](#16-before-it-ships)

## 1. The package

A plugin is a package of its own, `<name>-plugin` under its owner's npm scope, as `@betterapi/admin-plugin` is. Its entry points:

| Subpath | Holds | Runs in |
| --- | --- | --- |
| `.` | The plugin, its adapter, its public helpers and types (`src/index.ts`) | The server |
| `./client` | The client plugin ([§13](#13-the-client-plugin)) | Both |
| `./errors` | The error codes, importing nothing but core's `defineErrorCodes` | Both |
| `./types` | The public types | Both, types only |
| `./validators` | The body builders ([§11](#11-validators-and-types)) | Both |
| `./access` | The statements and the roles, when the plugin has roles | Both |
| `./constants` | The fixed values, when the browser needs them | Both |

- Each subpath leads with the repository's source condition, `@<name>/source`, pointing at its file in `src/`, as better-api's packages lead with `@betterapi/source`. Then come `types` and `default`, pointing at the build in `dist/`. An importer that turns the condition on, such as an app's dev server, loads the source. One that doesn't, such as a test, the typecheck or an installed copy, loads the build: build it after a change. The plugin's own code and tests import its files by relative path.
- A subpath the browser loads imports no server code, no database adapter and no Node built-in at runtime. `import type` from anywhere is fine, since it's erased.
- `src/index.ts` never re-exports `client.ts`, which would pull `@betterapi/client` and its fetch stack into every server bundle. A comment at its top says so.

## 2. The layout

```
src/
├── index.ts               the server entry
├── plugin.ts              adminPlugin and its alias, admin
├── client.ts              adminClientPlugin and its alias, adminClient
├── init.ts                createInit: the startup checks and extensions
├── constants.ts           every fixed value
├── error-codes.ts         ADMIN_ERROR_CODES, served as ./errors
├── schema.ts              adminBaseSchema, from defineSchema
├── activity.ts            ADMIN_ACTIVITY, from defineActivity
├── adapter.ts             getAdminAdapter
├── access/                statements, roles, hasPermission, extendAdminAccessControl
├── api/
│   ├── create-endpoint.ts   createAdminEndpoint
│   ├── middlewares/         adminSessionMiddleware
│   └── routes/
│       ├── index.ts         createEndpoints
│       ├── <entity>-<action>.ts   one endpoint per file
│       └── helpers/         <route-file>-steps.ts, and checks several routes share
├── validators/            a builder per route file whose body comes from the schema
├── types/                 options, context, plugin, adapter, a file per resource and per resource's endpoints
├── utils/                 resolve-options, asserts, guards, parsers, session, helpers, the activity recorder
└── test-utils/            getAdminTestInstance, refused, refusedReply
```

Other plugins add folders as they need them:

| Folder | Holds | Example |
| --- | --- | --- |
| `hooks/` | Request-scoped accessors over the running endpoint's context, not React hooks, and loaders that cache a read for the rest of the request | organization's `useOrgAdapter`, `useOrgEndpointContext`, `use-org-roles-loader.ts` |
| `server/` | Functions another plugin calls server-side, exported from the root | vault's `createVaultSecrets(ctx)` |
| `database-hooks.ts` | The hooks on the plugin's models, or on another plugin's | vault's, storage's |
| `security/` | The plugin's security tests, a file per boundary | vault's `isolation.test.ts`, `exposure.test.ts` |

- **Named for the resource.** One resource's files are named for it in each folder, so they sort together: `user-*.ts` routes, `types/user.ts`, `types/user-endpoints.ts`, `validators/user-*.ts`.
- **A file that grows becomes a folder** of the same name, with a file per resource or subject and an `index.ts` that joins them: `adapter/`, `database-hooks/`, `constants/`. Its exports keep their names, so its importers don't change.

## 3. The plugin

`plugin.ts` holds the factory and its alias, nothing else:

```ts
export function adminPlugin<
  const PluginOptions extends AdminOptions = AdminOptions,
>(
  options: PluginOptions & AdminOptions = {} as PluginOptions,
): AdminPlugin<PluginOptions> {
  assertConfiguredRolesExist(options);
  const adminOptions = resolveAdminOptions<PluginOptions>(options);

  return definePlugin({
    id: "admin",
    basePath: adminOptions.basePath as AdminBasePath<PluginOptions>,
    init: createInit<PluginOptions>(adminOptions),
    endpoints: createEndpoints<PluginOptions>(adminOptions),
    databaseHooks: createDatabaseHooks<PluginOptions>(adminOptions),
    hooks: createEndpointHooks(),
    rateLimit: createRateLimit<PluginOptions>(adminOptions),
    schema: createSchema<PluginOptions>(adminOptions),
    options: adminOptions,
    $ERROR_CODES: ADMIN_ERROR_CODES,
    $ACTIVITY: ADMIN_ACTIVITY,
  });
}

/** Creates the plugin; the short alias of {@link adminPlugin}. */
export const admin = adminPlugin;
```

- **Names.** The factory is `<name>Plugin` and its client plugin's is `<name>ClientPlugin` (`organizationPlugin`, `organizationClientPlugin`). Beside each, in the same file, is its short alias, the same function: `<name>` and `<name>Client` (`organization`, `organizationClient`). The docs and the examples use the alias. Neither name is deprecated. A barrel that re-exports the factory by name re-exports the alias with it.
- **`const PluginOptions`** keeps the literals the app writes, such as `basePath`, which the client's types read.
- **Fail at startup.** The options are checked before anything is built (`utils/asserts.ts`), so a mistake throws when the API starts, not on the first request.
- **Resolve once.** `resolveAdminOptions` applies the defaults, and every builder takes its result, never the raw options ([§4](#4-options)).
- **One builder per field.** Each `definePlugin` field comes from a function over the resolved options: `createInit` in `init.ts`, `createEndpoints` in `api/routes/index.ts`, and the small ones, such as `createSchema`, `createDatabaseHooks` and `createRateLimit`, in `utils/helpers.ts`. A builder that grows moves to a file of its own, as organization's `create-schema.ts` did.
- **One id.** The plugin's `id` literal is the same in `definePlugin`, `defineClientPlugin`, `defineEndpointCreator` and every `ctx.getPlugin` call.
- **Its type is written out.** `types/plugin.ts` declares `AdminPlugin<PluginOptions>` field by field, not as `ReturnType<typeof adminPlugin>`, which would be circular. Spelling it out pins `basePath` and `endpoints`, the two fields the typed client reads. A plugin typed for the app declares it as an `interface` with `$apiOptions` ([§10](#the-route-index)).
- **Its TSDoc** follows [docs-writing.md](docs-writing.md) §4. The paragraph after its summary says which plugins to register first, what the plugin adds to the schema, its `basePath` and client namespace, and what activity it records. `@throws` names what the startup checks refuse.
- **Order matters.** Plugins fold last-plugin-wins, so a plugin that extends another is registered after it, and its TSDoc says so.

## 4. Options

- **`AdminOptions`**, in `types/options.ts`, holds only what varies by deployment: `basePath`, `schema`, `rateLimit`, the app's callbacks, and the plugin's settings.
  - Every key is optional, with an explicit `| undefined`, and has its TSDoc, its `@defaultValue` included ([docs-writing.md](docs-writing.md) §4).
  - A duration is in seconds, named `…ExpiresIn` or `…Duration`. A callback is named for what it does: `sendInvitationEmail`, not `onInvite`.
  - A feature with settings of its own is a group, `{ enabled, … }`, as organization's `teams` is.
  - `schema` is `InferOptionSchema<AdminBaseSchema>`: the app renames models and fields and adds its own through it.
- **`resolveAdminOptions`**, in `utils/resolve-options.ts`, spreads the caller's keys, then applies each default with `??` from the constants, so a value the app sets always wins. It returns `ResolvedAdminOptions<PluginOptions>`, cast back to keep the literal types the spread widens. It's exported, because public helpers that take resolved options need a supported way to build them.
- **`AdminBasePath<PluginOptions>`** is the literal type of the configured `basePath`, or the default's.
- **Generic names are fixed.** `Options extends APIOptions` is the app's whole configuration, with every plugin. `PluginOptions extends AdminOptions` is the plugin's options as the app wrote them. The resolved options value is `adminOptions` (`<name>Options`) wherever it's passed.

## 5. Startup

`init.ts` exports `createInit(adminOptions)`, which returns the `init` hook, `async (ctx: APIContext) => …`, and the type `AdminPluginInit`.

- **It checks the composition.** A plugin it needs is registered, with the options it depends on: `ensureAuthPlugin(ctx)`. A failure throws `APIConfigError`, which names the fix ("Add `auth()` to your `plugins` array before `admin()`").
- **It adapts to optional plugins** through `ctx.getPlugin("activity")`, never through a flag the app must keep in step.
- **It extends other plugins through their own functions.** A plugin that adds statements to another's roles calls that plugin's `extendAdminAccessControl` or `extendOrganizationAccessControl` from its `init` ([§8](#8-access)). A plugin that adds a storage bucket calls `addStorageBucket` from `@betterapi/core/storage`.
- **Each step is a named function** in `init.ts`, with a JSDoc that says why it runs at startup, such as `addActivityStatement`, and the hook calls them in order.

## 6. Constants, errors and schema

- **`constants.ts`** holds every fixed value: a default (`DEFAULT_ADMIN_BASE_PATH`), a limit (`MAX_REMOVE_USERS`), a list (`ADMIN_PROTECTED_USER_FIELDS`). Each has a doc comment that says what it's for and its unit ("in seconds"). Served as `./constants`, it imports nothing.
- **`error-codes.ts`** exports `ADMIN_ERROR_CODES = defineErrorCodes({ … })` from `@betterapi/core/utils/define-error-codes`, and its type. It's served as `./errors` and imports nothing else.
  - A code is SCREAMING_SNAKE_CASE, named for the condition. Its message is a short sentence.
  - A refusal is thrown as `APIError.from("NOT_FOUND", ADMIN_ERROR_CODES.X)`, never with a message string of its own.
  - A refusal another plugin already names uses that plugin's code, as admin's `update-user` throws `AUTH_ERROR_CODES.USER_NOT_FOUND`.
- **`schema.ts`** declares the plugin's models, and the fields it adds to other plugins' models, with `defineSchema`: `adminBaseSchema` and its types.
  - A field only the plugin writes is `input: false`. A field no response carries is `returned: false`.
  - A field a form shows declares its words in its `metadata`: `label`, `placeholder`, `autoComplete` and `format`, and a translatable description. A create's default for a field is `metadata.defaultInput`, which `defineSchema` refuses on an `input: false` field.
  - A list of values is a real `string[]` field, never a delimited string.
  - The plugin's data on another plugin's model is fields added to that model, never a side table: admin adds `roles` and the ban fields to auth's `user`.
- **Merging the app's `schema`.** `createSchema(adminOptions)` merges the app's `schema` option (model and field names, `additionalFields`) into the base schema, and adds the models a feature turns on.

## 7. Activity

- **`activity.ts`** exports `ADMIN_ACTIVITY = defineActivity(…)`, served as the plugin's `$ACTIVITY`. Each action is named `<entity>.<past-tense verb>` (`member.removed`), with its `targetType` and a sentence's `description`. A plugin that owns a scope type declares its `canRead` there too, as organization's `ORGANIZATION_ACTIVITY` does for `organization`.
- **Recording.** An endpoint that changes data records its action through core's `recordActivity()` (`@betterapi/core/activity`), inside the transaction its writes run in (`runWithTransaction(ctx.context.adapter, …)` from `@betterapi/core/context`), after those writes. It's scoped to the records the change belongs to: `scopes: [{ type: "organization", id }]` for an organization's member, none for a record of the whole app, such as admin's users.
- **Through the plugin's wrapper.** Admin's `utils/record-admin-activity.ts` and organization's `utils/record-organization-activity.ts` wrap the call with the plugin's source and its declared actions' type. Routes call the wrapper.
- **Nothing to check.** Without the activity plugin the call does nothing, so the route never checks for it. It never passes the actor, which the recorder reads from the session.
- **One entry per record changed.** `users-remove` records one per user. An endpoint that changes only a session's preference (`set-active`) records nothing.
- **What an entry holds.** A target's `label` is what the record showed then (an email, a name, a slug). `metadata` holds facts, such as the roles from and to or the fields changed, never a secret or a field's full old value.
- **After the commit.** Cookies are set and emails sent only after `runWithTransaction` returns, so a change that rolls back sends nothing. A fail-closed action whose entry can't be written rolls back this way (`ACTIVITY_NOT_RECORDED`).

## 8. Access

- **`access/`** holds the plugin's permissions:
  - `statement.ts`: the statements, the access controller from `createAccessControl`, and the built-in roles;
  - `has-permission.ts`: `hasPermission`, which answers whether roles grant permissions;
  - `extend-access-control.ts`: `extendAdminAccessControl(options, { statements, roles })`, which another plugin calls from its `init` to add its statements to this plugin's roles ([§5](#5-startup));
  - `index.ts`, served as `./access`.
- **A route checks its permission through a guard**, `requirePermission(adminOptions, { caller, permissions, error })` in `utils/guards.ts`, never by comparing role names inline. The error names the plugin's code for that refusal.
- **Roles are read at request time** from the resolved options, so an extension `init` makes reaches every route.
- **The client checks too.** The client plugin's `checkRolePermission` answers from the same statements without calling the server ([§13](#13-the-client-plugin)). It shows or hides; the server decides.

## 9. Data

- **`adapter.ts`** exports `getAdminAdapter(context)`, which returns an `AdminAdapter` (typed in `types/adapter.ts`). A plugin's database layer is its adapter, `get<Name>Adapter(context)` returning a `<Name>Adapter`, never a store.
  - Its methods are named for the model and what they do: `countAdmins`, `findUsersByIds`. It exposes no generic create, update or delete.
  - It's built on core's `getHookAwareAdapter`, so database hooks run on every write.
  - It's the only file that reads or writes the plugin's tables.
- **Another plugin's records** are read and written through that plugin's adapter, such as `getAuthAdapter(ctx)` or `getOrgAdapter`, never from its tables.
- **Request-scoped accessors** go in `hooks/` once several routes need the same one ([§2](#2-the-layout)).
- **Database hooks** come from `createDatabaseHooks(adminOptions)`, which closes over the resolved options.
- **Server functions for other plugins.** What another plugin calls server-side is a function that takes the endpoint's context, in `server/`, exported from the root: vault's `createVaultSecrets(ctx)`. Something several plugins share belongs in better-api's core, served as a core subpath, as `@betterapi/core/storage` is. Outside better-api's repository, that's a change upstream, never a copy.

## 10. Endpoints

### The endpoint creator

- **`api/create-endpoint.ts`** exports one creator, `createAdminEndpoint`, from core's `defineEndpointCreator<Context>("admin")` (`@betterapi/core/api`). Every route of the plugin is built with it. It takes what `createAPIEndpoint` takes, a path, options and a handler, types the handler's `ctx.context` as `Context`, and gives the endpoint the plugin's impersonation scopes. `Context` is `AuthRequestContext<APIOptions, AdminSessionData<APIOptions>>` for a plugin whose endpoints have a session.
- **`body`, `query` and `metadata.openapi` are values or functions.** Give one as a function of the API's options, `(apiOptions) => …`, when it's built from the API's models: a body from `buildUpdateUserValidator(getResolvedDBSchema(apiOptions))`, a list query, a response documented with `buildOpenAPISchema(apiOptions, …)`. Give it as a plain value otherwise. Each API the endpoint is registered in calls the function once, as it starts, so two APIs can share one plugin instance with different fields. The function returns a schema, and never throws for a model the options lack, since the CLI builds endpoints from the plugins it's given alone.
- **Only core resolves them.** An endpoint called with its `body` or `query` still a function throws an `APIConfigError` instead of skipping validation, and so does a function that returns no schema, as the API starts. A test that reads a route's schema calls `resolveEndpoint(endpoint, apiOptions)` from `@betterapi/core/utils`.
- **`Options`, the API's options as a type.** A route whose body, query, response or session contains a type that depends on the API's options takes a type parameter `Options extends APIOptions = APIOptions`, after `PluginOptions` when it has one: a model the app can extend, such as `InferAdminUserOutput<Options>`, or a body built from the schema. It's a type only, with no argument beside it. A route whose types don't change with the API's options has no `Options`, as storage's `object-delete.ts`, which answers `{ success: true }`.
- **A handler names `Options` itself.** Its `ctx.context.options` is plain `APIOptions`, so it:
  - declares its return type, `async (ctx): Promise<UserResult<InferAdminUserOutput<Options>>> => …`. Without one, the response falls back to the base model, and the app's own fields vanish from the server's and the client's types while the data still carries them;
  - passes `<Options>` to each parser and helper whose result is typed by it: `parseAdminUserOutput<Options>(ctx.context.options, user)`. The cast to the app's type is inside the parser, never in a route;
  - passes `<Options>` to its session middleware, `use: [adminSessionMiddleware<Options>()]`, which types the session's user and session with the app's fields.
- **Impersonation scopes.** admin-plugin's `impersonationScopes` option can limit an impersonation session to some scopes. A scoped session reaches only the endpoints that declare one of them in `metadata.impersonationScopes`.
  - The creator gives each endpoint the default for its method through `withImpersonationScopes`: `["admin", "admin:read"]` for a GET or a HEAD, and `["admin", "admin:write"]` for any other method. An impersonation granted `admin` reaches every endpoint of the plugin, and one granted `admin:read` reaches only those that read.
  - An endpoint that only reads but is sent as a POST declares its scopes itself, `impersonationScopes: impersonationScopesFor("admin", "read")` in its `metadata`, as `user-has-permission.ts` does. Its doc comment says why. Without it, a `<name>:read` impersonation is refused an endpoint that only reads.
  - `impersonationScopes: null` lets any session call the endpoint. It's only for an endpoint that's safe whatever the session, such as a public one.
- **`api/middlewares/`** holds the session middleware, `adminSessionMiddleware<Options>()`, which narrows auth's `sessionMiddleware` to the plugin's session type.

### Route files

- **One endpoint per file,** never a set of endpoints in one route file, in `api/routes/<entity>-<action>.ts`.
- **Named from its registered path, not its endpoint key:** the path's verb-first wording, reversed. `/admin/list-users` is `users-list.ts`; `/organization/create-role` is `role-create.ts`, whose key is `createOrgRole`. The path is the surface callers use (`client.organization.create` derives from it), and it has already dropped what the route prefix says.
  - **Spell the entity out**, never abbreviated: `organization-create.ts`, not `org-create.ts`.
  - **Drop what the route prefix already says.** Every organization route sits under `/organization`, so `listOrgRoles` is `roles-list.ts`. Keep the entity only where it's the thing acted on: `createOrganization` is `organization-create.ts`.
  - **Pluralize when the endpoint acts on many:** `invitations-list.ts` and `members-list.ts`, against `invitation-get.ts` and `member-remove.ts`.
  - **A nested entity keeps its outer noun first:** `/organization/add-team-member` is `team-member-add.ts`.
  - **A qualifier trails the action,** which keeps one entity's files together: `/organization/list-user-invitations` is `invitations-list-user.ts`, `/organization/get-active-member` is `member-get-active.ts`.
  - **Supply the entity when the path has none:** `/admin/set-role` is `user-set-role.ts`, `/admin/stop-impersonating` is `user-impersonate-stop.ts`. An endpoint with no entity at all takes one that names its check: `has-permission` is `permission-check.ts` in organization, which also keeps it apart from the `has-permission.ts` helper.
  - **A colocated test takes its route file's name:** `user-set-role.ts` is tested by `user-set-role.test.ts`, never `set-role.test.ts`.
- **The rule renames files only.** The exported function keeps its verb-first camelCase name, which stays the endpoint key (`invitations-list-user.ts` exports `listUserInvitations`), and the registered path is untouched. A rename is never a breaking change to the client.
- **A doc that maps endpoints to route files** changes in the same commit.
- **Its shape,** abridged from admin's `user-update.ts`:

  ```ts
  /**
   * POST `/admin/update-user`
   *
   * Patches a user, and records `user.updated` with the fields changed, in one
   * transaction. Requires the `user: ["update"]` permission; a patch naming
   * `roles` additionally requires `user: ["set-role"]`.
   */
  export const updateUser = <
    PluginOptions extends AdminOptions,
    Options extends APIOptions = APIOptions,
  >(
    adminOptions: ResolvedAdminOptions<PluginOptions>,
  ) =>
    createAdminEndpoint(
      "/update-user",
      {
        method: "POST",
        body: (apiOptions) =>
          buildUpdateUserValidator<Options, PluginOptions>(
            getResolvedDBSchema(apiOptions),
          ),
        use: [adminSessionMiddleware<Options>()],
        metadata: {
          openapi: (apiOptions) => /* operationId, summary, description, response */,
        },
      },
      async (ctx): Promise<UserResult<InferAdminUserOutput<Options>>> => {
        requirePermission(adminOptions, {
          caller: ctx.context.authContext.sessionData.user,
          permissions: { user: ["update"] },
          error: ADMIN_ERROR_CODES.YOU_ARE_NOT_ALLOWED_TO_UPDATE_USERS,
        });
        const updated = await runWithTransaction(ctx.context.adapter, async () => {
          const user = await getAuthAdapter(ctx).updateUser(ctx.body.userId, data);
          await recordAdminActivity(ctx, { action: "user.updated", target: toUserActivityTarget(user) });
          return user;
        });
        return ctx.json({
          user: parseAdminUserOutput<Options>(ctx.context.options, updated),
        });
      },
    );
  ```

- **It's a function of the plugin's options,** `(adminOptions) => createAdminEndpoint(…)`, which its body, documentation and handler read. A route that reads no options takes none: `impersonateUser()`.
- **Its doc comment** opens with the method and the full path, then says what it does, the permissions it requires, what it refuses and its edge cases.
- **Its OpenAPI metadata** comes from `createOpenAPIBuilder()`: `operationId` is the endpoint key, the summary and description follow [docs-writing.md](docs-writing.md) §4, and a response that holds a model takes its schema from `buildOpenAPISchema(apiOptions, { model, action: "output" })`.
- **Its handler** runs in this order: the guards and the loads they need, the writes and their activity inside one `runWithTransaction`, then the response. An email or a cookie goes only after the transaction commits ([§7](#7-activity)).
- **Its response** is an object keyed by what it returns, `{ user }` or `{ users, total }`, each record passed through `utils/parsers.ts` so a `returned: false` field never leaves the API.

### Steps and helpers

- **A long handler is a list of named steps,** in `api/routes/helpers/<route-file>-steps.ts`: functions named for what they do, each with its JSDoc, which the handler calls in order. Admin's `user-create-steps.ts` and organization's `invitation-create-steps.ts` show it.
- **A check or a read several routes share** is a helper named for what it does, in `api/routes/helpers/<concept>.ts`: organization's `member-query.ts`, `role-lookup.ts`, `invitation-ownership.ts`.
- **A single-use request schema** stays in the one route file that uses it. A body derived from the schema is a validator ([§11](#11-validators-and-types)).

### The route index

`api/routes/index.ts` exports `createEndpoints(adminOptions)`. It imports each route by name, never through an `export *`, so the routes stay inside the package unless it re-exports them on purpose. It calls each route with the resolved options and returns an object literal keyed by endpoint key, which has no return-type annotation: the typed client infers each call from the literal, and naming a wider type would erase them. Endpoints a feature turns on are spread in only when it's on. `AdminEndpoints<PluginOptions>` is its `ReturnType`, and `api/routes/index.test-d.ts` pins it.

**Typed for the app.** At its default, `Options` drops the columns the app and its other plugins add. A plugin types its endpoints for the API it's registered in, on `api.endpoints` and the client alike:

- `createEndpoints<PluginOptions, Options extends APIOptions = APIOptions>` passes `Options` to each route that takes it, `updateUser: updateUser<PluginOptions, Options>(adminOptions)`. `plugin.ts` calls `createEndpoints<PluginOptions>(adminOptions)`. A plugin built from several builders (organization's teams and roles) gives each the `Options` parameter.
- `<Name>Endpoints<PluginOptions, Options = APIOptions>` is its `ReturnType`.
- `types/plugin.ts` declares the plugin as an `interface`, so `endpoints` can read `this`, with `readonly $apiOptions?: unknown` and `endpoints: <Name>Endpoints<PluginOptions, PluginAPIOptions<this>>`. Core reads a plugin that declares `$apiOptions` with the API's options in it; `plugin.ts` needs no cast.
- **A plugin with a hundred endpoints** can outgrow the declaration emit (TS7056) with `ReturnType<typeof createEndpoints<…, Options>>`. Write `<Name>Endpoints<Options>` key by key instead, each `ReturnType<typeof <route><PluginOptions, Options>>`, and assert in a type test that its keys equal the ones `createEndpoints` returns.
- A spread copy of the plugin (`{ ...plugin, databaseHooks }`), `Omit` or `Prettify` of its type loses `this`: its endpoints fall back to `APIOptions` without an error. Set a field on the plugin instead.
- Type tests read an endpoint for an app through `PluginEndpointsFor<typeof plugin, App>`, and `types/endpoints.test-d.ts` checks that `InferServerEndpoints<App>` carries the app's own column and that `UntypedPluginEndpointKeys<typeof plugin, App>` is exactly the routes whose types don't depend on the API's options, or `never` when there are none, so no route was left without `<Options>`. `App` adds a field to each model the routes return, and the plugin turns on every feature that adds routes, or theirs go unchecked.

A plugin whose types never depend on the API's options needs none of this.

## 11. Validators and types

### Validators

- **A body derived from the schema** has its params, the route-owned zod `fields`, `ignore`, `include` and `action`, in `validators/<route-file>.ts`. It exports the endpoint's builder, `build<Action><Entity>Validator`, through the `./validators` subpath.
- **The builder is generic** over `Options extends APIOptions`, plus `PluginOptions` where the plugin's input type reads them. `PluginOptions` defaults to the options the plugin in `Options` was configured with: organization's `InferOrganizationPluginOptions`, not core's `ExtractPluginOptionsByID`, whose `DeepWritable` erases an access controller's statements. It calls `buildInputValidator`'s explicit form with the plugin's own `Infer<Name>Input<Options>` and the params, so it returns the fully typed validator whatever schema it's handed.
- **One builder for the route and the form.** The route calls `buildCreateRoleValidator<Options, PluginOptions>(getResolvedDBSchema(apiOptions))`, and a form calls `buildCreateRoleValidator<ServerAPIOptions>(apiClient.$schema)` (`ServerAPIOptions` is `typeof api.options`, imported as a type). A form can't drift from its endpoint, and a route never calls `buildInputValidator` itself.
- **A route-owned field carries its words:**
  - its description, with `describeValidator(validator, { key: "<pluginId>.<endpointKey>.<field>.description", value })` around its finished schema (after `.optional()`), never `.meta({ description })`: zod's meta doesn't survive a wrapper, and the `translation` key is what a form hands to `t()`;
  - its form default, with `withDefaultInput(schema, value)` inside it: the value the handler assumes when the field is omitted (`rememberMe` is `true`, a flag `false`), or `""` for a string. A form reads it back with `getDefaultInput`;
  - for a field a form shows, `withFormMeta(schema, { label, placeholder, autoComplete, format })`: its label and placeholder keyed `<pluginId>.<endpointKey>.<field>.label` and `.placeholder`, `autoComplete` the HTML token, `format: "password"` for a secret.
- **A value only the server's options know,** such as the password's length, is a description parameter the route fills in, and a form gets it, with the checks, through the builder's last argument, `resolveField`.
- **Browser-safe.** These files ship to browsers: at runtime they import only `zod`, `@betterapi/core/utils/input-validator` and import-free constants.

### Types

- **`types/`** holds:
  - `options.ts`: `AdminOptions`, `ResolvedAdminOptions`, `AdminBasePath`;
  - `context.ts`: `AdminEndpointContext`, and `GenericAdminEndpointContext` for helpers several routes call;
  - `plugin.ts`: `AdminPlugin` ([§3](#3-the-plugin));
  - `adapter.ts`: `AdminAdapter`;
  - `<resource>.ts`: a model's types, inferred from the schema, such as `InferAdminUserOutput<Options>`;
  - `<resource>-endpoints.ts`: each endpoint's input and response types;
  - `index.ts`, served as `./types`, and re-exported from the root with `export type *`.
- **An endpoint's types** are `XInput`, its body or a GET's query, and `XResponse`, named from its endpoint key (`signUpEmail` has `SignUpEmailInput`), exported from the plugin's root.
  - An input that depends on neither options is `RouteBody` or `RouteQuery<typeof route>` from `@betterapi/core/types`.
  - A validator-built body is declared from the same pieces as its validator: the model's input type and the route's own fields, `InputValue<InferCreateInvitationInput<Options>, (typeof createInvitationParams)["fields"]>`. A list query typed to its model is read off the route typed for `Options`, `RouteQuery<typeof listUsers<AdminOptions, Options>>`.
- **A result that wraps models** is a shape keyed on the models, such as `UserResult<User> = { user: User }`, and the handler annotates its result with it over the inferred model: `UserResult<InferAdminUserOutput<Options>>`. Never an alias over `Options` or `PluginOptions`: tsc compares two instantiations of one alias by the variance it measured for its argument, so two apps' instances whose options differ outside the models stop being assignable. `XResponse<Options>` is that shape over the output models.
- **A result that is a model,** a model or `null`, or an array of models has no such shape: the handler names `XResponse<Options>` itself (organization's `UpdateOrganizationResponse<Options>`, auth's `ListSessionsResponse<Options>`), since tsc compares a union, an array and a model resolved through `InferDBModelOutput`'s conditional type structurally. A body typed through a cast or `$Infer` follows the same rule (admin's `SetUserRoleBody<Roles>`, organization's `HasPermissionBody`).
- **A `types/*.test-d.ts`** pins each type to its endpoint typed for an app, and asserts its assignability against an instance whose auth plugin has a social provider.

## 12. Utilities

`utils/` holds what several parts of the plugin use, a file per concern:

- `resolve-options.ts`: `resolveAdminOptions` ([§4](#4-options));
- `asserts.ts`: the startup checks, named `assert…` and `ensure…Plugin`, which throw as the API starts;
- `guards.ts`: the request-time checks, named `require…` (throws unless it holds) and `refuse…` (throws when it holds): `requirePermission`, `requireKnownRoles`, `refuseSelfRoleChange`. Each takes the resolved options first when it reads them, then what it checks. One whose callers refuse with different codes takes the error code to throw, as `requirePermission`'s `error` does;
- `parsers.ts`: `parseAdminUserOutput` and its siblings, which drop `returned: false` fields;
- `session.ts`: `getAdminSessionFromCtx`;
- `helpers.ts`: the small `definePlugin` builders ([§3](#3-the-plugin));
- `record-admin-activity.ts`: the activity wrapper ([§7](#7-activity));
- a file per service several endpoints share, named for it.

## 13. The client plugin

`client.ts` exports `adminClientPlugin(options?)`, built with `defineClientPlugin` from `@betterapi/client`:

- `id` is the plugin's id.
- `pathMethods` names the method of each endpoint whose call doesn't say it, under the configured `basePath`. A call without a body is sent as a GET and one with a body as a POST, so the map lists the GETs that take a query, such as `/list-users`, and the POSTs that take no body, such as `/stop-impersonating`.
- `getActions` holds only helpers that answer without calling the server, such as `checkRolePermission`.
- `$ERROR_CODES` is `ADMIN_ERROR_CODES`, which `client.ts` also re-exports.

Its options, `AdminClientOptions`, mirror the server options the client needs, `basePath` first, each with its TSDoc. Its alias, `adminClient`, sits beside it. It imports `@betterapi/client`, the error codes, the access statements, and the types, type-only.

## 14. Tests

Tests follow [testing.md](testing.md): §2 names their files, and §4 holds the plugin's test instance in `src/test-utils/`. A route that takes `Options` has a type test ([§10](#10-endpoints)), and each boundary the plugin guards has its security tests ([§2](#2-the-layout)).

## 15. Adding an endpoint

1. **Its route,** in `api/routes/<entity>-<action>.ts`, named from its path, with an `Options` type parameter when its input or response depends on the API's options ([§10](#10-endpoints)).
2. **Its validator,** in `validators/<route-file>.ts`, when its body comes from the schema ([§11](#11-validators-and-types)).
3. **Its types,** in `types/<resource>-endpoints.ts`, with their type test.
4. **Its endpoint key,** in `createEndpoints`, and in `client.ts`'s `pathMethods` when its call doesn't say its method ([§13](#13-the-client-plugin)).
5. **Its permission,** when it needs a new one: the statement in `access/statement.ts`, and the built-in roles that grant it.
6. **Its error codes,** in `error-codes.ts`, when it refuses with a new one.
7. **Its activity action,** in `activity.ts`, when it changes data ([§7](#7-activity)).
8. **Its words:** the route's doc comment, its OpenAPI metadata and the TSDoc of its types ([docs-writing.md](docs-writing.md) §4).
9. **Its tests** ([testing.md](testing.md)), and its place in the docs, when the repository has a docs site.

## 16. Before it ships

- [ ] **Layout.** Each file is in the folder this file names, named for its resource ([§2](#2-the-layout)).
- [ ] **One endpoint per file,** named from its path, keyed in `createEndpoints` ([§10](#10-endpoints)).
- [ ] **Permission through a guard,** with the plugin's error code, and no role compared inline ([§8](#8-access)).
- [ ] **Data through the adapter.** No route reads a table, its own plugin's or another's ([§9](#9-data)).
- [ ] **Writes in one transaction,** with their activity, and no email or cookie before the commit ([§7](#7-activity)).
- [ ] **Browser subpaths stay browser-safe,** and the server entry doesn't re-export the client ([§1](#1-the-package)).
- [ ] **Impersonation scopes.** An endpoint that only reads but is sent as a POST declares its read scope ([§10](#10-endpoints)).
- [ ] **Types from the app.** An endpoint whose input or response depends on the API's options takes `Options`, declares its handler's return type and has its type test ([§10](#the-endpoint-creator), [§11](#11-validators-and-types)).
- [ ] **Typed for the app.** When a route takes `Options`, the plugin's interface declares `$apiOptions`, and its type test names what `UntypedPluginEndpointKeys` lists ([§10](#the-route-index)).
- [ ] **Words.** Its TSDoc and OpenAPI metadata follow [docs-writing.md](docs-writing.md) §4.
- [ ] **Checks.** The package's tests, lint, typecheck and build pass, through `bun run validate` where the repository has it.
