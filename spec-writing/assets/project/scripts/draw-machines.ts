/**
 * Draws every state machine as a Mermaid diagram, from its code.
 *
 *   bun run draw-machines [--check] [--root <dir>]
 *
 * It finds the machines by their files, `packages/<package>/src/**\/<name>-machine.ts`,
 * and writes `packages/<package>/docs/<name>.mmd` for each one exported, and the
 * same drawing into its page, `docs/state-machines/<name>.md`, as the page's
 * first `mermaid` block, since Markdown can't include the file. With
 * `--check` it writes nothing, and fails when a drawing is missing or out of date.
 *
 * A drawing shows every state and every event that moves the machine, with what
 * the move waits for in brackets. What a state allows without moving, or
 * refuses, isn't drawn.
 */

import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";

import type { AnyStateMachine, AnyStateNode } from "xstate";

type Rule = {
  eventType: string;
  guard?: unknown;
  meta?: { is?: string };
  target?: readonly AnyStateNode[] | undefined;
};

const NO_NAME =
  "Name every guard in setup(), and combine them only with and(): the drawing shows the names.";

/** Lists the names of a guard, those that `and` joins one by one. */
function listGuardNames(guard: unknown): string[] {
  if (!guard) return [];
  if (typeof guard === "string") return [guard];
  const { type, guards, name } = guard as {
    type?: unknown;
    guards?: unknown[];
    name?: string;
  };
  // XState's combined guards are functions, named for what combines them.
  if (guards && name === "and") return guards.flatMap(listGuardNames);
  if (typeof type === "string" && !guards) return [type];
  throw new TypeError(NO_NAME);
}

const getName = ({ path }: AnyStateNode) =>
  path.join("_").replaceAll(/[^\w]/g, "_");
const inWords = (key: string) => key.replaceAll("-", " ");

/** Says an event in words, those XState sends itself among them. */
function describeEvent(eventType: string): string {
  const [, kind, name = ""] =
    /^xstate\.(after|done\.actor|error\.actor|done\.state)\.(.+)$/.exec(
      eventType,
    ) ?? [];
  if (!kind) return eventType ? inWords(eventType) : "at once";
  if (kind === "done.state") return "all of it done";
  if (kind === "after") {
    // `<delay>.<state's id>`, and a delay may be a number of milliseconds.
    const delay = name.slice(0, name.indexOf("."));
    return /^\d+$/.test(delay) ? `after ${delay} ms` : `after ${delay}`;
  }
  if (/^\d+\./.test(name)) {
    throw new TypeError("Give every invoke an id: the drawing shows it.");
  }
  return `${name} ${kind === "done.actor" ? "succeeds" : "fails"}`;
}

/**
 * Lists where a rule of a state leaves from. One that several inner states
 * share leaves from each of them that has none of its own: an arrow from the
 * box around them is drawn from its first state, as if it were that one's alone.
 */
function listSources(node: AnyStateNode, { eventType }: Rule): AnyStateNode[] {
  const inner = Object.values(node.states);
  if (inner.length === 0 || node.type === "parallel") return [node];
  return inner.filter((child) => !child.transitions.has(eventType));
}

/** Writes what a move waits for: its own guard, and what the rules above it refuse. */
function describeMove(rules: readonly Rule[], at: number): string {
  const above = rules.slice(0, at);
  const own = listGuardNames(rules[at]?.guard);
  const isNew = (name: string) => !own.includes(name);
  const gone = above
    .filter(({ target }) => target?.length)
    .flatMap(({ guard }) => listGuardNames(guard))
    .filter(isNew);
  const troubles = above
    .filter(({ meta }) => meta?.is === "refused")
    .map(({ guard }) => listGuardNames(guard))
    .filter((names) => !names.some((name) => gone.includes(name)))
    .map((names) => names.filter(isNew).join(" and "));
  const parts = [
    ...own,
    ...(troubles.length > 0 ? [`unless ${troubles.join("<br/>or ")}`] : []),
  ];
  return parts.length > 0 ? `<br/>[${parts.join(",<br/>")}]` : "";
}

/** Lists the rules of a state, event by event, those it takes at once first. */
const listRules = (node: AnyStateNode): (readonly Rule[])[] => [
  ...(node.always ? [node.always] : []),
  ...node.transitions.values(),
];

