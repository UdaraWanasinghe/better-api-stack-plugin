# Frameworks better-api supports

The list comes from better-api's CLI, `better-api/packages/cli/src/commands/init/configs/frameworks.config.ts`, as it stood on 2026-11-12. Check that file for the current list. How better-api mounts in each framework is in `better-api/docs/getting-started/frameworks.mdx`. Before writing the spec's host-app section, read the chosen framework's section there and its entry in that config file.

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

For a framework that renders the kits, only the host app and the example app change; the plugin, the UI package, the docs site and the rules don't. The options above say what the other frameworks change. Keep it that way: a framework detail that leaks into `<app>-plugin` or `<app>-ui` is a needless link. Framework-dependent sections:
- the host app's composition file, and where the API handler mounts;
- the route table, page guards, and how server rendering reads data in-process;
- the example app;
- e2e, which runs against the example.
