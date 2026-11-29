/**
 * Publishes workspace packages to a local registry (Verdaccio), so an app
 * outside this repository, such as the example app when there is one, can
 * install one of `packages/*` the way a real consumer would — `bun add
 * @<scope>/<package>` resolving to this checkout's build instead of 404ing.
 *
 *   bun run local-registry [--package <name>] [--build] [--registry <url>] [--dry-run]
 *   bun run local-registry --build
 *   bun run local-registry --package <directory>
 *   bun run local-registry --package @<scope>/<package> --build
 *
 * Mirrors better-api's and ui-kit's `scripts/local-registry.ts`. Nothing in it
 * names a package, so it works unchanged in any repository whose packages are
 * `packages/*`. Two things stop a plain `bun publish` from working here, so
 * this script publishes from a staging copy rather than from the package
 * directory:
 *
 * 1. Every package is `private: true`, which `bun publish` refuses outright.
 * 2. Their dependencies use Bun's `catalog:` and `workspace:` protocols, which
 *    only resolve inside the workspace — and the staging copy is outside it.
 *
 * The staged `exports` drop any source condition, such as `@<app>/source`,
 * so an app always loads the package's build.
 *
 * Staging keeps the repository untouched: nothing here rewrites a tracked
 * `package.json`, so an interrupted run cannot leave the working tree dirty or
 * a package accidentally publishable.
 *
 * It publishes what `files` lists — `dist` and `src` — so run `bun run build`
 * first, or pass `--build`. A package without a `dist` is refused rather than
 * published with exports that point nowhere.
 *
 * Authentication comes from `$LOCAL_REGISTRY_TOKEN`, or failing that from the
 * token `~/.npmrc` holds for the registry. Either way it is written into an
 * `.npmrc` inside the staging directory and thrown away with it. Register once
 * and export the token it returns:
 *
 *   curl -XPUT -H 'Content-type: application/json' \
 *     -d '{"name":"me","password":"me"}' \
 *     http://localhost:4873/-/user/org.couchdb.user:me
 *
 * `npm adduser --registry http://localhost:4873` does the same interactively,
 * and writes the credential to `~/.npmrc`, where this script also looks.
 */

import { cp, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const SOURCE_ROOT = resolve(import.meta.dir, "..");
const DEFAULT_REGISTRY = "http://localhost:4873";
const USAGE =
  "usage: bun run local-registry [--package <name>] [--build] [--registry <url>] [--dry-run]";

/** The dependency fields whose ranges may carry a Bun protocol. */
const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;

/** Files a package ships beyond whatever its `files` field lists. */
const ALWAYS_INCLUDED = /^(README|LICEN[CS]E)/i;

type Manifest = {
  name?: string;
  version?: string;
  private?: boolean;
  files?: string[];
} & Record<string, unknown>;

type Catalogs = {
  /** The unnamed catalog, addressed as `catalog:`. */
  default: Record<string, string>;
  /** Named catalogs, addressed as `catalog:<name>`. */
  named: Record<string, Record<string, string>>;
};

/**
 * Prints an error and ends the run with code 1.
 *
 * @param message - What went wrong.
 */
function fail(message: string): never {
  console.error(`local-registry: ${message}`);
  process.exit(1);
}

/**
 * The key an `.npmrc` files `registry`'s token under.
 *
 * npm keys the credential by origin with the protocol stripped and a trailing
 * slash, so the URL is normalized to that shape rather than used verbatim.
 *
 * @param registry - The registry URL being published to.
 * @returns The key, e.g. `//localhost:4873/:_authToken`.
 */
function tokenKeyFor(registry: string): string {
  return `${registry.replace(/\/?$/, "/").replace(/^https?:/, "")}:_authToken`;
}

/**
 * The `.npmrc` that authenticates `bun publish` against `registry`.
 *
 * The file names the registry with `registry=` as well as carrying the token:
 * `bun publish` only sends an `.npmrc` token for a registry some `.npmrc` names
 * that way. A token line on its own is ignored, whatever `--registry` or
 * `BUN_CONFIG_REGISTRY` say.
 *
 * @param registry - The registry URL being published to.
 * @param token - The bearer token to present.
 * @returns The file's contents, newline-terminated.
 */
function npmrcFor(registry: string, token: string): string {
  const url = registry.replace(/\/?$/, "/");
  return `registry=${url}\n${tokenKeyFor(registry)}=${token}\n`;
}

/**
 * Reads the token `~/.npmrc` holds for `registry`, as `npm adduser` or
 * `npm login` left it.
 *
 * @param registry - The registry URL being published to.
 * @returns The token, or `undefined` when there is no file or no entry.
 */
async function tokenFromUserNpmrc(
  registry: string,
): Promise<string | undefined> {
  const file = Bun.file(join(homedir(), ".npmrc"));
  if (!(await file.exists())) return undefined;

  const prefix = `${tokenKeyFor(registry)}=`;
  const line = (await file.text())
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(prefix));
  return line?.slice(prefix.length) || undefined;
}

