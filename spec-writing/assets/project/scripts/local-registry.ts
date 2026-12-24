/**
 * Publishes workspace packages to a local registry (Verdaccio), so an app in
 * another repository can install one of `packages/*` the way a real consumer
 * would — `bun add @<scope>/<package>` resolving to this checkout's build
 * instead of 404ing.
 *
 *   bun run local-registry [--package <name>] [--build] [--registry <url>] [--dry-run]
 *   bun run local-registry --build
 *   bun run local-registry --package <directory>
 *   bun run local-registry --package @<scope>/<package> --build
 *
 * Mirrors better-api's and ui-kit's `scripts/local-registry.ts`. Nothing in it
 * names a package, so it works unchanged in any repository whose packages are
 * `packages/*`. Two things stop a plain `bun publish` from working here, so
 * this script publishes from a staging copy (`stage-package.ts`) rather than
 * from the package directory:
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

import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import type { Manifest } from "./stage-package";
import { readCatalogs, stageFiles, stageManifest } from "./stage-package";

const SOURCE_ROOT = resolve(import.meta.dir, "..");
const DEFAULT_REGISTRY = "http://localhost:4873";
const USAGE =
  "usage: bun run local-registry [--package <name>] [--build] [--registry <url>] [--dry-run]";

/**
 * Prints an error and ends the run with code 1.
 *
 * @param message - what went wrong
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
 * @param registry - the registry URL being published to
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
 * @param registry - the registry URL being published to
 * @param token - the bearer token to present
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
 * @param registry - the registry URL being published to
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
 * @param command - the command and its arguments
 * @param cwd - the directory to run it in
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
 * @param command - the command and its arguments
 * @param cwd - the directory to run it in
 */
async function runQuietly(command: string[], cwd: string): Promise<void> {
  await Bun.spawn(command, {
    cwd,
    stdio: ["ignore", "ignore", "ignore"],
  }).exited;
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

const catalogs = await readCatalogs(SOURCE_ROOT);
const directories = (
  await readdir(join(SOURCE_ROOT, "packages"), { withFileTypes: true })
)
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

// Read before staging any package: a `workspace:*` range needs the version of
// the package it points at.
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

// Bun's cached packument still describes the previous publish of the same
// version, and would omit a dependency declared since. Bun can't evict one
// package, so the whole cache goes.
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