/** Draws a machine as a Mermaid state diagram. */
function drawMachine(machine: AnyStateMachine): string {
  const arrows: string[] = [];
  const entered = new Set<AnyStateNode>([machine.root]);
  const drawArrows = (node: AnyStateNode): void => {
    for (const rules of listRules(node)) {
      rules.forEach((rule, at) => {
        for (const target of rule.target ?? []) {
          entered.add(target);
          for (const source of listSources(node, rule)) {
            arrows.push(
              `  ${getName(source)} --> ${getName(target)}: ${describeEvent(rule.eventType)}${describeMove(rules, at)}`,
            );
          }
        }
      });
    }
    Object.values(node.states).forEach(drawArrows);
  };
  drawArrows(machine.root);

  /** Draws where a state starts, unless every move into it names an inner state. */
  const drawStart = (node: AnyStateNode, indent: string): string[] => {
    const { initial } = node.config;
    const isEntered = entered.has(node) || node.parent?.type === "parallel";
    const first = typeof initial === "string" && node.states[initial];
    return first && isEntered ? [`${indent}[*] --> ${getName(first)}`] : [];
  };
  const drawStates = (parent: AnyStateNode, indent: string): string[] => [
    ...Object.values(parent.states).flatMap((node, index) => {
      const title = `${indent}state "${inWords(node.key)}" as ${getName(node)}`;
      const inner = drawStates(node, `${indent}  `);
      return [
        ...(parent.type === "parallel" && index > 0 ? [`${indent}--`] : []),
        ...(inner.length > 0
          ? [`${title} {`, ...inner, `${indent}}`]
          : [title]),
        ...(node.type === "final" ? [`${indent}${getName(node)} --> [*]`] : []),
      ];
    }),
    ...drawStart(parent, indent),
  ];
  return `${[
    "%% Drawn from the code by `bun run draw-machines`. Don't change it here.",
    "stateDiagram-v2",
    ...drawStates(machine.root, "  "),
    ...arrows,
  ].join("\n")}\n`;
}

/** The page's drawing, from its opening fence to its closing one. */
const DRAWING = /^```mermaid\n[\s\S]*?^```$/m;

/** Puts a drawing in its page, in the place of the one there, or at its end. */
function placeDrawing(page: string, drawing: string): string {
  const block = `\`\`\`mermaid\n${drawing}\`\`\``;
  return DRAWING.test(page)
    ? page.replace(DRAWING, () => block)
    : `${page.trimEnd()}\n\n${block}\n`;
}

const isMachine = (value: unknown): value is AnyStateMachine =>
  typeof value === "object" &&
  value !== null &&
  "root" in value &&
  "getTransitionData" in value;

const { values: options } = parseArgs({
  options: { check: { type: "boolean" }, root: { type: "string" } },
});
const root = resolve(options.root ?? join(import.meta.dir, ".."));
const files = [
  ...new Bun.Glob("packages/*/src/**/*-machine.ts").scanSync(root),
].sort();

/** Reads a file by its path in the repository, or `null` when there's none. */
async function readIfThere(path: string): Promise<string | null> {
  const file = Bun.file(join(root, path));
  return (await file.exists()) ? file.text() : null;
}

const outdated: string[] = [];
for (const file of files) {
  const exported: Record<string, unknown> = await import(join(root, file));
  const [machine, another] = Object.values(exported).filter(isMachine);
  if (!machine || another) {
    throw new TypeError(`${file} has to export one machine.`);
  }
  const name = basename(file, "-machine.ts");
  const drawing = drawMachine(machine);
  const pagePath = join("docs", "state-machines", `${name}.md`);
  const page = (await readIfThere(pagePath)) ?? `# ${name}`;
  const packagePath = join(...file.split("/").slice(0, 2));
  const written = {
    [join(packagePath, "docs", `${name}.mmd`)]: drawing,
    [pagePath]: placeDrawing(page, drawing),
  };
  for (const [path, text] of Object.entries(written)) {
    if ((await readIfThere(path)) === text) continue;
    if (options.check) outdated.push(path);
    else {
      await Bun.write(join(root, path), text);
      console.log(`Drew ${path}`);
    }
  }
}
if (outdated.length > 0) {
  console.error(
    `Out of date, run \`bun run draw-machines\`:\n  ${outdated.join("\n  ")}`,
  );
  process.exit(1);
}
