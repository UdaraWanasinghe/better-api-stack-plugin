# better-api-skills

Claude Code skills for building products on the better-api stack: better-api, ui-kit, auth-ui, admin-ui, organization-ui, vault-ui and better-billing. The plugin is named `betterapi`, so its skills are invoked as `/betterapi:<skill>`.

| Skill | What it does |
| --- | --- |
| `/betterapi:spec-writing` | Starts a new project. It interviews you about the requirements, the framework, whether you want a docs site and an example app, and the git remote. Then it writes an untangled, audited `SPEC.md` plus `TODO.md`, `BACKLOG.md`, `CLAUDE.md`, `DOCS.md` and `COMPONENTS.md` for a new monorepo (`apps/<app>-app`, `packages/<app>-plugin`, `packages/<app>-ui`, `e2e`, `scripts`, and `docs`, `docs-examples`, `landing` and `examples` if you want them), commits it and, if asked, pushes it. |
| `/betterapi:untangle-codebase` | Refactors an existing codebase in one pass so pieces that change together live together. It lists every hidden link, needless link, surplus piece and special case, redesigns from first principles, fixes everything, and repeats with subagents until nothing worth fixing is left. Optionally removes comments that only restate the code and tests that wouldn't catch a real bug. You invoke it yourself; the model doesn't start it on its own. |

## Install

From Claude Code:

```text
/plugin marketplace add <path-to>/better-api-skills
/plugin install betterapi@better-api-skills
```

Or load it for one session without installing:

```bash
claude --plugin-dir <path-to>/better-api-skills
```

After editing a skill, run `/plugin marketplace update better-api-skills` (or restart the session) to pick up the change.

## Layout

```
better-api-skills/
├── .claude-plugin/
│   ├── plugin.json         the betterapi plugin; lists its skills
│   └── marketplace.json    a local marketplace offering it
├── spec-writing/
│   ├── SKILL.md            the workflow: interview → research → principles → spec → untangle → files → git
│   ├── references/         spec template, architecture, untangling rules, audit prompts, building blocks,
│   │                       frameworks, project-file templates
│   └── scripts/check_anchors.py   checks a Markdown file's in-page links
└── untangle-codebase/
    ├── SKILL.md            the refactor: list problems → redesign → fix → check until clean
    └── LICENSE             MIT, from the skill's upstream repository
```

## Where it came from

`untangle-codebase` is copied unchanged from [caldoai/skills](https://github.com/caldoai/skills/tree/main/skills/untangle-codebase), under the MIT license in `untangle-codebase/LICENSE` (Copyright (c) 2026 Maze). To update it, copy the upstream `SKILL.md` again.

spec-writing combines a general feature-spec workflow with the untangle-codebase method, applied to a design before any code exists, and with the patterns that untangling earlier better-api designs produced. `references/untangle-rules.md` is an adapted copy of that method, so a change to `untangle-codebase` isn't picked up there on its own. Port it by hand when it matters.

`references/building-blocks.md` records the libraries as they were on 2026-11-12. The skill tells the agent to verify every capability against the code, so the file guides research rather than replacing it. Refresh it when a library changes a lot.
