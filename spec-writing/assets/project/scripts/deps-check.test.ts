import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import type { PackageRules } from "./deps-check";
import { checkDependencies } from "./deps-check";

/** The rules of a small package, with each kind of rule once. */
const RULES: PackageRules = {
  src: "src",
  packages: ["@betterapi/core", "zod", "better-call", "driver-*"],
  testPackages: ["bun:test"],
  testPlaces: ["test-utils"],
  places: {
    constants: { imports: [], packages: [] },
    adapter: { imports: ["constants"] },
    "components/shared": { imports: ["constants"] },
    "components/*": { imports: ["constants", "components/shared"] },
    api: { imports: ["constants", "adapter"] },
    editor: { imports: "all" },
    "index.ts": { imports: "all" },
  },
  typePlaces: ["types"],
  lazyPlaces: ["editor"],
  layers: {
    folder: "adapter",
    shared: ["adapter/records.ts"],
    modules: [["orders"], ["invoices"]],
  },
  reaches: {
    "better-call": ["api"],
    "driver-*": ["adapter"],
    "@betterapi/core/context#runWithTransaction": ["api/create-operation.ts"],
    "./api/create-endpoint.ts": ["api/create-operation.ts"],
  },
  forbidden: [
    {
      pattern: /process\.env/,
      reason: "reads no environment variable",
      except: ["index.ts"],
    },
  ],
};

/** The files the examples import, which break no rule. */
const FILES = {
  "constants/index.ts": "export const LIMIT = 1;",
  "types/index.ts": 'import type { LIMIT } from "../constants";',
  "test-utils/index.ts": 'import { test } from "bun:test";',
  "adapter/records.ts": "export {};",
  "adapter/orders.ts": "export {};",
  "adapter/invoices.ts": "export {};",
  "components/shared/panel.tsx": "export {};",
  "components/orders/list.tsx": "export {};",
  "components/pets/card.tsx": "export {};",
  "api/create-endpoint.ts": "export {};",
  "api/create-operation.ts": "export {};",
  "editor/index.ts": "export {};",
  "index.ts": "export {};",
};

let root: string;
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "deps-check-"));
});
afterAll(() => rm(root, { recursive: true }));

/** Checks the package with one more file, or one written over. */
async function check(
  file: string,
  code: string,
  rules: Partial<PackageRules> = {},
) {
  const project = await mkdtemp(join(root, "project-"));
  for (const [name, text] of Object.entries({ ...FILES, [file]: code })) {
    const path = join(project, "src", name);
    await mkdir(dirname(path), { recursive: true });
    await Bun.write(path, text);
  }
  return checkDependencies(project, { packages: [{ ...RULES, ...rules }] });
}

