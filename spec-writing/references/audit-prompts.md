# Audit prompts

Audit the spec in up to three rounds. Give each round to a **fresh** subagent, so its reading isn't anchored on yours. Give it the prompt below with every `<placeholder>` filled in, never your own list of problems. Run rounds one at a time: each audits the whole spec as the last round's fixes left it, because a fix can introduce a new tangle. Where subagents aren't available, run each round yourself: reread the whole spec against the prompt's checklist.

| Round | Prompt | Bar |
| --- | --- | --- |
| 1 | Broad | Everything worth fixing before implementation |
| 2, 3 | Strict | Only what would make a builder build the wrong thing, find a requirement unbuildable, or create a cycle |

**After each round:**
1. Group the findings by their deeper cause, and fix and record each cause, as [untangle-rules.md](untangle-rules.md) says.
2. Run the link check from SKILL.md's "Write SPEC.md" step.

**Stop when** a round ends "No remaining issues worth fixing", or after round 3. Then put what's left where it belongs: a choice the user has to make goes under the spec's open questions (§13.4), and a flaw a builder can fix goes into `BACKLOG.md`.

## Round 1: broad

```text
Audit a design spec. Do NOT edit any file. Read in full <project>/SPEC.md (read it in chunks if it's long).

Context: no code exists yet. The spec must let the code built from it start "untangled". First read the sections "The one question" and "Listing problems" of <this skill's directory>/references/untangle-rules.md: they define the question and the categories.

Report every place the design gets it wrong, in those categories: hidden links, needless links, surplus and special cases.

Also check that every requirement in the brief → module table is still covered, and that every journey in §6 uses operations that exist in the catalog.

Format: a flat bullet list, each item `§section — category — the problem in one or two sentences — why it's a tangle`. Then up to 8 bullets proposing the deepest single fixes, each one fix behind several problems, naming the problems it removes. Under 1,800 words.
```

## Rounds 2 and 3: strict

Fill in `<backbone>`, the sections the design rests on, and `<removed>`, the concepts earlier rounds removed. That second list is how the round catches leftovers.

```text
Audit a design spec for blocking issues. Do NOT edit any file. Read in full <project>/SPEC.md.

Context: no code exists. The spec has been revised so that the code built from it starts untangled. The backbone is <backbone: e.g. §5.0 record rules and parent table; §8's access modes and the policy effects each allows (read, start, continue); §9.3 folder table, module layers, aggregates, workflows, ports; §9.5 policy shape; §9.6 operation catalog>. Check everything else against it.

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
