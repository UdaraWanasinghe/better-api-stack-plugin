/**
 * Builds this repository's commercial source releases: zip archives of one
 * commit's tracked files, without git history, in two variants.
 *
 *   bun run release [--variant standard|complete] [--ref <rev>] [--out <dir>] [--verify] [--dry-run]
 *   bun run release --dry-run
 *   bun run release --variant standard --verify
 *   bun run release --ref main --out ~/releases
 *
 * - `standard` is the code that runs the project: no tests, and none of the
 *   Recipes, the instructions for AI coding tools that some license tiers
 *   include (CLAUDE.md, AGENTS.md, DESIGN.md, DOCS.md, PLUGINS.md, REVIEW.md,
 *   SECURITY.md, TEST.md, UNTANGLE.md, MIGRATE_PLUGINS.md and `.claude/`).
 * - `complete` is `standard` with the tests and the Recipes.
 *
 * Neither ships the docs site (`landing/`, `docs/` and `docs-examples/`), this
 * script, or any Markdown but READMEs and the Recipes, which leaves the
 * internal notes (TODO.md, the security reports, the reviews) out of both.
 *
 * Nothing in it is particular to one repository; it finds what to leave out
 * by name.
 *
 * Each variant is built in a staging copy that `git archive` writes, so it
 * holds only tracked files, as committed at `--ref` (`HEAD` by default):
 * uncommitted changes, `node_modules`, `dist` and `.env` are never in it. In
 * the copy, the script
 *
 * 1. rewrites what pointed at the files the variant leaves out: `workspaces`
 *    entries, the steps of `scripts` that run a removed workspace or (in
 *    `standard`) the tests, catalog entries no workspace references any more,
 *    `exports` entries that name only the `dev-source` condition (a
 *    repository's own, unpublished subpath, such as a test helper's), and
 *    (in `standard`) the `[test]` tables of `bunfig.toml`;
 * 2. keeps a test helper that kept code refers to by a relative path — a
 *    package's public `test-utils`, say, which its `exports` and its tsdown
 *    entries name — and warns about any other kept reference to a file left
 *    out, and about README links to one;
 * 3. deletes the rest of what the variant leaves out;
 * 4. regenerates `bun.lock` with `bun install --lockfile-only` once a workspace
 *    or a catalog entry is gone, which needs the registry Bun installs from
 *    (the local Verdaccio) to be up; and
 * 5. zips it to `<out>/<repository>-<variant>-<commit>.zip`, `<out>` being
 *    `../releases`, beside the checkouts, by default.
 *
 * `--verify` installs a copy of the staged tree with a frozen lockfile and runs
 * its `build` and `typecheck` scripts, and in `complete` its `test`, before the
 * zip is written. `--dry-run` stops before the lockfile, lists what each
 * variant leaves out and writes no zip.
 */

import { cp, mkdir, mkdtemp, readdir, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, posix, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

const SOURCE_ROOT = resolve(import.meta.dir, "..");
const REPOSITORY = basename(SOURCE_ROOT);
const USAGE =
  "usage: bun run release [--variant standard|complete] [--ref <rev>] [--out <dir>] [--verify] [--dry-run]";

const VARIANTS = ["standard", "complete"] as const;
type Variant = (typeof VARIANTS)[number];

/** Why a release leaves a file out. */
type Reason = "tests" | "recipes" | "notes" | "docs" | "tooling";
const REASONS: Reason[] = ["tests", "recipes", "notes", "docs", "tooling"];

/** The seller's tooling, by path: this script, which a buyer has no use for. */
const TOOLING_FILES = new Set(["scripts/release.ts"]);

/** The docs site, its pages and the code they include: in neither release. */
const DOCS_DIRECTORIES = new Set(["landing", "docs", "docs-examples"]);

/** The Recipes, by file name, at any depth: only `complete` ships them. */
const RECIPE_FILES = new Set([
  "CLAUDE.md",
  "CLAUDE.local.md",
  "AGENTS.md",
  "DESIGN.md",
  "DOCS.md",
  "PLUGINS.md",
  "REVIEW.md",
  "SECURITY.md",
  "TEST.md",
  "UNTANGLE.md",
  "MIGRATE_PLUGINS.md",
  "GEMINI.md",
  "copilot-instructions.md",
  "skills-lock.json",
  ".mcp.json",
  ".cursorrules",
]);

/** Directories that hold only Recipes: agent settings and skills. */
const RECIPE_DIRECTORIES = new Set([".claude", ".agents", ".cursor"]);

/** The only Markdown, besides the Recipes, that a release keeps. */
const KEPT_MARKDOWN = /^README\.md$/i;

/** Test files by name: suites, type tests, benchmarks, the cases a suite imports, a test preload. */
const TEST_FILE =
  /\.(test|test-d|spec|bench|cases)\.[cm]?[jt]sx?$|^test-preload\.[cm]?[jt]s$/;

/** Directories that hold only tests or benchmarks and what they run on: only `complete` ships them. */
const TEST_DIRECTORIES = new Set([
  "test",
  "tests",
  "__tests__",
  "__mocks__",
  "e2e",
  "test-utils",
  "test-fixtures",
  "bench",
  "benchmarks",
]);

/** The names of the scripts that run tests or benchmarks. */
const TEST_SCRIPT = /^(test|e2e|bench)(:|$)/;

/** `bun run` flags whose value is the next word. */
const VALUED_FLAGS = new Set([
  "--cwd",
  "--filter",
  "-F",
  "--conditions",
  "--preload",
  "-r",
]);

/** The dependency fields a `catalog:` range may appear in. */
const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;

/** The files the reference scan reads: code, manifests and configs. */
const SCANNED_FILE = /\.([cm]?[jt]sx?|json|toml)$/;

/** Extensions tried, in order, for a reference that names none. */
const CODE_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
];

