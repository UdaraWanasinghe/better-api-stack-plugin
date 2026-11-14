# SPEC.md template

The usual feature-spec outline (Summary, Problem, Goals and Non-goals, Technical Specification, Architecture, Configuration, Observability, Acceptance Criteria, Documentation, Open Questions, Success Metrics, References), extended for a whole product on better-api. Keep the section order. A section that doesn't apply stays, with one line saying why. Number the sections so they can be cited (§5.0, §9.3) and give every decision, question and principle an id (P1, D1, Q1).

## Contents
- [Header](#header)
- [Sections](#sections)
- [Writing rules](#writing-rules)

## Header

```markdown
# <Product name>: <one-line description>

**Status:** Draft
**Author:** <user's name>
**Created:** <YYYY-MM-DD>
**Checked against:** the building blocks and versions verified in step 3, with the date
**Target:** <launch or milestone, or "set once Q<n> is decided">

## Contents
<numbered links to every top-level section>
```

## Sections

**1. Summary**
- One paragraph on what's being built and why it matters.
- A table of the building blocks it composes (need → library → which package).
- The five or six decisions that shape everything else, each linked to its row in Decisions.
- What the first version replaces on day one.

**2. Problem, goals, value and principles**
- **What's broken today:** concrete pain points.
- **User feedback:** direct quotes from the brief or the user, which justify decisions later.
- **Who's affected.**
- **Goals:** three to five specific, measurable outcomes. "Improve performance" isn't one.
- **Non-goals (v1):** what v1 deliberately leaves out, each with its reason: too complex for v1, low demand, waiting for validation. Without them, everything ends up in scope.
- **The value per stakeholder,** as a table.
- **The product principles from step 4,** each with its reason. They come before any feature, because every feature follows from them.

**3. Users and market**
- Segments, with how well v1 fits each.
- Personas: context, top tasks, device.
- Market assumptions: languages, units, regions, devices.

**4. Users, roles and access**
- **Identities:** a table of easily confused concepts (user, member, end customer…) with their owners.
- **Who is not a member, and why.** For example, end customers who must not see the staff directory.
- **Roles:** what each is for.
- **Permissions:** resource → actions.
- **Default grants:** a matrix that includes the other plugins' permissions.
- **Special capabilities,** such as signing or approving, each as one rule.
- **What end customers see:** the audience of each field.
- **Platform roles.**
- **How isolation is enforced.**

**5. Feature specifications**
- **5.0 Shared record rules,** written first: record kinds and their lifecycle, the parent table, derived values, fixed values, what isn't a record. See [architecture.md](architecture.md).
- **Then one subsection per module.** Each gives:
  - its purpose, in one sentence;
  - the fields it records (table: field, type, required, notes);
  - its rules;
  - its screens, saying what the user notices first, with the primary, secondary and tertiary actions.

  Map the brief's requirements to modules in a table at the top, so nothing in the brief goes missing.

**6. Key user journeys**
- One per major flow: actor, goal, numbered steps with the rules enforced at each, the end state, and the failure paths.
- Name the operations and screens each step uses, so §9's catalog can be checked against them.

**7. Data**
- Storage conventions.
- An entity–relationship diagram (Mermaid).
- An entity catalog: entity, owner (plugin or module), kind, relations.
- The key JSON shapes, with the common fields stated once.

**8. Subscription and billing** (if billing is in scope)
- Who pays.
- Plans as allowances.
- How entitlements are resolved.
- Access modes and what each allows.
- Plan changes.
- Billing screens and permissions.

Mark it not applicable otherwise.

**9. Technical architecture.** Follow [architecture.md](architecture.md):
- principles;
- monorepo layout;
- dependency rules (between packages and inside the plugin);
- server composition for the chosen framework;
- the plugin's internal design (policies, kernel, layers, aggregates, workflows, ports, options, errors);
- the operation catalog;
- file storage, if any;
- the activity declaration;
- UI architecture;
- the host app;
- the example app and the docs site, each only if the user chose it. Otherwise mark it not applicable, with the reason.

**10. Non-functional requirements**
- Security, privacy, safety (if the domain has any), performance (a table of targets), scalability, retention and deletion, availability and recovery, devices, accessibility and internationalization, auditability, quality and testing, observability (metrics, logs, alerts, debugging).
- Configuration (the environment variables, and the host contract) goes here or in §9's composition. Say where.

**11. Success metrics**
- Product metrics, each with a formula and a target.
- In-product analytics, each with a formula.

**12. Phased roadmap**
- Phase 0: foundations and upstream dependencies.
- Phase 1: the MVP, with exit criteria.
- Later phases.
- A one-paragraph "not in v1" summary.

**13. Assumptions, constraints, dependencies, open questions, decisions**
- **Assumptions:** each with what happens if it's wrong.
- **Constraints.**
- **Dependencies on other repositories:** repository, need, impact, what happens if it doesn't land.
- **Open questions:** each with options and a recommendation.
- **Decisions:** each with its reason and what was rejected. Fixes from untangling land here, with the problems they solve.
- **Special cases kept,** each with its reason.

**14. Acceptance criteria**
- Checkboxes, grouped. Start with a **Structure** group: the checks that keep the code untangled as it grows.
  - every route is registered through the factory with a policy;
  - `get-<app>-access` agrees with the endpoints;
  - the dependency check passes;
  - the lifecycle matrix holds;
  - `init` refuses a wrong composition.
- A table of edge cases with the expected behaviour.

**15. References**
- GitHub URLs to the building blocks checked, with the date checked.
- The outside standards and conventions referred to.

## Writing rules

- **Contract, not implementation.** Shapes, operations, rules and errors, not function bodies. An infrastructure choice appears only where it constrains the design, with the reason.
- **One meaning, one place.**
  - The spec has its own single sources: §5.0 for record rules, §9.5 for policy shape, the policies for permissions, the schema for audience.
  - Other sections refer to them rather than restating them.
  - A table that summarizes a source says it's a summary.
- **Be honest about the building blocks.** Every capability is verified, or listed as a dependency.
- **The smallest useful version.** What v1 leaves out is stated as a non-goal or a later phase, never implied.
- **Frontend.**
  - Hierarchy is the main tool: say what matters most on each screen, what the user must notice first, and why.
  - Name primary, secondary and tertiary actions.
  - Use constraints to cut complexity and decision fatigue. Prefer clarity and scannability over completeness.
  - Keep semantic correctness apart from visual importance: structure decides an element's role, not how prominent it should look.
  - Don't assume users understand the feature. Design for learnability and low cognitive load.
  - Call out assumptions, risks and unknowns instead of hiding them in UI, and say where a decision should wait for real usage.
- **Avoid the common failures:**
  - a solution written before the problem is understood;
  - vague goals, or no non-goals;
  - open questions without a recommendation;
  - no user quotes or evidence;
  - acceptance criteria that only say "it works".
- **Challenge the scope before calling it done.** Ask whether v1 does more than it must, and reread the user's quotes to stay grounded.
- **Ids and links.** Principles P1…, decisions D1…, questions Q1…, assumptions A-1…. Cross-reference with anchor links, and run the link check when you're done.
