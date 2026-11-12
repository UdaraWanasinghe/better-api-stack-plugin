# Audit prompts

Give each round to a **fresh** subagent, so its reading isn't anchored on yours. Give it the files and the backbone sections, never your own list of problems. Run rounds one at a time: each audits the spec as the last round's fixes left it.

| Round | Prompt | Bar |
| --- | --- | --- |
| 1 | Broad | Everything worth fixing before implementation |
| 2, 3 | Strict | Only what would make a builder build the wrong thing, find a requirement unbuildable, or create a cycle |

**After each round:**
1. Group the findings by their deeper cause, and fix each cause by redesign.
2. Record the fixes in the Decisions table.
3. Search the spec for the old names of everything the round removed.
4. Run `python3 <this skill's directory>/scripts/check_anchors.py <project>/SPEC.md`.

**Stop when** a round ends "No remaining issues worth fixing", or after round 3. Put what's left under open questions or into `BACKLOG.md`.

## Round 1: broad

```text
Audit a design spec. Do NOT edit any file. Read in full <project>/SPEC.md (read it in chunks if it's long).

Context: no code exists yet. The spec must let the code built from it start "untangled". The guiding question is: should these pieces change together? Pieces that change together live together; pieces that change for different reasons aren't tied; everything depends on what changes less.

Report every place the design gets it wrong, in these categories:

**Hidden links:** pieces that must change together, where the design doesn't show it. The same rule, list, value or fact in more than one place; a stored value that duplicates a derivable one; a relationship stored on both sides; host config that must match plugin internals; a convention callers must remember (a middleware every endpoint must mount, a job the host must schedule).

**Needless links:** dependence on another plugin's internals (endpoint paths, translation keys, tables) where a stable interface exists; stable code depending on volatile code; a general mechanism with a parameter only one workflow understands; a server API that owns wording or locale.

**Surplus:** options, settings or flags for things that never vary; operations that repeat another with a filter; models that could be fields; statuses that could be derived; things declared that nothing uses.

**Special cases:** anything that exists for one situation instead of following from a general rule. An if for one role, entity or value; magic thresholds; inconsistent lifecycles or vocabulary between similar records.

Also check that every requirement in the brief → module table is still covered, and that every journey in §6 uses operations that exist in the catalog.

Format: a flat bullet list, each item `§section — category — the problem in one or two sentences — why it's a tangle`. Then up to 8 bullets proposing the deepest single fixes, each one fix behind several problems, naming the problems it removes. Under 1,800 words.
```

## Rounds 2 and 3: strict

Fill in `<backbone>`, the sections the design rests on, and `<removed>`, the concepts earlier rounds removed. That second list is how the round catches leftovers.

```text
Audit a design spec for blocking issues. Do NOT edit any file. Read in full <project>/SPEC.md and <project>/CLAUDE.md if it exists.

Context: no code exists. The spec has been revised so that the code built from it starts untangled. The backbone is <backbone: e.g. §5.0 record rules and parent table; §8.4 read/start/continue; §9.3 folder table, module layers, aggregates, workflows, ports; §9.5 policy shape; §9.6 operation catalog>. Check everything else against it.

Use a strict severity bar. Report only issues that would make a builder who reads carefully:
- (a) build behaviour that contradicts the spec elsewhere;
- (b) find no way to build a stated requirement, because the definition or operation is genuinely absent;
- (c) create a dependency cycle, have a module read its own or a higher layer, or depend on another plugin's internals.

Don't report wording, obvious detail, open questions, later phases, or the special cases the spec keeps on purpose. If you're unsure whether something blocks, leave it out.

Check in particular:
- every module operation against the layer of each module whose data it needs (an operation needing a higher layer must be an aggregate or a workflow);
- each workflow and aggregate against the modules it names;
- the journeys against the catalog;
- the parent table against the modules and the data shapes;
- leftovers of removed concepts: <removed>.

Format: a bullet list by severity, each `§section — (a)/(b)/(c) — problem — fix` in one or two sentences. End with exactly one line: "No remaining issues worth fixing" or "N issues worth fixing". Under 700 words.
```
