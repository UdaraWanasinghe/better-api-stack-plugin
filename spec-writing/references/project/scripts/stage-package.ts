/**
 * Stages a workspace package for the local registry: the manifest to publish
 * and the files that go with it, which `local-registry.ts` publishes.
 */

import { cp, readdir } from "node:fs/promises";
import { join } from "node:path";

/** The dependency fields whose ranges may carry a Bun protocol. */
const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;

/** Files a package ships beyond whatever its `files` field lists. */
const ALWAYS_INCLUDED = /^(README|LICEN[CS]E)/i;

/** The fields of a `package.json` that staging reads. */
export type Manifest = {
  name?: string;
  version?: string;
  private?: boolean;
  files?: string[];
} & Record<string, unknown>;

/** The version ranges the root `package.json` declares once for every workspace. */
export type Catalogs = {
  /** The unnamed catalog, addressed as `catalog:`. */
  default: Record<string, string>;
  /** Named catalogs, addressed as `catalog:<name>`. */
  named: Record<string, Record<string, string>>;
};

/**
 * Reads the root `package.json`'s catalog definitions.
 *
 * Bun accepts them at the top level — where this repo declares them — as well
 * as under `workspaces.catalog` / `workspaces.catalogs`, so both spellings are
 * read and the `workspaces` one wins, as it does for Bun.
 *
 * @param repositoryRoot - the repository's root, which holds the `package.json`
 * @returns The default catalog and the named ones, each mapping package name to
 *   version range.
 */
export async function readCatalogs(repositoryRoot: string): Promise<Catalogs> {
  const root = (await Bun.file(
    join(repositoryRoot, "package.json"),
  ).json()) as {
    catalog?: Record<string, string>;
    catalogs?: Record<string, Record<string, string>>;
    workspaces?: {
      catalog?: Record<string, string>;
      catalogs?: Record<string, Record<string, string>>;
    };
  };

  return {
    default: root.workspaces?.catalog ?? root.catalog ?? {},
    named: root.workspaces?.catalogs ?? root.catalogs ?? {},
  };
}

/**
 * Resolves one dependency range into something a registry will accept.
 *
 * `workspace:` resolves to the version of the workspace package it points at;
 * `catalog:` and `catalog:<name>` are looked up in the root catalogs, and the
 * entry found there is resolved again in case it is itself a `workspace:`
 * range. Anything else is already a plain range and passes through.
 *
 * @param dependency - the package name being depended on
 * @param range - the declared range, possibly protocol-prefixed
 * @param catalogs - the root catalog definitions
 * @param versions - workspace package name → its `version`
 * @returns A concrete version range.
 * @throws When a protocol names an entry that does not exist, rather than
 *   publishing a manifest that cannot be installed.
 */
function resolveRange(
  dependency: string,
  range: string,
  catalogs: Catalogs,
  versions: Map<string, string>,
): string {
  if (range.startsWith("workspace:")) {
    return resolveWorkspaceRange(dependency, range, versions);
  }
  if (range.startsWith("catalog:")) {
    const entry = lookUpCatalog(dependency, range, catalogs);
    return resolveRange(dependency, entry, catalogs, versions);
  }
  return range;
}

/**
 * Turns a `workspace:` range into the version of the package it points at.
 *
 * @param dependency - the package name being depended on
 * @param range - the `workspace:`-prefixed range
 * @param versions - workspace package name → its `version`
 * @returns The concrete range, keeping any operator the protocol carried.
 * @throws When the dependency is not a workspace package.
 */
function resolveWorkspaceRange(
  dependency: string,
  range: string,
  versions: Map<string, string>,
): string {
  const version = versions.get(dependency);
  if (!version) {
    throw new Error(
      `\`${dependency}\` is declared \`${range}\` but is not a workspace package`,
    );
  }
  // `workspace:*` pins the version built here; `workspace:^` and friends keep
  // their operator.
  const suffix = range.slice("workspace:".length);
  return suffix === "*" || suffix === "" ? version : `${suffix}${version}`;
}

