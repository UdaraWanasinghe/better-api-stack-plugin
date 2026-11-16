/**
 * The npm scopes this repository installs from the local registry, which
 * `refresh-local-deps.ts` refreshes and `test-preload.ts` rewrites the builds
 * of.
 */

import { readdir } from "node:fs/promises";
import { join } from "node:path";

/**
 * The scopes better-api and the UI kits and plugins built on it publish
 * under: `@betterapi` for better-api's packages, `@aureusapps` for ui-kit,
 * auth-ui, admin-ui, organization-ui, vault-ui and better-billing's.
 */
export const UPSTREAM_SCOPES = ["@betterapi", "@aureusapps"] as const;

/**
 * Reads the scopes this repository's own packages publish under, from each
 * `packages/*\/package.json`'s `name`.
 *
 * An example app outside the workspace installs those packages from the
 * registry, as an app would, so its lockfile holds them beside the upstream
 * ones. A package without a scope, or a folder without a manifest, adds none.
 *
 * @param repositoryRoot - the repository's root, which holds `packages/`
 * @returns The scopes, each once, such as `["@acme"]`.
 */
export async function readOwnScopes(repositoryRoot: string): Promise<string[]> {
  const packagesDirectory = join(repositoryRoot, "packages");
  const entries = await readdir(packagesDirectory, {
    withFileTypes: true,
  }).catch(() => []);
  const scopes = new Set<string>();
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const manifest = Bun.file(
      join(packagesDirectory, entry.name, "package.json"),
    );
    if (!(await manifest.exists())) continue;
    const { name } = (await manifest.json()) as { name?: string };
    if (name?.startsWith("@")) scopes.add(name.slice(0, name.indexOf("/")));
  }
  return [...scopes];
}
