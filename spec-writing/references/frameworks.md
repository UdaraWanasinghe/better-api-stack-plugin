# Frameworks better-api supports

The frameworks better-api's CLI (`init`) detects, and how it mounts the API in each, as they stood on 2026-11-16. Before writing the spec's host-app section, read the chosen framework's row below and its mount in [Mounting the API](#mounting-the-api).

**The UI kits decide the real choice.** The kits ([building-blocks.md](building-blocks.md#ui-kits)) and the new `<app>-ui` are React components. better-api itself runs anywhere, but only a React framework can render the kits' screens.

| Framework | CLI id | Kind | Renders the UI kits | Offered | Notes for the spec |
| --- | --- | --- | --- | --- | --- |
| **TanStack Start** | `tanstack-start` | Full-stack React | Yes | Recommended | The recommended default. The API mounts on a catch-all `/api/$` route. Server functions do in-process reads for server rendering. Pages guard routes in `beforeLoad`. |
| **Next.js** | `next` | Full-stack React | Yes | Yes | App Router. The API mounts on a catch-all route handler. Kit screens are client components, so the spec marks the client boundaries. Server components can call `api.api.*` in-process. |
| **React Router v7** | `react-router-v7` | Full-stack React | Yes | Yes | The API mounts on a resource route; loaders do in-process reads. |
| **Remix** | `remix` | Full-stack React | Yes | No | Superseded by React Router v7. Recommend v7 unless the user has a Remix app already. |
| **Astro** | `astro` | Islands | Partly | Yes | Kit screens run as React islands (`client:load`). Astro renders the page shell. Fits a content-heavy product with a few interactive screens. Interactive dashboards fit a full React framework better. |
| Solid Start | `solid-start` | Full-stack Solid | No | No | The kits can't render. The spec would need its own screens, or a separate React front end. |
| Nuxt | `nuxt` | Full-stack Vue | No | No | As for Solid Start |
| SvelteKit | `sveltekit` | Full-stack Svelte | No | No | As for Solid Start |
| Hono, Fastify, Express, Elysia, Nitro | `hono`, `fastify`, `express`, `elysia`, `nitro` | Server only | No (no UI) | No | Hosts the API alone. The kit screens need a separate React app (e.g. Vite) talking to it, which adds an app to the layout and a CORS and cookie decision to the spec. |

## What to offer

In the interview, offer the frameworks the table marks as offered, the recommended one first with "(Recommended)". Every other framework comes through "Other".

## If the user picks a framework that can't render the kits

Ask with a questionnaire (SKILL.md's "How to ask"). Put the consequence in the question itself, in one or two sentences, and offer these three as the options:
- **Keep the framework for the API and add a React front end.** The layout gains `apps/<app>-web`, and the spec covers cross-origin cookies.
- **Choose a React framework instead.**
- **Build the screens without the kits.** `<app>-ui` then can't reuse ui-kit, and the spec loses the kits' ready-made pages.

Record the choice and its reason in the spec's Decisions table.

## What changes in the spec with the framework

For a framework that renders the kits, only the host app, and the example app *(if example app)*, change; the plugin, the UI package, the docs site and the rules don't. The options above say what the other frameworks change. The copied rules name no framework's command: they start the e2e mode with the host app's `dev:e2e` script, which [Running the packages from source, and the e2e mode](#running-the-packages-from-source-and-the-e2e-mode) gives for each. Keep it that way: a framework detail that leaks into `<app>-plugin` or `<app>-ui` is a needless link. Framework-dependent sections:
- the host app's composition file, and where the API handler mounts;
- the route table, page guards, and how server rendering reads data in-process;
- the host app's `dev:e2e` script and source condition ([their table](#running-the-packages-from-source-and-the-e2e-mode)), and its skin stylesheets when users choose a skin;
- the example app *(if example app)*;
- e2e, which starts and drives the host app in its e2e mode.

## Mounting the API

The host app hands every request under the API's base path, `/api` by default, to `api.handler`, which takes a web `Request` and returns a `Response`. The route answers `GET`, `POST`, `PATCH`, `PUT` and `DELETE`. These are the route files `init` writes, with the API instance imported from the host's `src/lib/api.server.ts`. In every framework the host app keeps its code in `src/`, since the copied rules name its folders there (`src/lib`, `src/server`, `src/e2e`, `src/landing`).

### TanStack Start

`src/routes/api/$.ts`:

```ts
import { createFileRoute } from "@tanstack/react-router";

import { api } from "../../lib/api.server";

const handler = ({ request }: { request: Request }) => api.handler(request);

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: { GET: handler, POST: handler, PATCH: handler, PUT: handler, DELETE: handler },
  },
});
```

### Next.js

`src/app/api/[...all]/route.ts`, in the App Router. The Pages Router can't serve the route `init` writes for it, so the spec uses the App Router.

```ts
import { toNextJsHandler } from "@betterapi/betterapi/next-js";

import { api } from "@/lib/api.server";

export const { GET, POST, PATCH, PUT, DELETE } = toNextJsHandler(api.handler);
```

### React Router v7

React Router's own default folder is `app/`, so `react-router.config.ts` sets `appDirectory: "src"`.

`src/routes/api.$.ts`, a resource route whose `loader` answers `GET` and whose `action` every other method:

```ts
import { api } from "../lib/api.server";

export function loader({ request }: { request: Request }) {
  return api.handler(request);
}

export function action({ request }: { request: Request }) {
  return api.handler(request);
}
```

React Router serves only the routes `src/routes.ts` lists, so the route is registered there, `route("api/*", "routes/api.$.ts")`, unless `src/routes.ts` lists the folder's routes with `flatRoutes()`.

### Astro

`src/pages/api/[...all].ts`:

```ts
import type { APIRoute } from "astro";

import { api } from "../../lib/api.server";

// Astro would render the route at build time; the API answers each request.
export const prerender = false;

export const ALL: APIRoute = async (ctx) => api.handler(ctx.request);
```

`astro dev` serves it as it is. `astro build` needs a server adapter, such as `@astrojs/node`.

### Running the packages from source, and the e2e mode

Whatever the framework, the host app does two things, which the spec's host-app subsection words for the one chosen:
- **It turns on the `@<app>/source` condition,** on the client and the server, so it runs the packages' `src/` with no build ([architecture.md](architecture.md#2-monorepo-layout-spec-92)).
- **Its `dev:e2e` script** serves the e2e API, `src/e2e/api.server.ts`, wherever the app imports `src/lib/api.server.ts`, on a port of its own. The swap is off in every other command, so the production build never holds the fakes.

| Framework | The source condition | `dev:e2e` | The swap |
| --- | --- | --- | --- |
| TanStack Start | `vite.config.ts`: `resolve.conditions` and `ssr.resolve.conditions`, each ahead of Vite's defaults (`defaultClientConditions`, `defaultServerConditions`) | `vite dev --mode e2e --port <port>` | A small `enforce: "pre"` plugin in `vite.config.ts`, active only when `mode` is `e2e` |
| React Router v7 | As TanStack Start | `react-router dev --mode e2e --port <port>` | As TanStack Start |
| Astro | The same settings, under `vite` in `astro.config.mjs` | `astro dev --mode e2e --port <port>` | The same plugin, in `vite.plugins`. Astro's config isn't handed the mode, so the plugin reads it in its `config` hook |
| Next.js | `next.config.ts`'s `webpack` function: `config.resolve.conditionNames = ["@<app>/source", "..."]`. Turbopack documents no setting for a custom condition (checked 2026-12-23), so `dev` and `build` both pass `--webpack` | `APP_MODE=e2e next dev --webpack --port <port>`. Next.js has no `--mode` | webpack's `NormalModuleReplacementPlugin` in the same function, added only when `APP_MODE` is `e2e`, with a `distDir` of its own so it can run beside the dev server |

Phase 0 proves both for the chosen framework: an edit in `packages/` reaches the page with no build, and a seeded account signs in under `dev:e2e`.

**Skin stylesheets, when users choose a skin.** ui-kit's example collects a stylesheet URL per skin with `import.meta.glob`, which is Vite's: TanStack Start, React Router and Astro use it as it is. Next.js has no such glob, so the host builds each skin's stylesheet with Tailwind's CLI into `public/skins/` and writes the map of names to URLs by hand.

### The frameworks not offered

| Framework | Route file, or mount |
| --- | --- |
| Remix | `app/routes/api.$.ts`, as React Router v7's, served by its name |
| Nuxt, Nitro | `server/api/[...all].ts` |
| SvelteKit | `src/hooks.server.ts`, which hands a request under the base path to the API and any other to the app |
| Solid Start | `src/routes/api/*api.ts` |
| Hono | `app.all("/api/*", (c) => api.handler(c.req.raw))` |
| Elysia | `app.all("/api/*", ({ request }) => api.handler(request))` |
| Express | `app.all("/api/*splat", toNodeHandler(api))`, before any body parser, with `toNodeHandler` from `@betterapi/betterapi/node` |
| Fastify | The API's routes in a plugin of their own, whose content-type parser leaves the body for the API, handing Fastify's raw request and response to `toNodeHandler(api)` |

### Environment variables

The API reads `API_SECRET` and `API_URL` from `process.env`. Next.js and TanStack Start load `.env` into it, as do Nuxt, Nitro and Solid Start. Astro and React Router don't, so the host's `dev` script starts with `.env` loaded: `bun --env-file=.env run dev`.

### Check it

With the app running, `curl http://localhost:3000/api/ok` answers `{ "ok": true }`.
