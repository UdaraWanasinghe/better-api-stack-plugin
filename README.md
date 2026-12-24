# better-api-stack

Claude Code skills for building products on the better-api stack: better-api, ui-kit, auth-ui, admin-ui, organization-ui, activity-ui, vault-ui and better-billing. The plugin is named `betterapi`, so its skills are invoked as `/betterapi:<skill>`.

| Skill | What it does |
| --- | --- |
| `/betterapi:spec-writing` | Starts a new project. It interviews you about the requirements, the framework, the kind of landing page and the git remote. Then it writes a reviewed, implementation-ready `SPEC.md` plus `TODO.md`, `BACKLOG.md`, the agent notes (`AGENTS.md`, a `CLAUDE.md` pointing to it, the rules in `knowledge/` and the `plugin-writing`, `write-code`, `write-docs`, `unslop`, `local-registry` and `security-auditing` skills in `.agents/skills/`, the `log-reader` and `react-expert` agents in `.claude/agents/`, with the React expert's notes in `.agents/experts/`) and the workspace scripts for a new better-api monorepo, commits it and, if asked, pushes it. The project is then built in rounds (the structure, the basic UI from the kits, then the product slice by slice), each in a worktree, merged into main as a working app and approved by you before the next. Or set a goal, such as completing the app, and it runs on its own: it decides by industry standards with a stated reason, asks early about what it can't settle, builds independent slices side by side, and reviews its work, at once where a mistake would cost most and in batches for the rest, fixing what it finds. The landing page is designed in the first round and updated in each one after. |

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
    │                       react-expert), and scripts/ (the local registry, local deps, lanes for
    │                       several agents on one computer)
    └── scripts/check_anchors.py   checks a Markdown file's in-page links
```
