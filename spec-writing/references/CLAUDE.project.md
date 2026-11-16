# CLAUDE.md

This repository builds `<app>`, the product `SPEC.md` describes, on better-api and its UI kits. `@<scope>/<app>-plugin` holds its rules, `@<scope>/<app>-ui` its screens, and `apps/<app>-app` hosts both. `<app>`, `<App>` and `<scope>` stand for the names `SPEC.md` gives.

| File | Read it |
| --- | --- |
| `SPEC.md` | Before writing code in `packages/`: §5.0 (shared record rules) and §9 (architecture) at least. It's the design, and the decisions behind it (§13.5). |
| `TODO.md` | To see where the build stands, and what comes next |
| `BACKLOG.md` | Before starting a task, and when you find an issue it won't fix ([Backlog](#backlog)) |
| `DESIGN.md` | Before adding or changing a component in `<app>-ui` |
| `DOCS.md` | Before writing an export's TSDoc, a host app doc or a docs page |
| `PLUGINS.md` | Before adding or changing anything in `<app>-plugin` |
| `TEST.md` | Before writing or changing a test |
| `UNTANGLE.md` | Before a structural change: a new file, a new module, a new dependency between pieces |

## Workflow

- Use Bun, not Node.js: `bun <file>`, `bun test`, `bun install`, `bun run <script>`, `bunx <package> <command>`. Bun loads `.env` itself, so no dotenv.
- Run `bun run validate` green before each commit.
- Commit on main. Never open a pull request. Never add `Co-Authored-By` or other attribution lines to commits.

## Untangled code

Every structural choice answers one question: **should these pieces change together?** Pieces that change together live together, pieces that change for different reasons stay untied, and everything depends on what changes less.

`UNTANGLE.md` holds the rules, on top of better-api's conventions: where each kind of change goes, the tangles to spot in code and the fix each has, special cases as design signals, comments, and how to fix a tangle. Read it before a structural change.

## The plugin

`<app>-plugin` follows `PLUGINS.md`, the conventions of better-api's own plugins: `plugin.ts`, `client.ts` and `init.ts` at the root, one endpoint per file in `api/routes/`, named from its path and built by `createOperation` from its policy, a long handler's steps in `api/routes/helpers/<route-file>-steps.ts`, and the records reached only through `adapter/`.

## Code style

- Biome 2 (`recommended`, `style.useImportType: "error"`), 2-space indent, double quotes. Let `bun run format` order the imports: builtins, packages, `@betterapi/**`, the UI kits, then paths.
- `tsconfig.base.json` is `strict`, with `verbatimModuleSyntax` (import types with `import type`) and `noUncheckedIndexedAccess`.
- Keep files short: one endpoint, one component, one concern per file. Split a module rather than let it grow, since a long file costs context every time it's read.
- A barrel (`index.ts`) belongs only at a public boundary: a package's entry point, a subpath export, a component's folder. Import directly between sibling files.
- No `as any`. A cast at a typed boundary carries a comment saying why.

## Naming

Follow SOLID. Code is open for extension and closed for modification: adding a model or a feature adds new names and never renames existing ones. So name each function, method and type after the model or thing it handles, even when it's the only one today: `findOrderById`, not `findById`; `listOrders`, not `list`.

## Doc comments

What a comment holds follows `UNTANGLE.md` §5. An exported symbol's TSDoc is the API reference's text, so it follows `DOCS.md` §4.

Every other function gets a JSDoc block too, local helpers included, in this order:
1. What it does, in a sentence or two.
2. How it does it, and why: the mechanism, what it takes and hands back, and any choice that isn't obvious.
3. `@example`, only when the call isn't obvious from the signature.
4. `@typeParam`, `@param`, `@returns`, `@throws`. Never `@template` or `@return`.

Describe the contract, not the body. Keep `@param` to what the type can't say: units, allowed ranges, what `undefined` means.

## Tests

Tests follow `TEST.md`. In short: a test earns its place by failing on a real regression; it tests behavior through public surfaces; it extends the generated suites rather than copying them; and it uses `bun:test`, with `test`, not `it`.

## Dependencies

- Every version lives in the root `catalog`, referenced as `catalog:`. The UI takes the UI kits' `zod` from the named `ui` catalog.
- better-api, the UI kits and the plugins install from the local Verdaccio registry (`http://localhost:4873`). `bun install` fails with `ConnectionRefused` while it's down, and a change upstream reaches this repository only once it's republished there. `bun run refresh-local-deps` picks a republish up, which a bare `bun install` doesn't.
- A gap in better-api or a UI kit goes upstream, as one of SPEC §13.3's dependencies. This repository never carries a copy that works around it.

## Backlog

`BACKLOG.md` lists open issues, most severe first: High (broken behavior or a failing check), Medium (costs time or tokens on every run), Low (the rest). When you find an issue along the way that the current task won't fix, add it under its severity, keeping that order: where it is, how you saw it, and a suggested fix. Remove an item in the change that fixes it.

## Keeping output small

The everyday commands, in their quiet forms (`$log` is a temporary file). Tests have their own in `TEST.md`.

```bash
bun run typecheck                                        # quiet when it passes
bun run build --logLevel error 2>&1 | sd '\x1b\[[0-9;]*m' '' | rg -v '^\s+at '; echo "exit=${pipestatus[1]}"
bunx biome check --write --reporter=github <path>         # one line per diagnostic
git log --oneline -20; git --no-optional-locks status --short; git diff --stat   # before a full diff
```

Print the exit code of any command piped through a filter. Hand noisy, read-heavy jobs, such as a full test log, build output or a search with hundreds of hits, to a subagent, and keep only its summary.

## Compact instructions

When compacting, keep: the current task's goal and the user's latest instructions; every file being edited and its state; decisions made, with the user's answers and the reasons; open problems, with the exact failing command and error line; commits made or pending. Drop raw tool output, file dumps and passing test output.

## Shell

Check the shell once before running commands: `echo $0`. It's usually zsh, so write zsh-safe commands:
- Quote globs and patterns (`'*.ts'`, `--include='*.ts'`); an unmatched glob is an error in zsh.
- Unquoted `$var` doesn't word-split; use an array.
- No `shopt`, `read -a` (use `read -A`) or `$BASH_SOURCE`.
- For bash-only syntax, run `bash -c '...'`.

Prefer these tools, and fall back when one is missing:
- `rg` over grep: `rg -n 'pat' src -g '*.ts'`
- `fd` over find: `fd -e ts 'pat' src`
- `sd` over sed for replacing: `sd 'old' 'new' file`
- `ast-grep` for code-structure search and rewrite
- `jq` / `yq` for JSON / YAML
