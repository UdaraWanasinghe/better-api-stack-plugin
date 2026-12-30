/**
 * Lints a bad and a good example of each shared rule in a project of its own,
 * so a config that stops working is found here and not in a review.
 */

import { afterAll, beforeAll, expect, test } from "bun:test";
import { cp, mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dir, "..");

const LONG = "export {};\n".repeat(601);

/** Each rule's file, the code it reports there, and the code it accepts. */
const EXAMPLES: [rule: string, file: string, bad: string, good: string][] = [
  [
    "suspicious/noExplicitAny",
    "packages/a-ui/src/any.ts",
    "export const size = (value: any) => value.length;",
    "export const size = (value: string) => value.length;",
  ],
  [
    "style/noNonNullAssertion",
    "packages/a-ui/src/non-null.ts",
    "export const first = (rows: string[]) => rows[0]!.length;",
    "export const first = (rows: string[]) => rows[0]?.length;",
  ],
  [
    "correctness/noUnusedVariables",
    "packages/a-ui/src/unused.ts",
    "const unread = 1;\nexport {};",
    "export const read = 1;",
  ],
  [
    "security/noDangerouslySetInnerHtml",
    "apps/a-app/src/html.tsx",
    "export const Note = ({ text }: { text: string }) => <p dangerouslySetInnerHTML={{ __html: text }} />;",
    "export const Note = ({ text }: { text: string }) => <p>{text}</p>;",
  ],
  [
    "correctness/useHookAtTopLevel",
    "apps/a-app/src/hook.tsx",
    'import { useId } from "react";\nexport const Field = ({ on }: { on: boolean }) => {\n  if (!on) return null;\n  return <p id={useId()} />;\n};',
    'import { useId } from "react";\nexport const Field = () => <p id={useId()} />;',
  ],
  [
    "shared(no-as-never)",
    "packages/a-ui/src/never.ts",
    "export const kind: string = undefined as never;",
    'export const kinds = ["dog"] as const;',
  ],
  [
    "design-system(no-rebuilt-primitives)",
    "packages/a-ui/src/link.tsx",
    'export const Home = () => <a href="/">Home</a>;',
    'import { PageLink } from "@aureusapps/ui-kit/components/page-layout";\nexport const Home = () => <PageLink href="/">Home</PageLink>;',
  ],
  ["eslint(max-lines)", "packages/a-ui/src/long.ts", LONG, "export {};"],
  ["eslint(max-lines)", "packages/a-ui/src/long.test.ts", LONG, "export {};"],
  [
    "eslint(no-restricted-properties)",
    "packages/a-ui/src/sleep.test.ts",
    "await Bun.sleep(50);",
    "await Promise.resolve();",
  ],
  [
    "eslint(no-restricted-properties)",
    "e2e/tests/wait.e2e.ts",
    "export const settle = (page: { waitForTimeout(ms: number): void }) => page.waitForTimeout(200);",
    "export const settle = (page: { waitForURL(url: string): void }) => page.waitForURL('/');",
  ],
  [
    "eslint(no-restricted-globals)",
    "packages/a-ui/src/timer.cases.tsx",
    "await new Promise((resolve) => setTimeout(resolve, 300));",
    "export const later = (run: () => void) => queueMicrotask(run);",
  ],
];

/** The code the plugin's own `use…` functions look like, which are no React hooks. */
const PLUGIN_FILE = "packages/a-plugin/src/route.ts";
const PLUGIN_CODE =
  "declare const useOptions: () => string;\nexport const read = (on: boolean) => {\n  if (!on) return null;\n  return useOptions();\n};";

/** What the linters read: not the linked `node_modules`, which they'd follow. */
const FOLDERS = ["packages", "apps", "e2e"];

let project: string;

/** Writes the examples into a project that has only the shared configs, and lints it. */
async function lint(files: [file: string, code: string][]) {
  const folder = await mkdtemp(join(project, "lint-"));
  await cp(import.meta.dir, join(folder, "lint"), { recursive: true });
  await symlink(join(ROOT, "node_modules"), join(folder, "node_modules"));
  for (const [file, code] of [
    ...files,
    ["biome.json", '{ "extends": ["./lint/shared.biome.json"] }'],
    [".oxlintrc.json", '{ "extends": ["./lint/shared.oxlint.json"] }'],
    // As in a workspace, where Biome can't read React's version.
    ["package.json", '{ "dependencies": { "react": "catalog:" } }'],
    ...FOLDERS.map((name) => [`${name}/empty.ts`, "export {};"] as const),
  ] as const) {
    await mkdir(dirname(join(folder, file)), { recursive: true });
    await Bun.write(join(folder, file), code);
  }
  const run = async (command: string[]) => {
    const linter = Bun.spawn(["bunx", ...command], {
      cwd: folder,
      stdout: "pipe",
      stderr: "ignore",
    });
    const output = await new Response(linter.stdout).text();
    return { output, exitCode: await linter.exited };
  };
  const [biome, oxlint] = await Promise.all([
    run([
      "biome",
      "lint",
      "--error-on-warnings",
      "--max-diagnostics=none",
      "--reporter=json",
      ...FOLDERS,
    ]),
    run(["oxlint", "-f", "json", ...FOLDERS]),
  ]);
  const reports: string[] = [
    ...JSON.parse(biome.output).diagnostics.map(
      (it: { category: string; location: { path: string } }) =>
        `${it.category.replace("lint/", "")} ${it.location.path}`,
    ),
    ...JSON.parse(oxlint.output).diagnostics.map(
      (it: { code: string; filename: string }) => `${it.code} ${it.filename}`,
    ),
  ];
  return { reports, exitCodes: [biome.exitCode, oxlint.exitCode] };
}

beforeAll(async () => {
  project = await mkdtemp(join(tmpdir(), "shared-lint-"));
});
afterAll(() => rm(project, { recursive: true }));

test("each rule reports its bad example, and the run fails", async () => {
  const { reports, exitCodes } = await lint(
    EXAMPLES.map(([, file, bad]) => [file, bad]),
  );

  expect(reports).toEqual(
    expect.arrayContaining(EXAMPLES.map(([rule, file]) => `${rule} ${file}`)),
  );
  expect(exitCodes).toEqual([1, 1]);
});

test("no rule reports a good example, nor the plugin's own use… functions", async () => {
  const { reports, exitCodes } = await lint([
    ...EXAMPLES.map(([, file, , good]): [string, string] => [file, good]),
    [PLUGIN_FILE, PLUGIN_CODE],
  ]);

  expect(reports).toEqual([]);
  expect(exitCodes).toEqual([0, 0]);
});