/**
 * Runs a command with its output on this terminal, ending the run if it
 * fails.
 *
 * @param command - Argv to run.
 * @param cwd - Directory to run it in.
 */
async function run(command: string[], cwd: string): Promise<void> {
  const exitCode = await Bun.spawn(command, {
    cwd,
    stdio: ["inherit", "inherit", "inherit"],
  }).exited;
  if (exitCode !== 0) {
    fail(`\`${command.join(" ")}\` in ${cwd} exited with code ${exitCode}`);
  }
}

/**
 * Runs a command whose failure is not interesting, swallowing its output.
 *
 * Used for the unpublish that precedes each publish: the package legitimately
 * may not be there yet, and a registry that refuses the removal will refuse the
 * publish too — with a better message.
 *
 * @param command - Argv to run.
 * @param cwd - Directory to run it in.
 */
async function runQuietly(command: string[], cwd: string): Promise<void> {
  await Bun.spawn(command, {
    cwd,
    stdio: ["ignore", "ignore", "ignore"],
  }).exited;
}

/**
 * Reads the root `package.json`'s catalog definitions.
 *
 * Bun accepts them at the top level — where this repo declares them — as well
 * as under `workspaces.catalog` / `workspaces.catalogs`, so both spellings are
 * read and the `workspaces` one wins, as it does for Bun.
 *
 * @returns The default catalog and the named ones, each mapping package name to
 *   version range.
 */