/** The source extensions a compiled extension in an import stands for. */
const SOURCE_EXTENSIONS: Record<string, string[]> = {
  ".js": [".ts", ".tsx"],
  ".jsx": [".tsx"],
  ".mjs": [".mts"],
  ".cjs": [".cts"],
};

/** A relative path, `./…` or `../…`, after a quote or a delimiter, with no glob in it. */
const RELATIVE_PATH = /(?:^|[\s"'`(=,[])(\.{1,2}\/[^\s"'`,;)\]}*?]+)/gm;

/** A Markdown link, its target without any fragment or title. */
const MARKDOWN_LINK = /\]\(([^)\s#]+)[^)]*\)/g;

/** A `bun run <script>` that a README tells its reader to run. */
const SCRIPT_MENTION = /\bbun run ([\w:-]+)/g;

type Catalog = Record<string, string>;

type Manifest = {
  scripts?: Record<string, string>;
  workspaces?:
    | string[]
    | {
        packages?: string[];
        catalog?: Catalog;
        catalogs?: Record<string, Catalog>;
      };
  catalog?: Catalog;
  catalogs?: Record<string, Catalog>;
} & Record<string, unknown>;

/** One variant being built, and what building it changed, for its summary. */
type Release = {
  variant: Variant;
  /** The staged copy's root, `<staging>/<repository>`. */
  root: string;
  /** Every path at the ref, relative to the repository's root. */
  tree: Set<string>;
  /** The paths the variant leaves out, and why. */
  removed: Map<string, Reason>;
  /** Test files kept because kept code refers to them. */
  rescued: string[];
  /** Each change made to a kept file, as `path › what changed`. */
  edits: string[];
  /** The scripts deleted from some manifest, by name. */
  deletedScripts: Set<string>;
  warnings: Set<string>;
  /** Whether a workspace or a catalog entry is gone, so `bun.lock` is stale. */
  lockfileStale: boolean;
  /** The zip written, once it is. */
  archive?: string;
};

function fail(message: string): never {
  console.error(`release: ${message}`);
  process.exit(1);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Runs a command, keeping its output to itself unless it fails.
 *
 * @param command - Argv to run.
 * @param cwd - Directory to run it in.
 * @returns What it wrote to stdout.
 * @throws When it exits non-zero, with everything it wrote.
 */
async function run(command: string[], cwd: string): Promise<string> {
  const child = Bun.spawn(command, { cwd, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (exitCode !== 0) {
    throw new Error(
      `\`${command.join(" ")}\` in ${cwd} exited with code ${exitCode}\n${stdout}${stderr}`.trimEnd(),
    );
  }
  return stdout;
}

function git(args: string[]): Promise<string> {
  return run(["git", ...args], SOURCE_ROOT);
}

/** The directories a path is in, outermost first: `a/b/c` → `a`, `a/b`. */
function ancestors(path: string): string[] {
  const segments = path.split("/").slice(0, -1);
  return segments.map((_, index) => segments.slice(0, index + 1).join("/"));
}

/**
 * Says why a variant leaves a file out, if it does.
 *
 * @param path - The file, relative to the repository's root.
 * @param variant - The release being built.
 * @returns The reason, or `undefined` when the file ships.
 */
function classify(path: string, variant: Variant): Reason | undefined {
  const segments = path.split("/");
  const name = segments.at(-1) as string;
  const directories = segments.slice(0, -1);

  if (TOOLING_FILES.has(path)) return "tooling";
  if (directories.length > 0 && DOCS_DIRECTORIES.has(segments[0] as string)) {
    return "docs";
  }
  if (
    RECIPE_FILES.has(name) ||
    directories.some((directory) => RECIPE_DIRECTORIES.has(directory))
  ) {
    return variant === "standard" ? "recipes" : undefined;
  }
  if (name.endsWith(".md") && !KEPT_MARKDOWN.test(name)) return "notes";
  if (
    variant === "standard" &&
    (TEST_FILE.test(name) ||
      directories.some((directory) => TEST_DIRECTORIES.has(directory)))
  ) {
    return "tests";
  }
  return undefined;
}

/**
 * Says whether a variant leaves a whole directory out: one a workspace entry,
 * a `--cwd` or a `cd` names.
 *
 * @param path - The directory, relative to the repository's root.
 * @param variant - The release being built.
 */
function isRemovedDirectory(path: string, variant: Variant): boolean {
  const segments = posix
    .normalize(path)
    .split("/")
    .filter((segment) => segment !== "" && segment !== ".");
  if (segments.length === 0 || segments[0] === "..") return false;
  if (DOCS_DIRECTORIES.has(segments[0] as string)) return true;
  return (
    variant === "standard" &&
    segments.some((segment) => TEST_DIRECTORIES.has(segment))
  );
}

function unquote(word: string): string {
  return word.replace(/^(['"])(.*)\1$/, "$2");
}

/** The value a command's words give a flag, as `--flag value` or `--flag=value`. */
function flagValue(words: string[], flag: string): string | undefined {
  for (const [index, word] of words.entries()) {
    if (word === flag) return unquote(words[index + 1] ?? "");
    if (word.startsWith(`${flag}=`))
      return unquote(word.slice(flag.length + 1));
  }
  return undefined;
}

/** The script a `bun run`'s arguments name: the first word that is not a flag or a flag's value. */
function scriptRunBy(args: string[]): string | undefined {
  for (let index = 0; index < args.length; index += 1) {
    const word = args[index] as string;
    if (!word.startsWith("-")) return word;
    if (VALUED_FLAGS.has(word)) index += 1;
  }
  return undefined;
}

/**
 * Says whether a word of a script is a relative path to a file the variant
 * leaves out. A test helper doesn't count: kept code may yet keep it.
 *
 * @param word - The word.
 * @param directory - The directory of the manifest the script is in.
 * @param release - The variant being built.
 */
function namesRemovedFile(
  word: string,
  directory: string,
  release: Release,
): boolean {
  const path = unquote(word);
  if (!/^\.{1,2}\//.test(path)) return false;
  const target = resolveReference(
    posix.join(directory, "package.json"),
    path,
    release.tree,
  );
  const reason = target === undefined ? undefined : release.removed.get(target);
  return reason !== undefined && reason !== "tests";
}

/**
 * Says whether one `&&` step of a script runs something the variant leaves
 * out: a removed workspace, through `--cwd`, a removed file, or (in
 * `standard`) the tests.
 *
 * @param words - The step, split on whitespace.
 * @param directory - The directory of the manifest the script is in.
 * @param release - The variant being built.
 */
function runsLeftOut(
  words: string[],
  directory: string,
  release: Release,
): boolean {
  if (words[0] !== "bun") return false;
  const cwd = flagValue(words, "--cwd");
  if (
    cwd !== undefined &&
    isRemovedDirectory(posix.join(directory, cwd), release.variant)
  ) {
    return true;
  }
  if (words.some((word) => namesRemovedFile(word, directory, release))) {
    return true;
  }
  if (release.variant !== "standard") return false;
  if (words[1] === "test") return true;
  const script = words[1] === "run" ? scriptRunBy(words.slice(2)) : undefined;
  return script !== undefined && TEST_SCRIPT.test(script);
}

/**
 * Drops the steps of a script that run what the variant leaves out.
 *
 * @param command - The script.
 * @param directory - The directory of the manifest it is in.
 * @param release - The variant being built.
 * @returns The script, rewritten if a step went, or `undefined` when none is
 *   left or one `cd`s into a removed directory.
 */
function rewriteScript(
  command: string,
  directory: string,
  release: Release,
): string | undefined {
  const steps = command.split("&&").map((step) => step.trim());
  const kept: string[] = [];
  for (const step of steps) {
    const words = step.split(/\s+/);
    if (
      words[0] === "cd" &&
      isRemovedDirectory(
        posix.join(directory, unquote(words[1] ?? "")),
        release.variant,
      )
    ) {
      return undefined;
    }
    if (!runsLeftOut(words, directory, release)) kept.push(step);
  }
  if (kept.length === steps.length) return command;
  return kept.length > 0 ? kept.join(" && ") : undefined;
}

/**
 * Rewrites a manifest's scripts for the variant, deleting the ones that run
 * the tests in `standard`.
 *
 * @param release - The variant being built.
 * @param path - The manifest, relative to the repository's root.
 * @param manifest - Its contents, rewritten in place.
 * @returns Whether a script changed.
 */
function rewriteScripts(
  release: Release,
  path: string,
  manifest: Manifest,
): boolean {
  const scripts = manifest.scripts ?? {};
  let changed = false;
  for (const [name, command] of Object.entries(scripts)) {
    const rewritten =
      release.variant === "standard" && TEST_SCRIPT.test(name)
        ? undefined
        : rewriteScript(command, posix.dirname(path), release);
    if (rewritten === command) continue;

    changed = true;
    if (rewritten === undefined) {
      delete scripts[name];
      release.deletedScripts.add(name);
      release.edits.push(`${path} › scripts.${name}: removed`);
    } else {
      scripts[name] = rewritten;
      release.edits.push(`${path} › scripts.${name}: ${rewritten}`);
    }
  }
  return changed;
}

/**
 * Says whether an `exports` entry is unpublished: one that names only the
 * `dev-source` condition, which this repository's tests and docs resolve and
 * an app installing the package never does, such as a plugin's `./testing`.
 *
 * @param target - The entry's value.
 * @returns Whether it names only `dev-source`.
 */
function isUnpublishedExport(target: unknown): boolean {
  if (typeof target !== "object" || target === null) return false;
  const conditions = Object.keys(target);
  return conditions.length === 1 && conditions[0] === "dev-source";
}

/**
 * Drops a manifest's unpublished `exports` entries, in both variants, so the
 * test helpers they point at aren't kept as code the release refers to, and
 * no entry names a file the release leaves out.
 *
 * @param release - The variant being built.
 * @param path - The manifest, relative to the repository's root.
 * @param manifest - Its contents, rewritten in place.
 * @returns Whether an entry went.
 */
function dropUnpublishedExports(
  release: Release,
  path: string,
  manifest: Manifest,
): boolean {
  const exports = manifest.exports;
  if (typeof exports !== "object" || exports === null) return false;
  const entries = exports as Record<string, unknown>;
  const dropped = Object.keys(entries).filter((subpath) =>
    isUnpublishedExport(entries[subpath]),
  );
  for (const subpath of dropped) delete entries[subpath];
  if (dropped.length === 0) return false;
  release.edits.push(
    `${path} › exports: dropped ${dropped.join(", ")} (dev-source only)`,
  );
  return true;
}

/**
 * Drops the root manifest's `workspaces` entries that name a removed directory.
 *
 * @param release - The variant being built.
 * @param root - The root manifest, rewritten in place.
 * @returns Whether an entry went.
 */
function dropWorkspaces(release: Release, root: Manifest): boolean {
  const workspaces = Array.isArray(root.workspaces)
    ? root.workspaces
    : root.workspaces?.packages;
  const dropped = (workspaces ?? []).filter((workspace) =>
    isRemovedDirectory(workspace, release.variant),
  );
  if (!workspaces || dropped.length === 0) return false;

  const kept = workspaces.filter((workspace) => !dropped.includes(workspace));
  if (Array.isArray(root.workspaces)) root.workspaces = kept;
  else if (root.workspaces) root.workspaces.packages = kept;
  release.edits.push(
    `package.json › workspaces: dropped ${dropped.join(", ")}`,
  );
  release.lockfileStale = true;
  return true;
}

/** A catalog entry's key: the catalog's name (`""` for the default) and the dependency. */
function catalogKey(name: string, dependency: string): string {
  return `${name === "default" ? "" : name}\0${dependency}`;
}

/** The catalog entries a manifest's dependencies reference, as {@link catalogKey}s. */
function catalogReferences(manifest: Manifest): string[] {
  return DEPENDENCY_FIELDS.flatMap((field) =>
    Object.entries((manifest[field] ?? {}) as Record<string, string>)
      .filter(([, range]) => range.startsWith("catalog:"))
      .map(([dependency, range]) =>
        catalogKey(range.slice("catalog:".length), dependency),
      ),
  );
}

/**
 * Deletes a catalog's entries that no kept manifest references.
 *
 * @param name - The catalog's name, `""` for the default one.
 * @param catalog - The catalog, rewritten in place.
 * @param used - The {@link catalogKey}s kept manifests reference.
 * @returns The entries deleted, named as `catalog:<name>` would address them.
 */
function pruneCatalog(
  name: string,
  catalog: Catalog | undefined,
  used: Set<string>,
): string[] {
  if (!catalog) return [];
  const pruned = Object.keys(catalog).filter(
    (dependency) => !used.has(catalogKey(name, dependency)),
  );
  for (const dependency of pruned) delete catalog[dependency];
  return pruned.map((dependency) =>
    name === "" ? dependency : `${name}:${dependency}`,
  );
}

/**
 * Deletes the root catalogs' entries that only removed workspaces used, from
 * either place Bun reads catalogs: the top level and `workspaces`.
 *
 * @param release - The variant being built.
 * @param root - The root manifest, rewritten in place.
 * @param manifests - Every kept manifest, the root's included.
 * @returns Whether an entry went.
 */
function pruneCatalogs(
  release: Release,
  root: Manifest,
  manifests: Manifest[],
): boolean {
  const used = new Set(manifests.flatMap(catalogReferences));
  const workspaces = Array.isArray(root.workspaces)
    ? undefined
    : root.workspaces;
  const catalogs: [string, Catalog | undefined][] = [
    ["", root.catalog],
    ["", workspaces?.catalog],
    ...Object.entries(root.catalogs ?? {}),
    ...Object.entries(workspaces?.catalogs ?? {}),
  ];
  const pruned = catalogs.flatMap(([name, catalog]) =>
    pruneCatalog(name, catalog, used),
  );
  if (pruned.length === 0) return false;

  release.edits.push(`package.json › catalog: pruned ${pruned.join(", ")}`);
  release.lockfileStale = true;
  return true;
}

/** The kept files, relative to the repository's root. */
function keptPaths(release: Release): string[] {
  return [...release.tree].filter((path) => !release.removed.has(path));
}

/**
 * Rewrites every kept `package.json` for the variant: its scripts, its
 * unpublished `exports`, and the root's workspaces and catalogs.
 *
 * @param release - The variant being built.
 */
async function rewriteManifests(release: Release): Promise<void> {
  const manifests = new Map<string, Manifest>();
  for (const path of keptPaths(release)) {
    if (posix.basename(path) !== "package.json") continue;
    manifests.set(
      path,
      (await Bun.file(join(release.root, path)).json()) as Manifest,
    );
  }

  const changed = new Set<string>();
  for (const [path, manifest] of manifests) {
    if (rewriteScripts(release, path, manifest)) changed.add(path);
    if (dropUnpublishedExports(release, path, manifest)) changed.add(path);
  }
  const root = manifests.get("package.json");
  if (root) {
    const droppedWorkspaces = dropWorkspaces(release, root);
    const prunedCatalogs = pruneCatalogs(release, root, [
      ...manifests.values(),
    ]);
    if (droppedWorkspaces || prunedCatalogs) changed.add("package.json");
  }

  for (const path of changed) {
    await Bun.write(
      join(release.root, path),
      `${JSON.stringify(manifests.get(path), null, 2)}\n`,
    );
  }
}

/**
 * Drops a `bunfig.toml`'s `[test]` tables, each from its header to the next.
 *
 * @param text - The file.
 * @returns The file without them, or `undefined` when no setting is left.
 */
function withoutTestTables(text: string): string | undefined {
  let inTestTable = false;
  const lines = text.split("\n").filter((line) => {
    const header = /^\s*\[+\s*([^\]]+?)\s*\]/.exec(line)?.[1];
    if (header !== undefined) {
      inTestTable = header === "test" || header.startsWith("test.");
    }
    return !inTestTable;
  });
  if (!lines.some((line) => /^\s*[^#\s]/.test(line))) return undefined;
  return `${lines.join("\n").trimEnd()}\n`;
}

/**
 * Drops the `[test]` tables of every kept `bunfig.toml`, for `standard`,
 * which has no tests for them to configure. A file left with no setting goes.
 *
 * @param release - The variant being built.
 */
async function rewriteBunfigs(release: Release): Promise<void> {
  for (const path of keptPaths(release)) {
    if (posix.basename(path) !== "bunfig.toml") continue;
    const file = Bun.file(join(release.root, path));
    const text = await file.text();
    const rewritten = withoutTestTables(text);
    if (rewritten === text) continue;

    if (rewritten === undefined) {
      release.removed.set(path, "tests");
      release.edits.push(`${path}: removed, it held only [test]`);
    } else {
      await Bun.write(file, rewritten);
      release.edits.push(`${path}: dropped [test]`);
    }
  }
}

/**
 * Finds the file a relative reference names, the way a bundler would: as
 * written, with each code extension, with a compiled extension swapped for its
 * source's, and as a directory's index.
 *
 * @param from - The file the reference is in.
 * @param reference - The `./…` or `../…` path.
 * @param tree - Every path at the ref.
 * @returns The file, or `undefined` when it names none in the repository.
 */
function resolveReference(
  from: string,
  reference: string,
  tree: Set<string>,
): string | undefined {
  const target = posix.join(posix.dirname(from), reference).replace(/\/$/, "");
  if (target.startsWith("..")) return undefined;

  const extension = posix.extname(target);
  const stem = target.slice(0, target.length - extension.length);
  const candidates = [
    target,
    ...CODE_EXTENSIONS.map((candidate) => `${target}${candidate}`),
    ...(SOURCE_EXTENSIONS[extension] ?? []).map(
      (candidate) => `${stem}${candidate}`,
    ),
    ...CODE_EXTENSIONS.map((candidate) => `${target}/index${candidate}`),
  ];
  return candidates.find((candidate) => tree.has(candidate));
}

/**
 * Keeps the test files kept code refers to, and everything they refer to in
 * turn, and warns about kept references to anything else left out.
 *
 * Every relative path in a kept code, manifest or config file counts — an
 * import, an `exports` target, a tsdown entry, a script's `--preload` — so a
 * package's public `test-utils`, which its `exports` name, stays.
 *
 * @param release - The variant being built.
 */
async function scanReferences(release: Release): Promise<void> {
  const queue = keptPaths(release).filter((path) => SCANNED_FILE.test(path));
  while (queue.length > 0) {
    const path = queue.pop() as string;
    const text = await Bun.file(join(release.root, path)).text();
    for (const match of text.matchAll(RELATIVE_PATH)) {
      const target = resolveReference(path, match[1] as string, release.tree);
      const reason = target && release.removed.get(target);
      if (!target || !reason) continue;

      if (reason !== "tests") {
        release.warnings.add(
          `${path} refers to ${target}, which is left out (${reason})`,
        );
        continue;
      }
      release.removed.delete(target);
      release.rescued.push(target);
      if (SCANNED_FILE.test(target)) queue.push(target);
    }
  }
}

/**
 * Says what is wrong with one line of a kept Markdown file: a link to a file or
 * directory left out, or a `bun run` of a script the variant deleted.
 *
 * @param release - The variant being built.
 * @param path - The Markdown file.
 * @param line - The line.
 * @param removedDirectories - The directories the variant leaves out whole.
 */
function lineWarnings(
  release: Release,
  path: string,
  line: string,
  removedDirectories: Set<string>,
): string[] {
  const warnings: string[] = [];
  for (const [, link] of line.matchAll(MARKDOWN_LINK)) {
    if (!link || /^([a-z][\w+.-]*:|\/)/i.test(link)) continue;
    const target = posix.join(posix.dirname(path), link).replace(/\/$/, "");
    const reason = release.removed.get(target);
    if (reason) warnings.push(`links ${link}, which is left out (${reason})`);
    else if (removedDirectories.has(target)) {
      warnings.push(`links ${link}, which is left out`);
    }
  }
  for (const [, script] of line.matchAll(SCRIPT_MENTION)) {
    if (script && release.deletedScripts.has(script)) {
      warnings.push(
        `mentions \`bun run ${script}\`, a script the release drops`,
      );
    }
  }
  return warnings;
}

/**
 * Warns about kept READMEs (and, in `complete`, Recipes) that link to files
 * left out or tell the reader to run a script the variant deleted. They are
 * prose, so they are reported rather than rewritten.
 *
 * @param release - The variant being built.
 */
async function checkMarkdown(release: Release): Promise<void> {
  const kept = keptPaths(release);
  const keptDirectories = new Set(kept.flatMap(ancestors));
  const removedDirectories = new Set(
    [...release.removed.keys()]
      .flatMap(ancestors)
      .filter((directory) => !keptDirectories.has(directory)),
  );

  for (const path of kept) {
    if (!path.endsWith(".md")) continue;
    const lines = (await Bun.file(join(release.root, path)).text()).split("\n");
    for (const [index, line] of lines.entries()) {
      for (const warning of lineWarnings(
        release,
        path,
        line,
        removedDirectories,
      )) {
        release.warnings.add(`${path}:${index + 1} ${warning}`);
      }
    }
  }
}

/**
 * Deletes a directory's empty subdirectories, deepest first.
 *
 * @param directory - The directory to clear, which itself stays.
 * @returns Whether it is empty now.
 */
async function pruneEmptyDirectories(directory: string): Promise<boolean> {
  let empty = true;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const child = join(directory, entry.name);
    if (entry.isDirectory() && (await pruneEmptyDirectories(child))) {
      await rmdir(child);
      continue;
    }
    empty = false;
  }
  return empty;
}

async function removeLeftOut(release: Release): Promise<void> {
  await Promise.all(
    [...release.removed.keys()].map((path) =>
      rm(join(release.root, path), { force: true }),
    ),
  );
  await pruneEmptyDirectories(release.root);
}

/**
 * Regenerates `bun.lock` once a workspace or a catalog entry is gone, so a
 * frozen install of the release does not fail on the stale one.
 *
 * @param release - The variant being built.
 * @throws When the install fails, most likely because the registry is down.
 */
async function regenerateLockfile(release: Release): Promise<void> {
  if (!release.lockfileStale) return;
  if (!(await Bun.file(join(release.root, "bun.lock")).exists())) return;
  try {
    await run(["bun", "install", "--lockfile-only"], release.root);
  } catch (error) {
    throw new Error(
      "regenerating bun.lock failed; is the registry Bun installs from " +
        `(the local Verdaccio) up?\n${messageOf(error)}`,
    );
  }
  release.edits.push("bun.lock: regenerated");
}

/**
 * Installs a copy of the staged tree with a frozen lockfile and runs its
 * `build` and `typecheck` scripts, and in `complete` its `test`.
 *
 * @param release - The variant being built.
 * @throws When a step fails, with its output.
 */
async function verify(release: Release): Promise<void> {
  const directory = await mkdtemp(
    join(tmpdir(), `${REPOSITORY}-release-verify-`),
  );
  try {
    const copy = join(directory, REPOSITORY);
    await cp(release.root, copy, { recursive: true, verbatimSymlinks: true });
    const steps = [["bun", "install", "--frozen-lockfile"]];
    const { scripts = {} } = (await Bun.file(
      join(copy, "package.json"),
    ).json()) as Manifest;
    const checks =
      release.variant === "complete"
        ? ["build", "typecheck", "test"]
        : ["build", "typecheck"];
    for (const script of checks) {
      if (script in scripts) steps.push(["bun", "run", script]);
    }
    for (const step of steps) {
      console.log(`  ${release.variant}: ${step.join(" ")}`);
      await run(step, copy);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/**
 * Zips the staged tree, under a single `<repository>/` folder.
 *
 * @param staging - The staging directory, holding `<repository>/`.
 * @param archive - The zip to write, replaced if it exists.
 */
async function writeArchive(staging: string, archive: string): Promise<void> {
  await mkdir(dirname(archive), { recursive: true });
  // `zip` adds to an archive that is already there rather than replacing it.
  await rm(archive, { force: true });
  await run(["zip", "-r", "-y", "-X", "-q", archive, REPOSITORY], staging);
}

/**
 * Extracts the ref's tracked files into a staging directory and sorts out what
 * the variant leaves out.
 *
 * @param variant - The release to build.
 * @param staging - An empty directory to extract into.
 * @param ref - The commit to release.
 * @param tree - Every path at the ref.
 */
async function stage(
  variant: Variant,
  staging: string,
  ref: string,
  tree: Set<string>,
): Promise<Release> {
  const tarball = join(staging, `${REPOSITORY}.tar`);
  await git([
    "archive",
    "--format=tar",
    `--prefix=${REPOSITORY}/`,
    "-o",
    tarball,
    ref,
  ]);
  await run(["tar", "-xf", tarball, "-C", staging], staging);
  await rm(tarball);

  const removed = new Map<string, Reason>();
  for (const path of tree) {
    const reason = classify(path, variant);
    if (reason) removed.set(path, reason);
  }
  return {
    variant,
    root: join(staging, REPOSITORY),
    tree,
    removed,
    rescued: [],
    edits: [],
    deletedScripts: new Set(),
    warnings: new Set(),
    lockfileStale: false,
  };
}

function printList(label: string, lines: Iterable<string>): void {
  let prefix = `  ${label.padEnd(10)} `;
  for (const line of lines) {
    console.log(`${prefix}${line}`);
    prefix = " ".repeat(prefix.length);
  }
}

/**
 * Prints a variant's summary: what it leaves out, what it kept or rewrote, its
 * warnings and its zip. A dry run lists every file left out, the docs by
 * directory.
 *
 * @param release - The variant built.
 * @param dryRun - Whether to list every file left out.
 */
function report(release: Release, dryRun: boolean): void {
  const byReason = new Map<Reason, string[]>(
    REASONS.map((reason) => [reason, []]),
  );
  for (const [path, reason] of release.removed) {
    byReason.get(reason)?.push(path);
  }
  const counts = REASONS.map(
    (reason) => `${byReason.get(reason)?.length ?? 0} ${reason}`,
  );

  console.log(`\n${release.variant}`);
  printList("left out", [
    `${release.removed.size} files: ${counts.join(", ")}`,
  ]);
  if (dryRun) {
    for (const [reason, paths] of byReason) {
      const listed =
        reason === "docs"
          ? new Set(paths.map((path) => `${path.split("/")[0]}/`))
          : paths.sort();
      printList(reason, listed);
    }
  }
  printList(
    "kept",
    release.rescued.sort().map((path) => `${path} (kept code refers to it)`),
  );
  printList("rewrote", release.edits);
  printList("warning", release.warnings);
  if (release.archive) {
    const megabytes = Bun.file(release.archive).size / 1024 / 1024;
    console.log(
      `  ✓ ${relative(process.cwd(), release.archive)}  ${megabytes.toFixed(1)} MB`,
    );
  }
}

let options: {
  variant?: string;
  ref?: string;
  out?: string;
  verify?: boolean;
  "dry-run"?: boolean;
};
try {
  ({ values: options } = parseArgs({
    options: {
      variant: { type: "string" },
      ref: { type: "string" },
      out: { type: "string" },
      verify: { type: "boolean" },
      "dry-run": { type: "boolean" },
    },
    strict: true,
    allowPositionals: false,
  }));
} catch (error) {
  fail(`${messageOf(error)}\n${USAGE}`);
}

const variants = VARIANTS.filter(
  (variant) => options.variant === undefined || options.variant === variant,
);
if (variants.length === 0) {
  fail(`no variant named \`${options.variant}\`\n${USAGE}`);
}
const ref = options.ref ?? "HEAD";
const out = options.out
  ? resolve(options.out)
  : resolve(SOURCE_ROOT, "..", "releases");
const dryRun = options["dry-run"] ?? false;

let commit: string;
let tree: Set<string>;
try {
  commit = (await git(["rev-parse", "--short", `${ref}^{commit}`])).trim();
  tree = new Set(
    (await git(["ls-tree", "-r", "-z", "--name-only", ref]))
      .split("\0")
      .filter(Boolean),
  );
} catch (error) {
  fail(`cannot read \`${ref}\`: ${messageOf(error)}`);
}

const head = (await git(["rev-parse", "--short", "HEAD"])).trim();
if (commit === head && (await git(["status", "--porcelain"])).trim() !== "") {
  console.warn(
    `release: the working tree has uncommitted changes; the release is ${ref} as committed, without them`,
  );
}

console.log(`${REPOSITORY} at ${commit} (${ref})`);
for (const variant of variants) {
  const staging = await mkdtemp(join(tmpdir(), `${REPOSITORY}-release-`));
  let failure: string | undefined;
  try {
    const release = await stage(variant, staging, ref, tree);
    await rewriteManifests(release);
    if (variant === "standard") await rewriteBunfigs(release);
    await scanReferences(release);
    await checkMarkdown(release);
    await removeLeftOut(release);
    if (!dryRun) {
      await regenerateLockfile(release);
      if (options.verify) await verify(release);
      release.archive = join(out, `${REPOSITORY}-${variant}-${commit}.zip`);
      await writeArchive(staging, release.archive);
    }
    report(release, dryRun);
  } catch (error) {
    failure = messageOf(error);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  if (failure) fail(`${variant}: ${failure}`);
}
