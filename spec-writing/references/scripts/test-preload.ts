import { plugin } from "bun";

import { DIST_ONLY_IMPORT, resolveDistOnly } from "./dist-only-packages";
import { UPSTREAM_SCOPES } from "./local-scopes";

/**
 * The builds that import a dist-only package: `@betterapi/core`'s and its
 * plugins', and the UI kits' and plugins built on them, which this
 * repository's tests load from the registry.
 */
const BUILD_IMPORTERS = new RegExp(
  `/node_modules/(?:${UPSTREAM_SCOPES.join("|")})/[^/]+/dist/.+\\.mjs$`,
);

/**
 * This repository's own TypeScript sources, which import better-call too: the
 * plugin's endpoint builder does.
 */
const SOURCE_IMPORTERS =
  /\/(?:packages|examples)\/(?!.*\/node_modules\/).+\.tsx?$/;

/**
 * Rewrites a module's imports of a dist-only package to that package's build.
 *
 * @param path - The module's absolute path.
 * @returns The module's source, its dist-only imports pointing at their builds.
 */
async function rewriteDistOnlyImports(path: string): Promise<string> {
  const source = await Bun.file(path).text();
  return source.replace(
    DIST_ONLY_IMPORT,
    (match, quote: string, specifier: string) => {
      const resolved = resolveDistOnly(specifier, path, [
        "bun",
        "import",
        "default",
      ]);
      return resolved ? `${quote}${resolved}${quote}` : match;
    },
  );
}

// The tests run with `--conditions dev-source`, which a dependency that exports
// that condition without its `src/` can't be loaded with. Bun's runtime plugins
// don't see bare imports in `onResolve`, so the files that import one get it
// rewritten to its build's path as they load.
plugin({
  name: "dist-only packages",
  setup(build) {
    build.onLoad({ filter: BUILD_IMPORTERS }, async ({ path }) => ({
      contents: await rewriteDistOnlyImports(path),
      loader: "js",
    }));
    build.onLoad({ filter: SOURCE_IMPORTERS }, async ({ path }) => ({
      contents: await rewriteDistOnlyImports(path),
      loader: path.endsWith(".tsx") ? "tsx" : "ts",
    }));
  },
});
