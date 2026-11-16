# CLAUDE.md

This repository builds `<app>`, the product `SPEC.md` describes, on better-api and its UI kits. `@<scope>/<app>-plugin` holds its rules, `@<scope>/<app>-ui` its screens, and `apps/<app>-app` hosts both. `<app>`, `<App>` and `<scope>` stand for the names `SPEC.md` gives.

| File | Read it |
| --- | --- |
| `SPEC.md` | Before writing code in `packages/`: §5.0 (shared record rules) and §9 (architecture) at least. It's the design, and the decisions behind it (§13.5). |
| `TODO.md` | To see where the build stands, and what comes next |
| `BACKLOG.md` | Before starting a task, and when you find an issue it won't fix ([Backlog](#backlog)) |
| `COMPONENTS.md` | Before adding or changing a component in `<app>-ui` |
| `DOCS.md` | Before writing an export's TSDoc, a host app doc or a docs page |
| `TEST.md` | Before writing or changing a test |

## Workflow

- Use Bun, not Node.js: `bun <file>`, `bun test`, `bun install`, `bun run <script>`, `bunx <package> <command>`. Bun loads `.env` itself, so no dotenv.
- Run `bun run validate` green before each commit.
- Commit on main. Never open a pull request. Never add `Co-Authored-By` or other attribution lines to commits.

## Untangled from the first line

Every structural choice answers one question: **should these pieces change together?**
- Pieces that change together live together.
- Pieces that change for different reasons stay untied.
- Everything depends on what changes less.

Where each kind of change goes:

| You're adding | It goes |
| --- | --- |
| A business rule | `<app>-plugin`. A screen goes in `<app>-ui`, wiring in `apps/<app>-app`. |
| An operation | Its policy first, in `policies/` (SPEC §9.5), keyed by surface and name, then its route through the kernel's `createOperation` ([Endpoint route files](#endpoint-route-files)). The policy is the only place its requirement, effect, writes, capability flag, allowance and activity action are written. It holds one fixed requirement: if the requirement would depend on a record's state or type, split the operation. |
| Pure domain logic | `domain/`: imported by both the plugin and `<app>-ui` |
| A fixed value (a threshold, a lifetime, a window, a limit, an enum) | `constants/`, its one home |
| Code that touches a building block | Only the folders SPEC §9.3's folder table lets reach that block |
| Something the kernel needs from a module | A port the kernel declares and `plugin.ts` fills. The kernel never imports a module. |
| A database hook | The module whose rule it enforces, in its `hooks.ts` |
| A read of a lower-layer module | Its `queries.ts`. A module reads only the layers below it (SPEC §9.3). |
| A read spanning modules, or needing a higher layer | An aggregate in `aggregates/` |
| A write changing several modules' records | A workflow in `workflows/`, calling each module's `commands.ts`. Its requirement is computed from the commands it calls. |
| A value other records already determine | Derived when read (SPEC §5.0) |
| A relationship | Stored once, on the child. References point down the layers. |
| A field | Declared in the schema, with its `audience` where SPEC §4 gives fields one. Customer views follow from it. |
| A record type | Classified by its kind (SPEC §5.0). It reuses `history/` for its lifecycle; domain statuses sit beside it. |
| A component or a page | `<app>-ui`, laid out as `COMPONENTS.md` §3 says |
| A user-facing word | `<app>-ui`'s `<app>` namespace. The API returns codes and numbers. |
| A design decision that changes SPEC §13.5 | The spec, in the same commit |

The folder names are the defaults. Where SPEC §9.2 names a folder differently, such as `domain/` after the domain, the spec's name holds.

Check the imports with `bun run deps:check`, which `validate` runs. It fails on any import against SPEC §9.3's arrows, and on any cycle.

## Special cases are design signals

Each of these marks a requirement the design hasn't absorbed yet:
- an `if` on one role, entity, value or plan;
- a parameter only one caller understands;
- an option or setting for something that never varies;
- a second copy of a list, enum, threshold or rule;
- a retry, a sleep, a swallowed error or a skipped test;
- a check every caller must remember to make.

When code reaches for one, find the general rule that makes it unnecessary, and change the design (and SPEC) to hold it. A special case that genuinely stays goes in SPEC §13.6 (special cases kept), with its reason.

