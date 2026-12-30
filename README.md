# better-api-stack

Claude Code skills for building products on the better-api stack: better-api, ui-kit, auth-ui, admin-ui, organization-ui, activity-ui, vault-ui and better-billing. The plugin is named `betterapi`, so its skills are invoked as `/betterapi:<skill>`.

| Skill | What it does |
| --- | --- |
| `/betterapi:spec-writing` | Starts a new project: interviews you, writes a reviewed, implementation-ready `SPEC.md` with its build plan and the rules its builders follow, commits it and, if asked, pushes it |

## What a new project gets

- **`SPEC.md`**, the specification, reviewed by fresh readers before it's done.
- **`TODO.md` and `BACKLOG.md`**, the build plan and the open issues that need you.
- **The builders' rules:** `AGENTS.md`, with a `CLAUDE.md` pointing to it, and one subject per file in `knowledge/`.
- **Skills** in `.agents/skills/` (`plugin-writing`, `write-code`, `write-docs`, `unslop`, `local-registry`, `security-auditing`) and **subagents** in `.claude/agents/` (`log-reader`, `react-expert`).
- **Checks ready to run:** shared rules for Biome and oxlint in `lint/`, and `deps:check` in `scripts/`, which reads what each package and folder may import from a settings file the project writes, and the test suites in `suites/`, which try every operation's records, ids, rate limit and allowance. Each has a test with an example it refuses.
- **Workspace scripts** in `scripts/`.
- **Business logic as state machines,** in XState 5: each lifecycle is one machine, with a diagram drawn from its code for you to review.

The project is then built in rounds: the structure, the basic UI from the kits, then the product slice by slice. Each is built in a worktree, merged into main as a working app and approved by you before the next. The landing page, when there is one, is designed in the first round and updated in each one after.

Or set a goal, such as completing the app, and it runs on its own. It decides by industry standards with a stated reason, asks early about what it can't settle, builds independent slices side by side, and reviews its work, at once where a mistake would cost most and in batches for the rest.

## Install

From Claude Code:

```text
/plugin marketplace add <path-to>/better-api-stack-plugin
/plugin install betterapi@better-api-stack
```

Or load it for one session without installing:

```bash
claude --plugin-dir <path-to>/better-api-stack-plugin
```

After editing a skill, raise `version` in `.claude-plugin/plugin.json`, then run `/plugin marketplace update better-api-stack` to pick up the change.

## Layout

```
better-api-stack-plugin/
├── .claude-plugin/
│   ├── plugin.json         the betterapi plugin; lists its skills
│   └── marketplace.json    a local marketplace offering it
└── spec-writing/
    ├── SKILL.md            the workflow, step by step
    ├── references/         spec template, architecture, readiness review, building blocks, frameworks,
    │   │                   project-file templates
    │   └── project/        the files copied into the project as they are, laid out as there: AGENTS.md,
    │                       knowledge/ (architecture, code standard, plugin, UI, screen design, wording,
    │                       landing page, docs, test, round review and security rules), .agents/skills/ (plugin-writing, write-code, write-docs,
    │                       unslop, local-registry, security-auditing),
    │                       .agents/experts/ (the React expert's notes), .claude/agents/ (log-reader,
    │                       react-expert), lint/ (the shared lint rules), suites/ (the shared test suites), and scripts/ (deps:check, the local registry, local deps, lanes for
    │                       several agents on one computer)
    └── scripts/check_anchors.py   checks a Markdown file's in-page links
```

## How this repository is organized

```
.claude-plugin/              the plugin's and the marketplace's manifests
spec-writing/
├── SKILL.md                 the steps, how to ask, and an index of the references
├── references/              what the skill reads, each at the step that names it
├── assets/project/          what a new project gets, laid out as it sits there and copied byte for byte
└── scripts/
    ├── check_anchors.py     checks a spec's in-page links
    └── copy_project.sh      copies assets/project/ into a project, and checks the copy
```

- **A rule for the finished project** goes in `assets/project/`, once, in the file `assets/project/AGENTS.md` names for its subject. How to write the spec goes in `references/`.
- **A section number is an address.** Files cite each other's sections (`ui-writing.md §15`), so search for the citations before renumbering.
- **`assets/project/` holds no `CLAUDE.md` and no `.claude/skills`.** Claude Code would load them as this repository's own, so `copy_project.sh` makes them in the project.
