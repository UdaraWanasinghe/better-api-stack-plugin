# better-api-skills

Claude Code skills for building products on the better-api stack: better-api, ui-kit, auth-ui, admin-ui, organization-ui, vault-ui and better-billing. The plugin is named `betterapi`, so its skills are invoked as `/betterapi:<skill>`.

| Skill | What it does |
| --- | --- |
| `/betterapi:spec-writing` | Starts a new project. It interviews you about the requirements, the framework and the git remote. Then it writes a reviewed, implementation-ready `SPEC.md` plus `TODO.md`, `BACKLOG.md`, `CLAUDE.md`, `DOCS.md`, `DESIGN.md`, `PLUGINS.md`, `SECURITY.md`, `TEST.md`, `UNTANGLE.md` and the workspace scripts for a new better-api monorepo, commits it and, if asked, pushes it. |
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
│   ├── SKILL.md            the workflow, step by step
│   ├── references/         spec template, architecture, readiness review, building blocks, frameworks,
│   │                       project-file templates, and the files copied into the project as they are:
│   │                       CLAUDE.project.md (its CLAUDE.md), DOCS.md, DESIGN.md, PLUGINS.md, SECURITY.md,
│   │                       TEST.md, UNTANGLE.md, and scripts/ (the local registry, local deps, releases, test preload)
│   └── scripts/check_anchors.py   checks a Markdown file's in-page links
└── untangle-codebase/
    ├── SKILL.md            the refactor: list problems → redesign → fix → check until clean
    └── LICENSE             MIT, from the skill's upstream repository
```

## Where it came from

`untangle-codebase` is copied unchanged from [caldoai/skills](https://github.com/caldoai/skills/tree/main/skills/untangle-codebase), under the MIT license in `untangle-codebase/LICENSE` (Copyright (c) 2026 Maze). To update it, copy the upstream `SKILL.md` again.

spec-writing combines a general feature-spec workflow with the patterns that untangling earlier better-api designs produced. The project's `UNTANGLE.md` carries the untangle-codebase method as standing rules for its code, on top of better-api's conventions. It's an adapted copy, so a change to `untangle-codebase` isn't picked up there on its own. Port it by hand when it matters.

`references/SECURITY.md` adapts the method of Cloudflare's [security-audit skill](https://github.com/cloudflare/security-audit-skill) (MIT license, Copyright (c) 2025-2026 Cloudflare, Inc.) to a better-api product: its finding bar, execution safety, coverage, validation, severity and anti-patterns, and the attack classes that apply to this stack, mapped onto better-api's principals and files. It's written anew rather than copied, so port a change in the upstream method by hand when it matters.

`references/building-blocks.md` is the dated source the spec relies on for what each library offers. Refresh it when a library changes a lot, and add the capabilities a spec's report names.