/**
 * Reads the range a `catalog:` reference stands for.
 *
 * @param dependency - the package name being depended on
 * @param range - the `catalog:`-prefixed range, optionally naming a catalog
 * @param catalogs - the root catalog definitions
 * @returns The range recorded in that catalog, itself possibly protocol-prefixed.
 * @throws When the catalog or the entry within it does not exist.
 */
function lookUpCatalog(
  dependency: string,
  range: string,
  catalogs: Catalogs,
): string {
  const name = range.slice("catalog:".length);
  const catalog = name === "" ? catalogs.default : catalogs.named[name];
  if (!catalog) {
    throw new Error(`no catalog named \`${name}\` for \`${dependency}\``);
  }
  const resolved = catalog[dependency];
  if (!resolved) {
    const which = name === "" ? "default" : `\`${name}\``;
    throw new Error(`\`${dependency}\` is not in the ${which} catalog`);
  }
  return resolved;
}

/**
 * Checks whether an export condition points the workspace at a package's
 * `src/`, by the `@<name>/source` convention ui-kit's `@ui-kit/source` follows.
 *
 * @param condition - a key of an `exports` condition map
 * @returns True if it's a source condition; false otherwise.
 */
function isSourceCondition(condition: string): boolean {
  return condition.endsWith("/source");
}

/**
 * Removes every source condition from an `exports` map, at any depth.
 *
 * Inside the workspace the condition resolves a package to its source. A
 * published copy doesn't keep it: an app that turned the condition on would
 * otherwise be sent to the `src/` this package ships, which would compile under
 * the app's settings instead of loading the build.
 *
 * @param exports - an `exports` value: a path, a condition map or a subpath map
 * @returns The same value without the condition.
 */
function withoutSourceCondition(exports: unknown): unknown {
  if (typeof exports !== "object" || exports === null) return exports;
  if (Array.isArray(exports)) return exports.map(withoutSourceCondition);

  const stripped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(exports)) {
    if (isSourceCondition(key)) continue;
    stripped[key] = withoutSourceCondition(value);
  }
  return stripped;
}

/**
 * Builds the manifest to publish: the package's own, with `private` dropped,
 * every dependency range resolved to something installable, and its exports
 * pointing at the build only.
 *
 * @param manifest - the package's real `package.json`, left unmodified
 * @param catalogs - the root catalog definitions
 * @param versions - workspace package name → its `version`
 * @returns A new manifest object, safe to serialize into the staging directory.
 */
export function stageManifest(
  manifest: Manifest,
  catalogs: Catalogs,
  versions: Map<string, string>,
): Manifest {
  const staged: Manifest = { ...manifest };
  // The registry is local and throwaway; every package has to land in it,
  // though each is marked private for npmjs' benefit.
  delete staged.private;
  if (staged.exports !== undefined) {
    staged.exports = withoutSourceCondition(staged.exports);
  }

  for (const field of DEPENDENCY_FIELDS) {
    const deps = manifest[field] as Record<string, string> | undefined;
    if (!deps) continue;

    const resolved: Record<string, string> = {};
    for (const [dependency, range] of Object.entries(deps)) {
      resolved[dependency] = resolveRange(
        dependency,
        range,
        catalogs,
        versions,
      );
    }
    staged[field] = resolved;
  }

  return staged;
}

/**
 * Copies what the package ships into the staging directory: whatever its
 * `files` field lists, plus a README or licence.
 *
 * @param packageRoot - the package's directory in the workspace
 * @param manifest - the package's `package.json`
 * @param staging - the staging directory to copy into
 * @throws When the package has no `dist`, which every export points into.
 */
export async function stageFiles(
  packageRoot: string,
  manifest: Manifest,
  staging: string,
): Promise<void> {
  const entries = await readdir(packageRoot);
  if (!entries.includes("dist")) {
    throw new Error("no dist/ — run `bun run build` first, or pass `--build`");
  }

  const shipped = new Set(manifest.files ?? ["dist"]);
  for (const entry of entries) {
    if (!shipped.has(entry) && !ALWAYS_INCLUDED.test(entry)) continue;
    await cp(join(packageRoot, entry), join(staging, entry), {
      recursive: true,
    });
  }
}
