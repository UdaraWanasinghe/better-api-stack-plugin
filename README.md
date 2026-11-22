# better-api-stack

Claude Code skills for building products on the better-api stack: better-api, ui-kit, auth-ui, admin-ui, organization-ui, vault-ui and better-billing. The plugin is named `betterapi`, so its skills are invoked as `/betterapi:<skill>`.

| Skill | What it does |
| --- | --- |
| `/betterapi:spec-writing` | Starts a new project. It interviews you about the requirements, the framework and the git remote. Then it writes a reviewed, implementation-ready `SPEC.md` plus `TODO.md`, `BACKLOG.md`, the agent notes (`AGENTS.md`, a `CLAUDE.md` pointing to it, the rules in `knowledge/` and the `plugin-writing` and `security-auditing` skills in `.agents/skills/`) and the workspace scripts for a new better-api monorepo, commits it and, if asked, pushes it. |

## Install

From Claude Code:

```text
/plugin marketplace add <path-to>/better-api-stack
/plugin install betterapi@better-api-stack
```

Or load it for one session without installing:

```bash
claude --plugin-dir <path-to>/better-api-stack
```

After editing a skill, run `/plugin marketplace update better-api-stack` (or restart the session) to pick up the change.

## Layout

```
better-api-stack/
├── .claude-plugin/
│   ├── plugin.json         the betterapi plugin; lists its skills
│   └── marketplace.json    a local marketplace offering it
└── spec-writing/
    ├── SKILL.md            the workflow, step by step
    ├── references/         spec template, architecture, readiness review, building blocks, frameworks,
    │   │                   project-file templates
    │   └── project/        the files copied into the project as they are, laid out as there: AGENTS.md,
    │                       knowledge/ (plugin, UI, docs, test and security rules), .agents/skills/
    │                       (plugin-writing, security-auditing), and scripts/ (the local registry, local deps)
    └── scripts/check_anchors.py   checks a Markdown file's in-page links
```

## Where it came from

spec-writing combines a general feature-spec workflow with the patterns that untangling earlier better-api designs produced.

The "Untangled code" section of `references/project/AGENTS.md` states the one question of the untangle-codebase skill in [caldoai/skills](https://github.com/caldoai/skills/tree/main/skills/untangle-codebase) (MIT license, Copyright (c) 2026 Maze). Earlier versions of this skill adapted the whole method as `UNTANGLE.md`, written anew rather than copied; it's no longer generated.

The `security-auditing` skill and `knowledge/security-practices.md` in `references/project/` adapt the method of Cloudflare's [security-audit skill](https://github.com/cloudflare/security-audit-skill) (MIT license, Copyright (c) 2025-2026 Cloudflare, Inc.) to a better-api product: the skill holds its finding bar, execution safety, coverage, validation, severity and anti-patterns, and the practices file the attack classes that apply to this stack, mapped onto better-api's principals and files. They're written anew rather than copied, so port a change in the upstream method by hand when it matters.

`references/building-blocks.md` is the dated source the spec relies on for what each library offers. Refresh it when a library changes a lot, and add the capabilities a spec's report names.
