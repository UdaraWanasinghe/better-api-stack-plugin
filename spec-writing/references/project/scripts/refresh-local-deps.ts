/**
 * Refreshes the packages this repository installs from the local registry
 * (Verdaccio) once `bun run local-registry` has republished them in
 * better-api, a UI kit, or this repository itself.
 *
 *   bun run refresh-local-deps [--root <dir>] [--registry <url>] [--dry-run] [--re-resolve]
 *
 * A republish keeps the version, so a plain `bun install` goes on installing
 * the old copy: `bun.lock` still pins the old `sha512` and dependency lists,
 * and `node_modules` still holds the old files under the same version. For
 * every `bun.lock` entry downloaded from the registry under one of the local
 * scopes (`local-scopes.ts`), this rewrites the integrity and dependency lists
 * from the registry's packument, deletes the package's installed copies (the
 * isolated linker's `node_modules/.bun/<scope>+<name>@*`, the hoisted one's
 * `node_modules/<name>`) and its copies in Bun's install cache, and runs
 * `bun install`.
 *
 * Entries are patched in place, never dropped: one entry missing makes Bun
 * ignore the whole lockfile and re-resolve every package to its newest
 * matching version. A republished package that now declares a dependency the
 * lockfile has no entry for, or a range its locked copy misses, can't be
 * patched that way, so the script stops before writing anything and names it.
 * `--re-resolve` goes ahead anyway and lets Bun re-resolve the lockfile.
 *
 * `--root` names the directory whose `bun.lock` and `node_modules` to
 * refresh, resolved from the working directory; it defaults to the
 * repository's root. Every workspace shares the root's lockfile, so only
 * an app in another repository needs it.
 */

import { lstat, readdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { readOwnScopes, UPSTREAM_SCOPES } from "./local-scopes";

const REPOSITORY_ROOT = resolve(import.meta.dir, "..");
const DEFAULT_REGISTRY = "http://localhost:4873";
const USAGE =
  "usage: bun run refresh-local-deps [--root <dir>] [--registry <url>] [--dry-run] [--re-resolve]";

/** The scopes installed from the registry: the upstream ones, and this repository's own. */
const LOCAL_SCOPES = [
  ...new Set([...UPSTREAM_SCOPES, ...(await readOwnScopes(REPOSITORY_ROOT))]),
];

/** The metadata fields a lockfile entry copies from the packument, in Bun's order. */
const DEPENDENCY_FIELDS = [
  "dependencies",
  "optionalDependencies",
  "peerDependencies",
  "optionalPeers",
] as const;

type Meta = Record<string, unknown>;

/** A registry package's `bun.lock` entry: `[name@version, tarball, meta, integrity]`. */
type Entry = [string, string, Meta, string];

/** Any `bun.lock` entry: a registry package's, or a workspace's `[name@workspace:path]`. */
type AnyEntry = [string, ...unknown[]];

type Version = {
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  dist?: { integrity?: string };
};

type Packument = { versions?: Record<string, Version> };

/**
 * Prints an error and ends the run with code 1.
 *
 * @param message - what went wrong
 */
function fail(message: string): never {
  console.error(`refresh-local-deps: ${message}`);
  process.exit(1);
}

/**
 * Splits a lockfile key into the package names along its path, keeping a
 * scoped name whole: `@scope/outer/@scope/inner` is `@scope/inner` nested
 * under `@scope/outer`.
 *
 * @param key - the entry's key in `packages`
 * @returns The names, outermost first.
 */
function namesOf(key: string): string[] {
  const names: string[] = [];
  const parts = key.split("/");
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index] as string;
    names.push(part.startsWith("@") ? `${part}/${parts[++index]}` : part);
  }
  return names;
}

/**
 * Finds the entry Bun would link for `dependency` when installed by the
 * package at `key`: its own nested copy first, then each ancestor's, then the
 * hoisted one.
 *
 * @param entries - every entry in `packages`, by key
 * @param key - the key of the package declaring the dependency
 * @param dependency - the dependency's name
 * @returns The entry, or `undefined` when the lockfile has none.
 */
function linkedEntry(
  entries: Map<string, AnyEntry>,
  key: string,
  dependency: string,
): AnyEntry | undefined {
  const path = namesOf(key);
  for (let depth = path.length; depth >= 0; depth -= 1) {
    const entry = entries.get([...path.slice(0, depth), dependency].join("/"));
    if (entry) return entry;
  }
  return undefined;
}

/**
 * The entry's metadata with its dependency lists taken from `version`,
 * keeping whatever else Bun recorded (`bin`, `os`, `cpu`) after them.
 *
 * @param meta - the metadata the lockfile holds now
 * @param version - the packument's record of the same version
 * @returns The metadata to write.
 */
