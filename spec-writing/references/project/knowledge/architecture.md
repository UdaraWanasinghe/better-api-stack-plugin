# Architecture

How the code is shaped: the layers, where a piece goes, the direction of imports and the packages' entries. Read it before a new file, folder, module or package, or a new dependency between pieces. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and `<App>` the same name in PascalCase, as `SPEC.md`'s header gives them.

SPEC §9 holds this product's own shape: its layout (§9.2), its import tables and module layers (§9.3), its composition (§9.4) and its plugin's design (§9.5). This file says how the pieces fit in every product on the stack; where the two differ, the spec holds. [code-standard.md](code-standard.md) says how each file is written.

## Layers

| Layer | Path | Owns |
| --- | --- | --- |
| Building blocks | `@betterapi/*`, the plugins, the UI kits | Sign-in, organizations and roles, billing, secrets, storage, activity; ui-kit's primitives and the kits' ready-made screens. Reused, never copied |
| Constants and domain | `packages/<app>-plugin/src/constants.ts`, `src/domain/` | Every fixed value, and the pure domain logic: lifecycles, transitions, what a status means. They import no package, and the browser and the server share them |
| Plugin | `packages/<app>-plugin` | Every rule, model, operation, policy and error code. The only code that reads or writes the product's records |
| UI | `packages/<app>-ui` | Every screen and component of the product, reading the plugin through the typed client |
| Host app | `apps/<app>-app` | The wiring: the API instance and its mount, the database adapter, drivers, vendor SDKs, routes, layouts, page guards, and its scripts (migrate, scheduled, seed, bootstrap). No business rule, no database call outside better-api, no endpoint besides the mount |
| Example and e2e | `examples/<app>-ui-example`, `e2e/` | A standalone app that installs the published packages, and the browser tests that drive it |
| Docs site, when the spec has one | `docs/`, `docs-examples/`, `landing/` | The pages, and the samples and previews they include |
| Workspace scripts | `scripts/` | Publishing to the local registry and refreshing local packages |

Imports go downward only: building blocks, constants and domain, the plugin, the UI, the host app. The UI imports only the plugin's browser subpaths, never its server entry. Nothing imports the host app, the example or e2e. SPEC §9.3's package table is the exact rule, and Biome's `noRestrictedImports` and `deps:check` both enforce it.

## Where a piece goes

| A piece that | Goes in |
| --- | --- |
| Decides whether something is allowed, valid or what it becomes | The plugin. [plugin-writing.md](plugin-writing.md) §2 names the folder: a policy, a validator, `domain/`, an adapter command |
| Is a fixed value, or pure logic, that the browser needs too | `constants.ts` or `domain/`, reached through the plugin's browser subpaths |
| Reads or writes one module's records | The module's file in the plugin's `adapter/` |
| Reads across modules, or writes across them | A composed read in `api/routes/helpers/`, or a workflow in a route's steps file, calling each module's commands |
| Is a service several operations share | A file in the plugin's `utils/`, reaching the records through ports |
| Is a screen or a component | The UI package, in the folder [ui-writing.md](ui-writing.md) §3 names |
| Is the UI's logic that isn't JSX, or a hook other components call | The UI package's `src/lib`, or `src/hooks` |
| Varies by deployment: an environment variable, a driver, a vendor SDK, a schedule | The host app, handed to the plugin as an option or a callback |
| Is missing from a building block | Upstream, as one of SPEC §13.3's dependencies, never a copy here |
| Is missing from the design, and too big for the task | `BACKLOG.md` |

## Inside the plugin

Every import in the plugin passes two checks, and `deps:check` fails on either and on any cycle:

1. **Folder order.** The folders run from `constants`, which changes least, up to the composition root (`plugin.ts`, `init.ts`, `resolve-options.ts`, `activity.ts`, `index.ts`), which alone imports everything. A folder imports only what its row in SPEC §9.3's folder table allows, and reaches a building block only where that row names it.
2. **Module layers.** A module reads only the modules in lower layers, as SPEC §9.3 ranks them. A reference points down: the record that holds it is the higher one. An operation that needs a higher layer is a composed read or a workflow.

`utils/` never imports `adapter/`. A service that needs an answer only a module has declares a port in `<App>Ports`, and `resolve-options.ts` fills it from that module's adapter reads. [plugin-writing.md](plugin-writing.md) §2 says what each folder holds and how one module's files are named.

## Inside the UI package

| Folder | Owns |
| --- | --- |
| `src/lib` | React-free logic: the query keys, the reads-again table, what a status shows. Tested without rendering |
| `src/hooks` | A hook per endpoint family, and the hooks components share. Exported |
| `src/components/shared/` | Code several component folders share. It imports no component folder |
| `src/components/<folder>/` | A component group, a page, or a component that stands alone, a folder each |
| `src/providers/` | `<App>Provider`, rendered inside the kits' providers |
| `src/locales/` | Every word the package shows, in its own namespace |

Imports go downward: `lib`, `hooks`, `components/shared/`, the component folders. A component folder imports another only to render it, as a page renders its group. Logic or a hook only one component uses lives in its folder, unexported. A component composes only the levels below its own, from ui-kit's atoms to the kits' organisms ([ui-writing.md](ui-writing.md)'s introduction). The UI imports no router and calls no `fetch`: links go through core `PageLink`, and requests through the typed client.

## Package entries

- **The plugin:** `.` for the server, and the browser subpaths `/client`, `/types`, `/errors`, `/constants`, `/domain`, `/policies`, `/validators` and `/access`, which ship to browsers and so import no server code, database adapter or Node built-in. `/testing` is for tests only. [plugin-writing.md](plugin-writing.md) §1 lists what each holds.
- **The UI package:** one entry, which re-exports every component folder's `index.ts`, the hooks, the provider and the public types.
- **Every export is public API.** What an app doesn't use is tagged `@internal` ([docs-writing.md](docs-writing.md) §4), and a removed export is a breaking change.
- **An import of another package by name loads its built `dist`,** in tests and the typecheck as in an app. Build a package after changing it, before testing the packages that import it.
