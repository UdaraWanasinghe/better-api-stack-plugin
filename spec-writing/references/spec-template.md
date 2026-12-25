# SPEC.md template

The outline of a whole product on better-api. Keep the section order. A top-level section that doesn't apply stays, with one line saying why; a subsection whose optional part is out of scope is left out, as section 9 says.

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
**Names:** `<app>` (the app, in kebab-case), the npm scope `@<scope>`, and the tenant, `<tenant>` (what the product calls an organization, such as a clinic or a workspace)
**Checked against:** building-blocks.md of <its date>, and the capabilities confirmed in a library's checkout (§15)
**Target:** <launch or milestone, or "set once Q<n> is decided">

## Contents
<numbered links to every top-level section>
```

### Names

The header's **Names** line gives the placeholders that `architecture.md` and the files copied into the project use:

| Placeholder | Is | Example |
| --- | --- | --- |
| `<app>` | The app's name, in kebab-case in package names, paths and endpoint names, and in camelCase in code | `order-desk`, `@acme/order-desk-plugin`, `get-order-desk-access`; `orderDeskPlugin` |
| `<App>` | The same name in PascalCase | `OrderDeskProvider` |
| `<APP>` | The same name in SCREAMING_SNAKE_CASE | `ORDER_DESK_ERROR_CODES` |
| `<scope>` | The npm scope the user owns | `acme` |
| `<tenant>`, `<tenants>`, `<TENANT>` | The product's word for an organization, singular and plural, and in SCREAMING_SNAKE_CASE | `store`, `/stores/$slug`, `STORE_READ_ONLY` |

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
- **The product principles** (SKILL.md's principles step), each with its reason. They come before any feature, because every feature follows from them.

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
- *(if portal)* **What end customers see:** the sharing rule. Each field's audience is a column of its module's field table (§5).
- **Platform roles** *(if platform admin)*.
- **How isolation is enforced.**

**5. Feature specifications**
- **5.0 Shared record rules,** written first: what [architecture.md's section for §5.0](architecture.md#4-shared-record-rules-spec-50) holds.
- **Then one subsection per module.** Each gives:
  - its purpose, in one sentence;
  - the fields it records (table: field, type, required, audience *(if portal)*, notes);
  - its rules, and for a record with steps its state machine, as [architecture.md's section for §5.0](architecture.md#4-shared-record-rules-spec-50) says: the diagram, and what each operation answers in each state;
  - its screens, saying what the user notices first, with the primary, secondary and tertiary actions.

  Map the brief's requirements to modules in a table at the top, so nothing in the brief goes missing.
- *(if landing page)* **Then the landing page,** the last subsection, in the words of [knowledge/landing-page.md](../assets/project/knowledge/landing-page.md), which the builder reads with it. It gives:
  - **the buyer** it convinces, a persona of §3, and what they need to believe before they act;
  - **the promise:** the headline and subhead, drafted in the buyer's words from §2's quotes;
  - **the patterns** picked in the interview: the hero, the sections, the business model and the style, each linked to its row in Decisions;
  - **the sections in order:** for each, the step it moves the buyer (what is this, is it for me, does it work, can I trust it, how do I start), what it says, what it shows, the module of §5 it draws on, and the round of §12 it arrives in, once what it claims is built. Nothing promised that v1 doesn't build;
  - **the primary action,** its words, and where it leads: auth-ui's sign-up, a demo-booking link from an environment variable (§10), or an email capture, whose storage is then designed like any feature;
  - **the proof:** what's real today, and the slots for proof that will come, which ship empty rather than invented;
  - **the visual direction:** §9's design direction taken further for this page: the concept in one sentence, drawn from the domain, with the mood, palette, type, motif and motion it implies. The builder refines it, but doesn't trade it for a generic look;
  - **the objections** the page answers, and the FAQ.

**6. Key user journeys**
- One per major flow: actor, goal, numbered steps with the rules enforced at each, the end state, and the failure paths.
- Name the operations and screens each step uses, so §9's catalog can be checked against them.

**7. Data**
- Storage conventions.
- An entity–relationship diagram (Mermaid).
- An entity catalog: entity, owner (plugin or module), kind, relations.
- The key JSON shapes, with the common fields stated once.

**8. Subscription and billing** *(if billing)*
- Who pays.
- Plans as allowances.
- How entitlements are resolved.
- Access modes and what each allows.
- Plan changes.
- Billing screens and permissions.

**9. Technical architecture.** Follow [architecture.md](architecture.md). These six subsections keep their numbers, so citations to them stay valid:
- **9.1** principles;
- **9.2** monorepo layout;
- **9.3** dependency rules;
- **9.4** server composition for the chosen framework;
- **9.5** the plugin's internal design;
- **9.6** the operation catalog.

Each holds what the architecture.md section naming it says. Then, numbered on, one subsection each for: file storage *(if files)*, the activity declaration *(if audit)*, notifications, UI architecture, the host app and its e2e mode, e2e, the example app *(if example app)*, and the docs site *(if docs site)*, from the architecture.md sections headed "(spec §9)". A subsection whose part is out of scope is left out.

**10. Non-functional requirements**
- Security, privacy, safety (if the domain has any), performance (a table of targets), scalability, retention and deletion, availability and recovery, devices, accessibility and internationalization, auditability, quality and testing, observability (metrics, logs, alerts, debugging).
- Configuration: every environment variable. The host contract stays in §9.4.

**11. Success metrics**
- Product metrics, each with a formula and a target.
- In-product analytics, each with a formula.

**12. Phased roadmap**
- The phases, each ending in a working app the user can try, merged into main and approved before the next starts. When the user has set a goal and left the build to run, reviews replace the approvals, some at once and some in batches. What Phases 0 and 1 hold is the same in every project, so TODO.md lists it ([plan-templates.md](plan-templates.md#todomd)) and this section gives only what's this product's own:
- **Phase 0, structure:** the upstream dependencies, what the landing page's first version holds *(if landing page)*, and any exit criteria beyond TODO.md's.
- **Phase 1, the basic UI:** which kit pages are in, the navigation as the user sees it at this point, what the landing page gains *(if landing page)*, and any exit criteria beyond TODO.md's.
- **Phase 2, the product:** the MVP, as numbered slices, grouped into tracks. A slice is one thing a user can do from start to finish, with its operations, rules, screens, words, seed records and journey in `e2e/`. Never a layer, such as "all the endpoints" and then "all the screens".
  - **The first slice is the groundwork:** the plugin's shell, enforcement, the generated suites and the product's roles, with one small thing to try, such as the <tenant>'s own settings, seen and changed by the roles that may. Everything else waits for it, so it carries no feature of its own.
  - **The second is the smallest that shows what the product is for.** Order the rest by what the user most needs to judge early, then by dependency. A slice depends only on slices before it.
  - **Group the slices into tracks,** lines of slices that need nothing from each other, such as care, money and stock. Draw what depends on what first, from §9.3's layers and §9.6's operations, then cut it into two to four tracks. A slice that several tracks need comes before they part.
  - **Give each slice two lines on this:** **Needs**, the slices whose operations or records it uses, and **Beside**, the slices it can be built at the same time as. Two can, when neither needs the other and they don't change the same records, operations or screens. State what a slice really needs, not merely what comes before it: each needless **Needs** makes a finished slice wait to merge.
  - Keep a slice small enough to try in one sitting. Split one that has more than one journey, unless they make no sense apart.
  - After the features come the example app *(if example app)*, the landing page's final polish *(if landing page)*, and the docs site *(if docs site)*, each a slice. The polish builds nothing from scratch: it reviews the whole page's story and design, retakes its visuals from the finished screens, and checks its speed, search and accessibility. The last slice is the acceptance walkthrough against §14.
  - **Go deep enough to build from.** For each record a slice brings, say how a mistake in it is corrected, undone or ended, who may do that, and what two people at once would do to it. For each step, say what happens when the thing it needs is missing.
  - Give each slice what it delivers, the modules of §5 and operations of §9.6 it covers, what the user can try, what it adds to or changes on the landing page *(if landing page)*, and its exit criteria. Every v1 module and operation is in exactly one slice.
- **Later phases,** in slices too once they're planned.
- A one-paragraph "not in v1" summary.

**13. Assumptions, constraints, dependencies, open questions, decisions**, numbered as here, since the other project files cite them:
- **13.1 Assumptions:** each with what happens if it's wrong.
- **13.2 Constraints,** with a **How the work is done** table from the interview, which the project's rules read: how many slices share a review, the kits the user trusts, the ports and addresses kept for the user, the computer's memory, and so how many tracks run at once.
- **13.3 Dependencies on other repositories:** repository, need, impact, what happens if it doesn't land.
- **13.4 Open questions:** each with its background in plain words, options and a recommendation, so the user can answer it without knowing the subject.
- **13.5 Decisions:** a table of `#`, the decision, why, and what was rejected.
- **13.6 Special cases kept,** each with its reason.

