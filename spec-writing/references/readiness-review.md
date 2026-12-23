# Readiness review

Once the spec is written, a fresh reader checks it once for what would stop a builder: a contradiction, a requirement with no way to build it, or a read or a write in a layer the spec forbids. It doesn't look for a better structure.

Give the review to a **fresh** subagent, so its reading isn't anchored on yours, with the prompt below and every `<placeholder>` filled in, never your own list of problems. Where subagents aren't available, reread the whole spec against the prompt's checklist yourself.

**After it:**
1. Fix each finding in the spec, unless its fix is the user's to choose. A fix that changes a decision is recorded in §13.5.
2. Run the link check from SKILL.md's "Write SPEC.md" step again.
3. What's left is a choice the user has to make. It goes under §13.4 (open questions), with its options and a recommendation.

The review runs once. It isn't repeated after the fixes.

## The prompt

Fill in `<backbone>`, the sections the design rests on.

```text
Review a product spec for readiness to build. Do NOT edit any file. Read in full <project>/SPEC.md (read it in chunks if it's long).

Context: no code exists yet. The design rests on <backbone: e.g. §5.0 record rules and parent table; §8's access modes and the policy effects each allows (read, start, continue; read and write without billing); §9.3 folder table and module layers; §9.5 policy shape; §9.6 operation catalog>. Check everything else against it.

Report only issues that would make a builder who reads carefully:
- (a) build behavior that contradicts the spec elsewhere;
- (b) find no way to build a stated requirement, because a definition or an operation is missing;
- (c) put a read or a write in a layer the spec's dependency rules forbid, create a dependency cycle, or depend on another plugin's internals.

Don't report wording, style, obvious detail, open questions, later phases, the special cases the spec keeps on purpose (§13.6), or ways the design could be structured differently.

Check in particular:
- every requirement in the brief → module table against the modules and operations that cover it;
- every journey in §6 against the operation catalog;
- every journey in §6 against what the host app's e2e mode seeds and fakes, so e2e can walk it;
- every operation against the layer of each module whose data it needs;
- the parent table against the modules and the data shapes;
- every v1 module and operation against §12's slices: each is in exactly one, and no slice needs something a later one builds;
- every phase and slice of §12 as a working app on its own: what a user can do at its end, with nothing on screen that isn't built yet, the landing page's sections and claims among them.

Format: a bullet list by severity, each `§section — (a)/(b)/(c) — problem — fix` in one or two sentences. End with exactly one line: "Ready to build" or "N issues to fix". Under 700 words.
```