function refreshedMeta(meta: Meta, version: Version): Meta {
  // Bun writes every list sorted by name, whatever order the packument has.
  const sorted = (ranges: Record<string, string> = {}) =>
    Object.fromEntries(
      Object.entries(ranges).sort(([a], [b]) => (a < b ? -1 : 1)),
    );
  const peers = sorted(version.peerDependencies);
  const optionalPeers = Object.keys(peers).filter(
    (peer) => version.peerDependenciesMeta?.[peer]?.optional,
  );
  const fields: Meta = {
    dependencies: sorted(version.dependencies),
    optionalDependencies: sorted(version.optionalDependencies),
    peerDependencies: peers,
    optionalPeers,
  };
  const next: Meta = {};
  for (const field of DEPENDENCY_FIELDS) {
    const value = fields[field] as object | undefined;
    if (value && Object.keys(value).length > 0) next[field] = value;
  }
  for (const [field, value] of Object.entries(meta)) {
    if (!(DEPENDENCY_FIELDS as readonly string[]).includes(field)) {
      next[field] = value;
    }
  }
  return next;
}

/**
 * Formats a value the way `bun.lock` writes one on a single line:
 * `{ "a": "1", "b": ["c", "d"] }`.
 *
 * @param value - a string, array or plain object
 * @returns Its inline JSON.
 */
function inline(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(inline).join(", ")}]`;
  if (value && typeof value === "object") {
    const fields = Object.entries(value).map(
      ([key, field]) => `${JSON.stringify(key)}: ${inline(field)}`,
    );
    return fields.length === 0 ? "{}" : `{ ${fields.join(", ")} }`;
  }
  return JSON.stringify(value);
}

/**
 * Runs a command with its output on this terminal.
 *
 * @param command - the command and its arguments
 * @param cwd - the directory to run it in
 * @throws When the command exits with a code other than 0.
 */
async function run(command: string[], cwd: string): Promise<void> {
  const exitCode = await Bun.spawn(command, {
    cwd,
    stdio: ["inherit", "inherit", "inherit"],
  }).exited;
  if (exitCode !== 0) {
    throw new Error(`\`${command.join(" ")}\` exited with code ${exitCode}`);
  }
}

let options: {
  root?: string;
  registry?: string;
  "dry-run"?: boolean;
  "re-resolve"?: boolean;
};
try {
  ({ values: options } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      root: { type: "string" },
      registry: { type: "string" },
      "dry-run": { type: "boolean" },
      "re-resolve": { type: "boolean" },
    },
    strict: true,
    allowPositionals: false,
  }));
} catch (error) {
  fail(`${error instanceof Error ? error.message : String(error)}\n${USAGE}`);
}

const SOURCE_ROOT = resolve(options.root ?? REPOSITORY_ROOT);
const registry = (options.registry ?? DEFAULT_REGISTRY).replace(/\/$/, "");
const dryRun = options["dry-run"] ?? false;
const reResolve = options["re-resolve"] ?? false;

const lockfile = Bun.file(join(SOURCE_ROOT, "bun.lock"));
if (!(await lockfile.exists())) fail(`no bun.lock in ${SOURCE_ROOT}`);
const lockText = await lockfile.text();
const lines = lockText.split("\n");

// The root's `overrides` pin a package for every dependent, whatever range a
// dependent declares, so its locked copy is the one the root chose.
const overridden = new Set(
  Object.keys(
    (Bun.JSONC.parse(lockText) as { overrides?: Record<string, string> })
      .overrides ?? {},
  ),
);

// One entry per line in `packages`, the file's last section. The entry's
// array is read as JSONC: Bun writes trailing commas inside one too, such as
// libsql's `"os": [ "linux", "win32", "darwin", ]`.
const ENTRY_LINE = /^(\s+)("(?:[^"\\]|\\.)+"): (\[.*\]),$/;
const packagesStart = lines.indexOf('  "packages": {');
if (packagesStart === -1) fail("bun.lock has no packages section");
const entries = new Map<string, AnyEntry>();
const local: { line: number; key: string; entry: Entry }[] = [];
for (let index = packagesStart + 1; index < lines.length; index += 1) {
  const match = ENTRY_LINE.exec(lines[index] as string);
  if (!match) continue;
  const key = JSON.parse(match[2] as string) as string;
  const entry = Bun.JSONC.parse(match[3] as string) as AnyEntry;
  entries.set(key, entry);
  const tarball = entry[1];
  if (
    entry.length === 4 &&
    typeof tarball === "string" &&
    LOCAL_SCOPES.some((scope) => tarball.startsWith(`${registry}/${scope}/`))
  ) {
    local.push({ line: index, key, entry: entry as Entry });
  }
}

if (local.length === 0) {
  console.log(`bun.lock installs nothing from ${registry}.`);
  process.exit(0);
}

const packuments = new Map<string, Packument>();

/**
 * Fetches a package's packument, once per run, ending the run when the
 * registry doesn't answer with one.
 *
 * @param name - the package's name, with its scope
 * @returns The packument.
 */