**14. Acceptance criteria**
- Checkboxes, grouped. Start with a **Structure** group: the checks that keep the code untangled as it grows.
  - every route is registered through `createOperation` with a policy;
  - the generated suites (§9.5) pass;
  - every lifecycle is a state machine that passes `knowledge/state-machines.md` §8, and the user has reviewed its drawing;
  - the dependency check passes;
  - `init` refuses a wrong composition.
- *(if landing page)* A **Landing page** group: the checklist of `knowledge/landing-page.md` §9, with the product's own five-second answer (what it does, who it's for, what to click) and its Core Web Vitals targets.
- A **Design and words** group: every screen passes `knowledge/ui-design.md` §8 and `knowledge/ui-copy.md` §8, the user approved the design direction (§9) on real screens, and a native speaker has read each language.
- A table of edge cases with the expected behavior.

**15. References**
- A link to each capability confirmed in a library's checkout, with the date checked.
- The outside standards and conventions referred to.

## Writing rules

- **Building blocks.** A capability the spec comes to rely on while writing is checked as SKILL.md's research step says.
- **Contract, not implementation.** Shapes, operations, rules and errors, not function bodies. An infrastructure choice appears only where it constrains the design, with the reason.
- **One meaning, one place.**
  - The spec has its own single sources: §5.0 for record rules, §9.5 for policy shape, the policies for permissions, the schema for audience.
  - Other sections refer to them rather than restating them.
  - A table that summarizes a source says it's a summary.
- **The smallest useful version.** What v1 leaves out is stated as a non-goal or a later phase, never implied.
- **Frontend.**
  - Start from users' goals and tasks, not screens.
  - Words the spec gives for the interface (labels, headlines, errors) are written to [knowledge/ui-copy.md](../assets/project/knowledge/ui-copy.md), since builders copy them as they stand.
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
- **Numbers, ids and links.** Number the sections so they can be cited (§5.0, §9.3). Product principles are P1…, architecture principles A1…, decisions D1…, questions Q1…, assumptions A-1…. Cross-reference with anchor links.
