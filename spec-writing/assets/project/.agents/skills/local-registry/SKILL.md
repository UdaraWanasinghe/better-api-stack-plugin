---
name: local-registry
description: Publishes this repository's packages to the local Verdaccio registry (`bun run local-registry`, scripts/local-registry.ts) so apps in other repositories can install them, picks up a package republished there with `bun run refresh-local-deps`, or changes how either script stages, publishes or refreshes a package.
metadata:
  internal: true
---

# Local registry

`bun run local-registry [--package <name>] [--build] [--registry <url>] [--dry-run]` (`scripts/local-registry.ts`) publishes `packages/*`, `@<scope>/<app>-plugin` and `@<scope>/<app>-ui`, to a local Verdaccio (default `http://localhost:4873`), so apps in other repositories install them as a real consumer would. Nothing in this one needs it: the host app, the example app when the project has one, and `docs-examples` depend on the packages as `workspace:*`, and the apps run them from source. `--package` takes a package's name or its directory. It stages a copy of each package with `private` dropped, its `catalog:` and `workspace:` ranges resolved, and any source condition (`@<name>/source`) stripped from its `exports`, so an app always loads the `dist` and no tracked `package.json` changes. It unpublishes then republishes the same version, and clears Bun's install cache. It publishes what `files` lists and refuses a package with no `dist`, so pass `--build` or build first. The token comes from `$LOCAL_REGISTRY_TOKEN`, else from `~/.npmrc`'s entry for the registry; the script's header says how to register one.

A republish keeps the version, so a plain `bun install` keeps the old copy. `bun run refresh-local-deps [--root <dir>] [--registry <url>] [--dry-run] [--re-resolve]` (`scripts/refresh-local-deps.ts`) picks it up: for each `bun.lock` entry under a scope `scripts/local-scopes.ts` names (better-api's and the UI kits', and this repository's own), it patches the integrity and dependencies from the registry, deletes the installed and cached copies, and runs `bun install`. It stops before writing when a republished package needs a lockfile entry or range it can't patch; `--re-resolve` lets Bun re-resolve instead. `--root` names another directory with a lockfile of its own, such as an app in another repository; every workspace here, the example app included, shares the root's.

`bun install` fails with `ConnectionRefused` while Verdaccio is down. Neither script runs during a security review (the `security-auditing` skill). A gap in a package installed from the registry goes upstream, never a patched copy here (`AGENTS.md`, Dependencies).