async function readCatalogs(): Promise<Catalogs> {
  const root = (await Bun.file(join(SOURCE_ROOT, "package.json")).json()) as {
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
 * @param dependency - The package name being depended on.
 * @param range - The declared range, possibly protocol-prefixed.
 * @param catalogs - The root catalog definitions.
 * @param versions - Workspace package name → its `version`.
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
 * @param dependency - The package name being depended on.
 * @param range - The `workspace:`-prefixed range.
 * @param versions - Workspace package name → its `version`.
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
 * @param dependency - The package name being depended on.
 * @param range - The `catalog:`-prefixed range, optionally naming a catalog.
 * @param catalogs - The root catalog definitions.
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
 * @param condition - A key of an `exports` condition map.
 * @returns `true` if it's a source condition; `false` otherwise.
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
 * @param exports - An `exports` value: a path, a condition map or a subpath map.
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
 * @param manifest - The package's real `package.json`, left unmodified.
 * @param catalogs - The root catalog definitions.
 * @param versions - Workspace package name → its `version`.
 * @returns A new manifest object, safe to serialize into the staging directory.
 */
function stageManifest(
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
 * @param packageRoot - The package's directory in the workspace.
 * @param manifest - The package's `package.json`.
 * @param staging - The staging directory to copy into.
 * @throws When the package has no `dist`, which every export points into.
 */
async function stageFiles(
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

let options: {
  package?: string;
  build?: boolean;
  registry?: string;
  "dry-run"?: boolean;
};
try {
  ({ values: options } = parseArgs({
    options: {
      package: { type: "string" },
      build: { type: "boolean" },
      registry: { type: "string" },
      "dry-run": { type: "boolean" },
    },
    strict: true,
    allowPositionals: false,
  }));
} catch (error) {
  fail(`${error instanceof Error ? error.message : String(error)}\n${USAGE}`);
}

const registry = options.registry ?? DEFAULT_REGISTRY;
const packageSelector = options.package;
const build = options.build ?? false;
const dryRun = options["dry-run"] ?? false;

const token =
  process.env.LOCAL_REGISTRY_TOKEN || (await tokenFromUserNpmrc(registry));
if (!token && !dryRun) {
  fail(
    `no $LOCAL_REGISTRY_TOKEN, and ~/.npmrc has no token for ${registry} — ` +
      "register once and export the token it returns:\n" +
      `  curl -XPUT -H 'Content-type: application/json' \\\n` +
      `    -d '{"name":"me","password":"me"}' \\\n` +
      `    ${registry.replace(/\/$/, "")}/-/user/org.couchdb.user:me`,
  );
}

const catalogs = await readCatalogs();
const directories = (
  await readdir(join(SOURCE_ROOT, "packages"), { withFileTypes: true })
)
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

// Every package's version, needed before staging any of them: a `workspace:*`
// dependency resolves to the version of the package it points at.
const manifests = new Map<string, Manifest>();
const versions = new Map<string, string>();
for (const directory of directories) {
  const manifest = (await Bun.file(
    join(SOURCE_ROOT, "packages", directory, "package.json"),
  )
    .json()
    .catch(() => null)) as Manifest | null;
  if (!manifest?.name || !manifest.version) continue;
  manifests.set(directory, manifest);
  versions.set(manifest.name, manifest.version);
}

if (manifests.size === 0) {
  fail("no publishable packages found under packages/");
}

let publishManifests = manifests;
if (packageSelector) {
  const selected = [...manifests.entries()].find(
    ([directory, manifest]) =>
      directory === packageSelector || manifest.name === packageSelector,
  );
  if (!selected) {
    fail(
      `no package named \`${packageSelector}\` found under packages/\n${USAGE}`,
    );
  }
  publishManifests = new Map([selected]);
}

if (build) {
  if (packageSelector) {
    const directory = publishManifests.keys().next().value;
    if (!directory) fail("selected package has no directory");
    await run(
      ["bun", "run", "build"],
      join(SOURCE_ROOT, "packages", directory),
    );
  } else {
    await run(["bun", "run", "build"], SOURCE_ROOT);
  }
}

const width = Math.max(
  ...[...publishManifests.values()].map(
    (manifest) => manifest.name?.length ?? 0,
  ),
);
const startedAt = Date.now();
const notes: string[] = [];
let published = 0;

for (const [directory, manifest] of publishManifests) {
  const name = manifest.name as string;
  const packageRoot = join(SOURCE_ROOT, "packages", directory);
  const staging = await mkdtemp(join(tmpdir(), "local-registry-publish-"));

  try {
    const staged = stageManifest(manifest, catalogs, versions);
    await writeFile(
      join(staging, "package.json"),
      `${JSON.stringify(staged, null, 2)}\n`,
    );
    await stageFiles(packageRoot, manifest, staging);

    if (dryRun) {
      notes.push(`- ${name}: staged, not published (--dry-run)`);
    } else {
      // The credential lives here and dies with the staging directory, rather
      // than being written to the user's `~/.npmrc`.
      await writeFile(
        join(staging, ".npmrc"),
        npmrcFor(registry, token as string),
      );
      // Versions here don't move between iterations, so a republish would 409
      // against the copy already stored. Drop it first: on a throwaway registry
      // the point is always to be serving the code that was just built.
      await runQuietly(
        ["bunx", "npm", "unpublish", "--force", name, "--registry", registry],
        staging,
      );
      await run(["bun", "publish", "--registry", registry], staging);
      published += 1;
    }
    console.log(`  ✓ ${name.padEnd(width)}  ${manifest.version}`);
  } catch (error) {
    fail(`${name}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

// Versions don't change between iterations, so Bun's cached packument for a
// package's version still describes the *previous* publish — it resolves
// against stale dependency lists and silently omits anything newly declared.
// Bun exposes no per-package eviction, so the whole cache goes.
if (published > 0) {
  await runQuietly(["bun", "pm", "cache", "rm"], SOURCE_ROOT);
}

const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
console.log(
  `\n${published} package${published === 1 ? "" : "s"} published to ${registry} in ${seconds}s`,
);
if (published > 0) {
  console.log("bun's install cache was cleared so the new copies resolve.");
}
for (const note of notes) {
  console.log(note);
}