test.each([
  [
    "a place imports one above it",
    "constants/a.ts",
    'import "../adapter/orders";',
    "constants may import nothing",
  ],
  [
    "a shared component imports a component folder",
    "components/shared/a.tsx",
    'import { List } from "../orders/list";',
    "components/shared may import only constants",
  ],
  [
    "a file is in no place",
    "utils/a.ts",
    'import { LIMIT } from "../constants";',
    "utils/a.ts has no row in places",
  ],
  [
    "a package isn't the project's to use",
    "api/a.ts",
    'import pg from "pg";',
    "api may not import it",
  ],
  [
    "a browser place imports a package of the server's",
    "constants/a.ts",
    'import { z } from "zod";',
    "constants may not import it",
  ],
  [
    "a browser place imports a Node built-in",
    "constants/a.ts",
    'import { join } from "node:path";',
    "a browser has no such module",
  ],
  [
    "a module reads a higher layer",
    "adapter/orders.ts",
    'import "./invoices";',
    "layer 1 doesn't read layer 2",
  ],
  [
    "a shared file reads a module",
    "adapter/records.ts",
    'import "./orders";',
    "a shared adapter file reads no module",
  ],
  [
    "a package is reached from elsewhere",
    "adapter/orders.ts",
    'import { call } from "better-call";',
    "only api may reach better-call",
  ],
  [
    "a family of packages is reached from elsewhere",
    "api/a.ts",
    'import { open } from "driver-pg";',
    "only adapter may reach driver-*",
  ],
  [
    "one name of a package is reached from elsewhere",
    "api/a.ts",
    'import { getContext, runWithTransaction as run } from "@betterapi/core/context";',
    "only api/create-operation.ts may reach @betterapi/core/context#runWithTransaction",
  ],
  [
    "a file of its own is reached from elsewhere",
    "api/a.ts",
    'import { create } from "./create-endpoint";',
    "only api/create-operation.ts may reach ./api/create-endpoint.ts",
  ],
  [
    "types are imported at runtime",
    "api/a.ts",
    'import { Order } from "../types";',
    "types are reached with `import type` only",
  ],
  [
    "a test imports types at runtime",
    "api/a.test.ts",
    'import { Order } from "../types";',
    "types are reached with `import type` only",
  ],
  [
    "a lazy place is loaded at once",
    "index.ts",
    'export * from "./editor";',
    "editor is loaded with import()",
  ],
  [
    "a source file imports a test's helper",
    "api/a.ts",
    'import "../test-utils";',
    "only tests import what tests use",
  ],
  [
    "a test imports a package nobody may",
    "api/a.test.ts",
    'import pg from "pg";',
    "api may not import it",
  ],
])("fails when %s", async (_, file, code, reason) => {
  const specifier = code.match(/"([^"]+)"/)?.[1];

  expect(await check(file, code)).toEqual([
    `src/${file}:1 imports "${specifier}": ${reason}`,
  ]);
});

test("fails on a cycle, and on a forbidden text", async () => {
  expect(await check("adapter/orders.ts", 'import "./orders";')).toEqual([
    "import cycle: adapter/orders.ts → adapter/orders.ts",
  ]);
  expect(await check("api/a.ts", "export const a = process.env.A;")).toEqual([
    "src/api/a.ts: reads no environment variable",
  ]);
});

test.each([
  ["api/a.ts", 'import { z } from "zod";\nimport "../adapter/orders";'],
  ["api/a.ts", 'import { readFile } from "node:fs/promises";'],
  ["api/a.ts", 'import { getContext } from "@betterapi/core/context";'],
  [
    "api/create-operation.ts",
    'import { runWithTransaction } from "@betterapi/core/context";\nimport "./create-endpoint";',
  ],
  ["api/a.ts", 'import type { call } from "better-call";'],
  ["api/a.test.ts", 'import { create } from "./create-endpoint";'],
  ["types/order.test-d.ts", 'import { create } from "../api/create-endpoint";'],
  ["adapter/invoices.ts", 'import "./orders";\nimport "./records";'],
  ["components/orders/a.tsx", 'import "../shared/panel";\nimport "./list";'],
  ["index.ts", 'export const load = () => import("./editor");'],
  ["index.ts", "export const a = process.env.A;"],
])("passes on %s: %s", async (file, code) => {
  expect(await check(file, code)).toEqual([]);
});

test("a known broken import passes, until it's fixed", async () => {
  const known = ["api/a.ts > pg"];

  expect(await check("api/a.ts", 'import pg from "pg";', { known })).toEqual(
    [],
  );
  expect(await check("api/a.ts", "export {};", { known })).toEqual([
    'src: "api/a.ts > pg" is fixed. Remove it from known',
  ]);
});

test("a config that's missing, empty or names no source fails", () => {
  const isMissing = expect.stringContaining(
    "checks.config.ts names no package",
  );

  expect(checkDependencies(root, undefined)).toEqual([isMissing]);
  expect(checkDependencies(root, { packages: [] })).toEqual([isMissing]);
  expect(checkDependencies(root, { packages: [RULES] })).toEqual([
    "src: no source file. Correct src in checks.config.ts",
  ]);
});