async function packumentOf(name: string): Promise<Packument> {
  const cached = packuments.get(name);
  if (cached) return cached;
  const response = await fetch(`${registry}/${name.replace("/", "%2f")}`);
  if (!response.ok) {
    fail(`${registry} answered ${response.status} for ${name}`);
  }
  const packument = (await response.json()) as Packument;
  packuments.set(name, packument);
  return packument;
}

const changed: string[] = [];
const unresolvable: string[] = [];
const names = new Set<string>();
for (const item of local) {
  const [spec, tarball, meta, integrity] = item.entry;
  const at = spec.lastIndexOf("@");
  const name = spec.slice(0, at);
  const versionNumber = spec.slice(at + 1);
  names.add(name);

  const version = (await packumentOf(name)).versions?.[versionNumber];
  if (!version?.dist?.integrity) {
    fail(`${registry} no longer serves ${spec}`);
  }
  const nextMeta = refreshedMeta(meta, version);
  const nextIntegrity = version.dist.integrity;

  // A required peer needs an entry too, but Bun only warns when its locked
  // copy misses the range, so only a dependency's range is checked.
  const peers = Object.entries(version.peerDependencies ?? {}).filter(
    ([peer]) => !version.peerDependenciesMeta?.[peer]?.optional,
  );
  const required = [
    ...Object.entries(version.dependencies ?? {}).map(
      ([dependency, range]) => [dependency, range, true] as const,
    ),
    ...peers.map(([peer, range]) => [peer, range, false] as const),
  ];
  for (const [dependency, range, checkRange] of required) {
    const linked = linkedEntry(entries, item.key, dependency);
    const linkedVersion = linked?.[0].slice(linked[0].lastIndexOf("@") + 1);
    if (!linked) {
      unresolvable.push(`${spec} → ${dependency}@${range}: no entry`);
    } else if (
      checkRange &&
      !overridden.has(dependency) &&
      linked.length === 4 &&
      /^[\d^~<>=*xX\s|.-]/.test(range) &&
      !Bun.semver.satisfies(linkedVersion as string, range)
    ) {
      unresolvable.push(
        `${spec} → ${dependency}@${range}: locked at ${linkedVersion}`,
      );
    }
  }

  if (inline(nextMeta) === inline(meta) && nextIntegrity === integrity) {
    continue;
  }
  changed.push(
    `${item.key}${nextIntegrity === integrity ? " (dependencies)" : ""}`,
  );
  const indent = (
    ENTRY_LINE.exec(lines[item.line] as string) as RegExpExecArray
  )[1];
  lines[item.line] =
    `${indent}${JSON.stringify(item.key)}: ${inline([spec, tarball, nextMeta, nextIntegrity])},`;
}

console.log(
  `${local.length} entr${local.length === 1 ? "y" : "ies"} from ${registry}, ${changed.length} republished since locked:`,
);
for (const key of changed) console.log(`  ~ ${key}`);

if (unresolvable.length > 0) {
  const message =
    "these dependencies need resolving, which makes Bun re-resolve the whole lockfile:\n" +
    unresolvable.map((line) => `  ${line}`).join("\n");
  if (!reResolve) fail(`${message}\npass --re-resolve to let it.`);
  console.warn(`${message}\nre-resolving, as --re-resolve asked.`);
}

if (dryRun) {
  console.log("--dry-run: nothing written or installed.");
  process.exit(0);
}

if (changed.length > 0) await Bun.write(lockfile, lines.join("\n"));

// Bun keeps an installed copy whose version matches, whatever its checksum.
// Every local package goes, changed or not: a copy installed before an
// earlier patch may be stale too.
const store = join(SOURCE_ROOT, "node_modules", ".bun");
const storePrefixes = [...names].map((name) => `${name.replace("/", "+")}@`);
const installed = (await readdir(store).catch(() => []))
  .filter((directory) =>
    storePrefixes.some((prefix) => directory.startsWith(prefix)),
  )
  .map((directory) => join(store, directory));
for (const name of names) {
  const hoisted = join(SOURCE_ROOT, "node_modules", name);
  const stats = await lstat(hoisted).catch(() => undefined);
  if (stats?.isDirectory()) installed.push(hoisted);
}
for (const directory of installed) {
  await rm(directory, { recursive: true, force: true });
}

// Bun's install cache keeps a packument under `<scope>/<name>` and the
// extracted tarball under `<scope>/<name>@<version>@@<registry>...`.
const cache = (
  await Bun.$`bun pm cache`.cwd(SOURCE_ROOT).quiet().text()
).trim();
for (const name of names) {
  const [scope, base] = name.split("/") as [string, string];
  const cached = await readdir(join(cache, scope)).catch(() => []);
  for (const directory of cached) {
    if (directory === base || directory.startsWith(`${base}@`)) {
      await rm(join(cache, scope, directory), { recursive: true, force: true });
    }
  }
}

console.log(
  `removed ${installed.length} installed cop${installed.length === 1 ? "y" : "ies"} and the cached ones; installing.\n`,
);
await run(["bun", "install"], SOURCE_ROOT);