## Endpoint route files

- **One endpoint per file**, never a set of endpoints in one route file. It registers the endpoint through `createOperation`, from its policy.
- **Named from its registered path, entity first:** `<entity>-<action>.ts`, the path's verb-first wording reversed. `/<app>/create-order` is `order-create.ts`, and `/<app>/list-orders` is `orders-list.ts`.
  - Spell the entity out, never abbreviated, and drop what the route's prefix already says.
  - Pluralize when the endpoint acts on many: `orders-list.ts`, against `order-get.ts`.
  - A nested entity keeps its outer noun first: `/<app>/add-order-item` is `order-item-add.ts`.
  - A qualifier trails the action, which keeps one entity's files together: `/<app>/list-customer-orders` is `orders-list-customer.ts`.
  - An endpoint with no entity in its path takes the one it acts on, or one that names its check.
  - A test takes its route file's name: `order-create.test.ts`.
- **The rule renames files only.** The exported factory keeps its verb-first camelCase name, which is the endpoint key (`order-create.ts` exports `createOrder`), and the registered path is untouched.
- **Everything else moves out of the route file.** What several endpoints share goes in the module's `commands.ts` and `queries.ts`. The route index imports each route by name and assembles the endpoints; it isn't an `export *` barrel.
- **Inputs come from the schema.** An endpoint's input and output schemas are in `validators/`. A body derived from the schema is built by a `build<Action><Entity>Validator` over better-api's `buildInputValidator`, which the route and the UI's forms both call, so a form can't drift from its endpoint. A route never calls `buildInputValidator` itself.
- **Fields carry their words.** A field the route owns is described with `describeValidator`, its form default declared with `withDefaultInput` and a shown field's label with `withFormMeta`, keyed `<pluginId>.<endpointKey>.<field>.…`, never `.meta({ description })`, so a form can translate it.
- **Types are exported.** Each endpoint's input and response types live in `types/<resource>-endpoints.ts`, exported from the plugin's root, named from the endpoint key: `CreateOrderInput`, `CreateOrderResponse`.

## Recording activity

When the spec has audit, `createOperation` records each operation's action from its policy, inside the transaction its writes run in, so a route never calls `recordActivity` itself.
- An action is named `<entity>.<past-tense verb>`: `order.canceled`.
- A workflow declares none: its commands record their own, so every changed record gets exactly one entry.
- An entry's label is what the record showed then, such as a number or a name. Its metadata holds facts, such as the fields changed and the statuses from and to, never a secret or a field's old value.
- Emails go and cookies are set only after the transaction commits, so a change that rolls back sends nothing.

## Plugin names

The plugin's factory is `<app>Plugin` and its client plugin's is `<app>ClientPlugin`, with `<app>` in camelCase. Beside each, in the same file, export its short alias, the same function, which docs and examples use: `<app>` and `<app>Client`. The plugin's database layer is its adapter, `get<App>Adapter(context)` returning an `<App>Adapter`, never a store.

## Code style

- Biome 2 (`recommended`, `style.useImportType: "error"`), 2-space indent, double quotes. Let `bun run format` order the imports: builtins, packages, `@betterapi/**`, the UI kits, then paths.
- `tsconfig.base.json` is `strict`, with `verbatimModuleSyntax` (import types with `import type`) and `noUncheckedIndexedAccess`.
- Keep files short: one endpoint, one component, one concern per file. Split a module rather than let it grow, since a long file costs context every time it's read.
- A barrel (`index.ts`) belongs only at a public boundary: a package's entry point, a subpath export, a component's folder. Import directly between sibling files.
- No `as any`. A cast at a typed boundary carries a comment saying why.

## Naming

Follow SOLID. Code is open for extension and closed for modification: adding a model or a feature adds new names and never renames existing ones. So name each function, method and type after the model or thing it handles, even when it's the only one today: `findOrderById`, not `findById`; `listOrders`, not `list`.

## Comments and doc comments

Comment the world outside the code: a provider's behavior, a domain convention, a regulation, the reason a workaround exists. A workaround's comment leaves with the workaround. The code itself says what it does and in what order.

An exported symbol's TSDoc is the API reference's text, so it follows `DOCS.md` §4.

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
