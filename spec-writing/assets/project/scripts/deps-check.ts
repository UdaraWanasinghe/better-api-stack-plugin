/**
 * Fails on any import the project's dependency rules forbid (SPEC §9.3), and
 * on any import cycle. The rules are data, in `checks.config.ts` at the root:
 *
 * - what each package may import from outside it;
 * - what each of its places, a folder or a root file, may import inside it;
 * - which places may reach a building block, a file or one named import;
 * - the layers of a folder of modules, such as a plugin's `adapter/`;
 * - text its files never hold.
 *
 *   bun run deps:check
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** What a place of a package may import. */
export type PlaceRules = {
  /** The package's other places it may import, or `"all"`. */
  imports: readonly string[] | "all";
  /**
   * For a place that ships to browsers, the packages it may import at runtime.
   * Node's built-ins are then refused.
   */
  packages?: readonly string[];
};

/** A folder of modules that read only the modules of lower layers. */
export type LayerRules = {
  folder: string;
  /** The files every module may import, lowest first. They import no module. */
  shared: readonly string[];
  /** The modules' names, a file's or a folder's, lowest layer first. */
  modules: readonly (readonly string[])[];
};

/** A package's dependency rules. Paths inside it are relative to `src`. */
export type PackageRules = {
  /** The folder of its sources, from the root. */
  src: string;
  /** The packages it may import, each with its subpaths; any when omitted. A last `*` stands for any ending. */
  packages?: readonly string[];
  /** The packages its tests may import besides; any when omitted. */
  testPackages?: readonly string[];
  /** The places only tests use, such as `test-utils`. They have no row in `places`. */
  testPlaces?: readonly string[];
  /** true if all of it ships to browsers, so it imports no Node built-in. */
  isBrowser?: boolean;
  /** The row of each folder or root file. A `*` stands for one folder's name; the longest match counts. */
  places?: Readonly<Record<string, PlaceRules>>;
  /** The places that hold types alone, reached and reaching with `import type`. */
  typePlaces?: readonly string[];
  /** The places loaded only with `import()`, except from inside. */
  lazyPlaces?: readonly string[];
  layers?: LayerRules;
  /**
   * The files and folders that may import something at runtime, by its key: a
   * package, a subpath, `<subpath>#<name>` for one named import, or
   * `./<file>` for a file of its own. The most exact key counts.
   */
  reaches?: Readonly<Record<string, readonly string[]>>;
  /** Text that no file holds but the excepted ones. */
  forbidden?: readonly {
    pattern: RegExp;
    reason: string;
    except?: readonly string[];
  }[];
  /**
   * The broken imports from before a rule came, as `<file> > <specifier>`.
   * One that's fixed fails until it's removed here, so the list only shrinks.
   */
  known?: readonly string[];
};

/** What `checks.config.ts` exports by default. */
export type ChecksConfig = { packages: readonly PackageRules[] };

type ImportEdge = {
  specifier: string;
  /** The names it imports; none for a side effect, a namespace or `import()`. */
  names: string[];
  isTypeOnly: boolean;
  /** true for `import()`, which loads the file only when it runs; false otherwise. */
  isLazy: boolean;
  line: number;
};

