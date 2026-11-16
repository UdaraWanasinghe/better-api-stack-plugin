// Node's `fs`, not `Bun.file`: Vite loads this from landing's config under
// Node, and a resolver has to answer synchronously.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * The packages that export a `dev-source` condition of their own without
 * shipping the `src/` it points at: better-call's `./error` maps it to
 * `./src/error.ts`. The tests and landing resolve with this repo's `dev-source`
 * condition, so they send these packages to their build instead. Their
 * importers are other packages' builds, such as `@betterapi/core`'s.
 */
export const DIST_ONLY_PACKAGES = ["better-call"];

const NAMES = DIST_ONLY_PACKAGES.join("|");

/** Matches an import of one of {@link DIST_ONLY_PACKAGES}, or a subpath of one. */
export const DIST_ONLY_FILTER = new RegExp(`^(?:${NAMES})(?:/|$)`);

/**
 * Matches the quoted specifier of such an import in a module's text, such as
 * `"better-call/error"`: the quote is group 1 and the specifier group 2.
 */
export const DIST_ONLY_IMPORT = new RegExp(
  `(["'])((?:${NAMES})(?:/[^"']*)?)\\1`,
  "g",
);

/**
 * Picks the target of one `exports` entry for `conditions`, as Node does: the
 * first key, in the entry's own order, that is a condition given, skipping
 * `dev-source`.
 *
 * @param entry - The entry: a path, a condition map or a fallback list.
 * @param conditions - The conditions in force, such as `["import", "default"]`.
 * @returns The path, relative to the package, or `undefined`.
 */
function pickTarget(
  entry: unknown,
  conditions: readonly string[],
): string | undefined {
  if (typeof entry === "string") return entry;
  if (Array.isArray(entry)) {
    for (const item of entry) {
      const target = pickTarget(item, conditions);
      if (target) return target;
    }
    return undefined;
  }
  if (typeof entry !== "object" || entry === null) return undefined;

  for (const [condition, value] of Object.entries(entry)) {
    if (condition === "dev-source" || !conditions.includes(condition)) continue;
    const target = pickTarget(value, conditions);
    if (target) return target;
  }
  return undefined;
}

/**
 * Resolves an import of one of {@link DIST_ONLY_PACKAGES} to its build: the
 * package is looked up in the `node_modules` above the importer, as Node
 * would, and its `exports` read without `dev-source`.
 *
 * @param specifier - The import, such as `better-call/error`.
 * @param importer - The absolute path of the importing file.
 * @param conditions - The conditions in force, such as `["import", "default"]`.
 * @returns The absolute path of the file, or `undefined` when the package or
 *   the subpath isn't found.
 */
export function resolveDistOnly(
  specifier: string,
  importer: string,
  conditions: readonly string[],
): string | undefined {
  const name = DIST_ONLY_PACKAGES.find(
    (pkg) => specifier === pkg || specifier.startsWith(`${pkg}/`),
  );
  if (!name) return undefined;
  const subpath = `.${specifier.slice(name.length)}`;

  for (let dir = dirname(importer); ; dir = dirname(dir)) {
    const root = join(dir, "node_modules", name);
    const manifestPath = join(root, "package.json");
    if (existsSync(manifestPath)) {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        exports?: Record<string, unknown>;
      };
      const target = pickTarget(manifest.exports?.[subpath], conditions);
      return target ? join(root, target) : undefined;
    }
    if (dirname(dir) === dir) return undefined;
  }
}