const IMPORT_PATTERN =
  /(?:^|\n)\s*(?:import|export(?=\s+(?:type\s+)?[{*]))\s+(type\s+)?(?:([^'"]*?)\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']/g;

/** Reads the static and dynamic imports of a file's text. */
function readImports(text: string): ImportEdge[] {
  return [...text.matchAll(IMPORT_PATTERN)].map((match) => ({
    specifier: match[3] ?? match[4] ?? "",
    names: (match[2]?.match(/\{([^}]*)\}/)?.[1] ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name !== "" && !name.startsWith("type "))
      .map((name) => name.split(/\s+as\s+/)[0] ?? name),
    isTypeOnly: Boolean(match[1]),
    isLazy: match[4] !== undefined,
    line: text.slice(0, match.index + 1).split("\n").length,
  }));
}

/** Tells whether a path is one of the paths, or inside one. */
function isInside(path: string, places: readonly string[]): boolean {
  return places.some((it) => path === it || path.startsWith(`${it}/`));
}

/** Tells whether an import names one of the packages, or a subpath of one. */
function isOneOf(specifier: string, packages: readonly string[]): boolean {
  return packages.some((name) =>
    name.endsWith("*")
      ? specifier.startsWith(name.slice(0, -1))
      : isInside(specifier, [name]),
  );
}

/** Tells whether a file holds tests, their cases or their helpers. */
function isTest(rules: PackageRules, rel: string): boolean {
  return (
    /\.(test|test-d|cases)\.tsx?$/.test(rel) ||
    isInside(rel, rules.testPlaces ?? [])
  );
}

/** Finds the row a file falls under: the longest of those that match its path. */
function placeOf(rules: PackageRules, rel: string): string | undefined {
  const path = rel.split("/");
  return Object.keys(rules.places ?? {})
    .filter((place) =>
      place.split("/").every((part, at) => {
        const isFolder = at < path.length - 1;
        return part === path[at] || (part === "*" && isFolder);
      }),
    )
    .sort((a, b) => b.split("/").length - a.split("/").length)[0];
}

/** Checks an import between two files of a folder of modules against its layers. */
function checkLayers(
  { folder, shared, modules }: LayerRules,
  from: string,
  to: string,
): string | null {
  if (from === `${folder}/index.ts`) return null;
  const moduleOf = (rel: string) =>
    rel.slice(folder.length + 1).replace(/(\/.*|\.ts)$/, "");
  const layerOf = (rel: string) =>
    modules.findIndex((layer) => layer.includes(moduleOf(rel)));
  if (shared.includes(to)) {
    const isBelow =
      !shared.includes(from) || shared.indexOf(to) < shared.indexOf(from);
    return isBelow ? null : `${from} is below ${to}`;
  }
  if (shared.includes(from)) return `a shared ${folder} file reads no module`;
  const [fromLayer, toLayer] = [layerOf(from), layerOf(to)];
  if (fromLayer === -1) return `${from} is in no module layer`;
  if (toLayer === -1) return `${to} is in no module layer`;
  if (moduleOf(from) === moduleOf(to) || toLayer < fromLayer) return null;
  return `layer ${fromLayer + 1} doesn't read layer ${toLayer + 1}`;
}

/** Checks an import between two files against the rows of the places they're in. */
function checkPlaces(
  rules: PackageRules,
  from: string,
  to: string,
  edge: ImportEdge,
): string | null {
  const { places = {}, layers, lazyPlaces = [] } = rules;
  const [fromPlace, toPlace] = [placeOf(rules, from), placeOf(rules, to)];
  const row = fromPlace && places[fromPlace];
  if (!row) return `${from} has no row in places`;
  if (!toPlace) return `${to} has no row in places`;
  if (layers && [from, to].every((rel) => isInside(rel, [layers.folder]))) {
    return checkLayers(layers, from, to);
  }
  if (fromPlace === toPlace) return null;
  if (isInside(to, lazyPlaces) && !edge.isLazy) {
    return `${toPlace} is loaded with import()`;
  }
  return row.imports === "all" || row.imports.includes(toPlace)
    ? null
    : `${fromPlace} may import ${row.imports.length > 0 ? `only ${row.imports.join(", ")}` : "nothing"}`;
}

/** Checks an import between two files of a package, answering the rule it breaks. */
function checkInside(
  rules: PackageRules,
  from: string,
  to: string,
  edge: ImportEdge,
): string | null {
  const { typePlaces = [], places } = rules;
  if (isTest(rules, from) && isInside(from, typePlaces)) return null;
  if ([from, to].some((rel) => isInside(rel, typePlaces))) {
    return edge.isTypeOnly ? null : "types are reached with `import type` only";
  }
  if (isTest(rules, from) || !places) return null;
  return isTest(rules, to)
    ? "only tests import what tests use"
    : checkPlaces(rules, from, to, edge);
}

/** Lists the packages a file may import with an import of that kind; none when it may import any. */
function listAllowed(
  rules: PackageRules,
  rel: string,
  isTypeOnly: boolean,
): readonly string[] | undefined {
  const { packages, testPackages } = rules;
  if (isTest(rules, rel)) {
    return testPackages && [...(packages ?? []), ...testPackages];
  }
  const inBrowser = rules.places?.[placeOf(rules, rel) ?? ""]?.packages;
  if (!isTypeOnly) return inBrowser ?? packages;
  return packages && [...packages, ...(inBrowser ?? [])];
}

/** Checks a file's import of a package or a built-in. */
function checkOutside(
  rules: PackageRules,
  rel: string,
  { specifier, isTypeOnly }: ImportEdge,
): string | null {
  const place = placeOf(rules, rel) ?? "";
  if (/^(node:|bun(:|$))/.test(specifier)) {
    const isInBrowser = rules.isBrowser || rules.places?.[place]?.packages;
    return isInBrowser && !isTypeOnly && !isTest(rules, rel)
      ? "a browser has no such module"
      : null;
  }
  const allowed = listAllowed(rules, rel, isTypeOnly);
  return !allowed || isOneOf(specifier, allowed)
    ? null
    : `${place || rel} may not import it`;
}

/** Checks that a file may reach what it imports at runtime. */
function checkReach(
  rules: PackageRules,
  rel: string,
  edge: ImportEdge,
  name: string,
): string | null {
  if (edge.isTypeOnly || isTest(rules, rel)) return null;
  const { reaches = {} } = rules;
  const exact = edge.names
    .map((it) => `${name}#${it}`)
    .filter((key) => key in reaches);
  const [widest] = Object.keys(reaches)
    .filter((key) => !key.includes("#") && isOneOf(name, [key]))
    .sort((a, b) => b.length - a.length);
  const keys = exact.length > 0 ? exact : widest ? [widest] : [];
  for (const key of keys) {
    const allowed = reaches[key] ?? [];
    if (!isInside(rel, allowed)) {
      return allowed.length > 0
        ? `only ${allowed.join(", ")} may reach ${key}`
        : `nothing but a test may reach ${key}`;
    }
  }
  return null;
}

/** Lists a package's source files, leaving out what tools write. */
function listFiles(folder: string): string[] {
  return [...new Bun.Glob("**/*.{ts,tsx}").scanSync({ cwd: folder })].filter(
    (rel) => !/(^|\/)(node_modules|dist|\.[\w-]+)\//.test(rel),
  );
}

/** Finds the source file a relative import names; none for any other import. */
function resolveRelative(from: string, specifier: string): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const base = resolve(dirname(from), specifier);
  return [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, base].find(
    (file) => /\.\w+$/.test(file) && existsSync(file),
  );
}

/** Lists the cycles among a package's runtime imports. */
function findCycles(graph: Map<string, string[]>): string[] {
  const cycles: string[] = [];
  const done = new Set<string>();
  const visit = (file: string, path: string[]) => {
    if (path.includes(file)) {
      const cycle = [...path.slice(path.indexOf(file)), file];
      cycles.push(`import cycle: ${cycle.join(" → ")}`);
      return;
    }
    if (done.has(file)) return;
    for (const next of graph.get(file) ?? []) visit(next, [...path, file]);
    done.add(file);
  };
  for (const file of graph.keys()) visit(file, []);
  return cycles;
}

/** Checks one import, `to` being the package's own file it names, if any. */
function checkEdge(
  rules: PackageRules,
  rel: string,
  edge: ImportEdge,
  to: string | undefined,
): string | null {
  if (!to) {
    return (
      checkOutside(rules, rel, edge) ??
      checkReach(rules, rel, edge, edge.specifier)
    );
  }
  return (
    checkInside(rules, rel, to, edge) ?? checkReach(rules, rel, edge, `./${to}`)
  );
}

/** Checks a file's imports, listing the broken ones, and the files it loads at runtime. */
function checkImports(rules: PackageRules, folder: string, rel: string) {
  const file = join(folder, rel);
  const broken: { edge: ImportEdge; reason: string }[] = [];
  const targets: string[] = [];
  for (const edge of readImports(readFileSync(file, "utf8"))) {
    const { specifier } = edge;
    const target = resolveRelative(file, specifier);
    // An alias, and a file that isn't code, such as a stylesheet.
    if (!target && /^[#.]/.test(specifier)) continue;
    const to = target && relative(folder, target);
    if (to && !edge.isTypeOnly) targets.push(to);
    const reason = checkEdge(rules, rel, edge, to);
    if (reason) broken.push({ edge, reason });
  }
  return { broken, targets };
}

/** Lists the texts a file holds that its package forbids. */
function checkText(rules: PackageRules, folder: string, rel: string) {
  const text = readFileSync(join(folder, rel), "utf8");
  return (rules.forbidden ?? [])
    .filter(
      ({ pattern, except }) => !except?.includes(rel) && pattern.test(text),
    )
    .map(({ reason }) => `${rules.src}/${rel}: ${reason}`);
}

/** Checks one package, listing each import or text that breaks its rules. */
function checkPackage(root: string, rules: PackageRules): string[] {
  const { src } = rules;
  const folder = join(root, src);
  const files = existsSync(folder) ? listFiles(folder) : [];
  if (files.length === 0) {
    return [`${src}: no source file. Correct src in checks.config.ts`];
  }
  const fixed = new Set(rules.known);
  const problems = files.flatMap((rel) => checkText(rules, folder, rel));
  const graph = new Map<string, string[]>();
  for (const rel of files) {
    const { broken, targets } = checkImports(rules, folder, rel);
    graph.set(rel, targets);
    for (const { edge, reason } of broken) {
      const key = `${rel} > ${edge.specifier}`;
      fixed.delete(key);
      if (rules.known?.includes(key)) continue;
      problems.push(
        `${src}/${rel}:${edge.line} imports "${edge.specifier}": ${reason}`,
      );
    }
  }
  return [
    ...problems,
    ...findCycles(graph),
    ...[...fixed].map((it) => `${src}: "${it}" is fixed. Remove it from known`),
  ];
}

/**
 * Checks every package a project's config names.
 *
 * @param root - the project's folder
 * @param config - what its `checks.config.ts` exports
 * @returns A line per broken rule, and one when the config names no package.
 */
export function checkDependencies(
  root: string,
  config: ChecksConfig | undefined,
): string[] {
  if (!config?.packages?.length) {
    return [
      "checks.config.ts names no package. Export { packages: [...] } by default, a PackageRules (scripts/deps-check.ts) per row of SPEC §9.3's tables.",
    ];
  }
  return config.packages.flatMap((rules) => checkPackage(root, rules));
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, "..");
  const file = join(root, "checks.config.ts");
  const config = existsSync(file) ? (await import(file)).default : undefined;
  const problems = checkDependencies(root, config);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(
      `\n${problems.length} broken dependency rules. checks.config.ts holds them.`,
    );
    process.exit(1);
  }
  console.log("Dependency rules hold.");
}
