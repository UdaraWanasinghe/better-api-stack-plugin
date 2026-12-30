---
name: spec-writing
description: Starts a new product on the better-api stack (better-api, ui-kit, auth-ui, admin-ui, organization-ui, activity-ui, vault-ui, better-billing). It interviews the user about their requirements, then writes an implementation-ready SPEC.md and the files that go with it (build plan, backlog, and the rules agents follow while building) for a new monorepo, commits them, and pushes them if asked. Use it whenever the user wants to start, plan, spec or set up a new app, product, SaaS or platform on better-api or its UI kits and plugins, even if they only paste a product brief or say "new project".
argument-hint: "[product brief or requirements]"
---

# Spec writing for a new better-api project

You turn a product brief into a new repository whose first commit holds a specification good enough to build from, and the rules its builders follow: better-api's conventions, and on top of them the rules that keep the code **untangled** as it grows, so pieces that change together live together, pieces that change for different reasons stay untied, and everything depends on what changes less. Untangled code saves the agents who build it from searching, breaking things silently and debugging blind.

The new repository holds these files:

| Files | What they are | Made in |
| --- | --- | --- |
| `SPEC.md` | The product and technical specification: the deliverable that matters most | Step 5 |
| `TODO.md` | The build plan in rounds, each ending on a working app, with a **Try it** and a **Done when** line | Step 7, from a template |
| `BACKLOG.md` | Open issues that need the user, by severity, empty at first | Step 7, from a template |
| `AGENTS.md`, `knowledge/`, `.agents/`, `.claude/agents/`, `lint/`, `suites/`, `scripts/` | The rules, skills, subagents, shared lint rules, shared test suites and workspace scripts its builders use. [assets/project/AGENTS.md](assets/project/AGENTS.md) is their index and says what each is for | Step 7, copied from [assets/project/](assets/project/) |
| `CLAUDE.md`, `.claude/skills`, `.gitignore` | One line, `@AGENTS.md`; a link to `../.agents/skills`; and `.claude/worktrees/`, where each round is built | Step 7, by the copy script |

`SPEC.md` lays out the monorepo as [references/architecture.md](references/architecture.md#2-monorepo-layout-spec-92) does. This skill writes only the files above: creating the folder tree is Phase 0 of `TODO.md`, done when building starts, not now.

This skill's own references, each read at the step that names it:

| Reference | Holds |
| --- | --- |
| [references/interview.md](references/interview.md) | What to ask the user, in order |
| [references/building-blocks.md](references/building-blocks.md) | What each better-api library offers, the skins, and the known gaps |
| [references/frameworks.md](references/frameworks.md) | The frameworks to offer, and how each mounts the API |
| [references/spec-template.md](references/spec-template.md) | `SPEC.md`'s sections and writing rules |
| [references/architecture.md](references/architecture.md) | The default architecture, which SPEC §9 adapts |
| [references/readiness-review.md](references/readiness-review.md) | The review of the finished spec |
| [references/plan-templates.md](references/plan-templates.md) | The templates of `TODO.md` and `BACKLOG.md` |

## How the project is built

The spec and the plan are written for this order, so keep it in mind from the interview on:

| Phase | What it builds | What the user can try at its end |
| --- | --- | --- |
| **0: structure** | The directory structure, the tooling, an app that starts and the first version of its landing page, designed | The landing page, with a first look at the design direction, and signing in |
| **1: the basic UI** | The kits' screens, set up as one designed product: the navigation, accounts, organizations, and administration and billing where in scope | Everything the kits do, in the product's look and words |
| **2: the product** | The product's plugin, screens and business logic, one slice at a time | One more thing the product does, after each slice |

- **Every round ends in a working app.** A round is Phase 0, Phase 1 or one slice of Phase 2. It's built in a git worktree, merged into main, and handed to the user to try.
- **The landing page grows with the app,** when the spec has one. It's designed in Phase 0, each later round updates it with what the app can now do, and a late slice polishes it as a whole.
- **The next round waits for the user's approval.** Their feedback is built the same way first.
- **What can be built at once is planned in the spec.** Phase 2 starts with a groundwork slice, and the slices after it are grouped into tracks that need nothing from each other. A single line of slices makes every one wait for all before it.
- **Or the user sets a goal,** such as completing the app, and the build runs on its own. The agent then makes the open decisions itself, each from the industry's standard and with a reason that fits the situation, and asks early about what reason can't settle. Reviews replace the user's approvals: at once for what everything rests on and what touches money, safety, privacy or sign-in, in batches for the rest, with a batch's findings fixed before the next batch starts. `AGENTS.md` and `knowledge/round-review.md` say how.
- **The bar for the UI is a professional designer's work,** with words that read as a person would say them, in every language. `knowledge/ui-design.md` and `knowledge/ui-copy.md` make both checkable, and the spec gives each product its own design direction, voice and glossary.

## How to ask

**Every question goes to the user as a questionnaire,** through `AskUserQuestion`, never as plain questions in your reply. A questionnaire lets the user answer in a click and still say something of their own; a list of plain questions makes them write an essay.
- **Suggest the answers.**
  - Each question offers 2–4 options; a "which of these apply" list longer than four is split across questions. Your recommendation comes first, with "(Recommended)" at the end of its label.
  - Each option's description says what choosing it means for the product: its cost, what it rules out.
  - The user can always pick "Other" and type their own idea (a different URL, path or reading), so options never trap them. Don't add an "Other" option yourself.
  - With only one real answer to suggest, add the nearest alternative you'd accept as the second option. With none, don't ask: say in your reply which default you're using.
- **Even open-looking questions have suggestions.** Offer what you can read or infer:
  - the app name from the brief;
  - the author from `git config user.name`;
  - a remote found in an existing checkout;
  - "English only" for languages, "No fixed date" for a timeline;
  - the likely answers to a product question ("individual accounts" or "shared team workspaces").
  
  Don't write "please describe…".
- **Batch them.**
  - Put up to four questions in each call, and make as many calls as you need.
  - Group related questions.
  - Ask first what changes later questions: who pays before the credit rules, the framework before the host details.
  - Skip what the brief already answers.
- **Make each question stand on its own.** The dialog may hide what you wrote before it, so name the thing you're asking about inside the question, and put any context it needs in the question or an option's description.
- **Explain the background.** Write for someone who barely knows the subject: they can't answer a question they don't understand.
  - Start with what this part of the product does and why the question comes up, in everyday words.
  - Explain a technical term where it first appears, or leave it out.
  - Say what each option means in practice, for the user and their customers, with a small example where it helps.
  - Give the reason for your recommendation, not only the label.
- **Never guess.** Recommend and default to the industry's standard where it fits this product, with a reason you can state. When no reason settles a choice that matters, ask, and ask early, before other answers build on it.
- **Use `multiSelect`** for "which of these apply" questions, such as the optional parts.
- **Use `preview`** when the options are structures the user should compare side by side: a domain model, a plan table, a route layout.

This applies to every step that asks something, not only the interview.

## Steps

Work through the steps in order. Each ends on a condition that tells you it's done.

### 1. Interview

Read the brief from the arguments and the conversation, and anything it points to (an existing package, an old repository). Then ask, as [How to ask](#how-to-ask) says, for everything it leaves open. Use as many questionnaire rounds as it takes, with your recommendations, inferred from the brief, as the suggested answers.

[references/interview.md](references/interview.md) lists what you need, in the order to ask it, with the options to offer for each.

**Done when** every item has an answer, from the brief, a questionnaire or a default you stated, and no question was asked in plain text.

### 2. Confirm the domain model

Before using any domain term, write down:
- the entities and how they relate;
- the pairs that are easy to confuse: user vs member vs end customer; account vs organization; a record vs its owner.

Ask with a questionnaire ([How to ask](#how-to-ask)), with the model in an option's `preview`. The options are "This matches (Recommended)", plus one per alternative reading you considered (for example "Teams share a workspace" against "Individuals only"), each with its own preview. Corrections can also come through an option's notes.

**Done when** the user picks a model, or has corrected it and you've confirmed the correction the same way.

### 3. Research

This skill's references hold what the spec relies on: [references/building-blocks.md](references/building-blocks.md) for the building blocks, [references/frameworks.md](references/frameworks.md) for the frameworks, and [knowledge/plugin-writing.md](assets/project/knowledge/plugin-writing.md) for how a better-api plugin is written and extends the building blocks. A library's checkout is read only to confirm a capability building-blocks.md doesn't list, and to re-check a known gap the product hits ([its list](references/building-blocks.md#known-gaps)). The checkouts are normally siblings of the project directory; if the one you need isn't, ask with a questionnaire whose options are the candidate paths you found.

Run these in parallel where you can spawn subagents. Give each one the goal and the files to read, not your expected answer.

1. **Building blocks.** Check every capability the product will rely on against building-blocks.md. One it lists is taken as it says. One it doesn't list is confirmed in its library's checkout, cited, and named in the report (step 9) so building-blocks.md can be updated. What a library doesn't do becomes a part the product designs, or an **upstream dependency**, as that file's introduction tells apart. Never an imagined feature.
2. **Framework.** Read the chosen framework's row and its mount in frameworks.md.
3. **Domain facts.** Search the web where the product depends on outside facts: regulations, standards, the competition.

For a capability confirmed in a checkout, get the repository's URL with `git remote get-url origin` and its branch, and cite `https://github.com/<org>/<repo>/blob/<branch>/<path>#L<a>-L<b>`.

**Done when** you hold a list of facts with citations, and every capability the spec relies on is listed in building-blocks.md or confirmed in a checkout, designed by the product, or listed as an upstream dependency.

### 4. Derive the product principles

Write five to nine principles (P1…), each a sentence with its reason, drawn from the domain: what the product's core record is, what must never be lost, where safety beats speed, who may see what. Every later decision cites one.

These principles, not the shape of earlier specs, decide the design. When a case comes up that the spec doesn't cover, the principles settle it.

**Done when** each principle states a rule and why, and none restates another.

### 5. Write SPEC.md

Follow [references/spec-template.md](references/spec-template.md) for the sections, their order, what each must contain and the writing rules. Follow [references/architecture.md](references/architecture.md) for the generic architecture, adapted to the chosen framework and to the optional parts in scope.

Two parts are easy to write vaguely, and the builders depend on them:
- **The design direction, navigation, voice and glossary** (§9, UI architecture). Read [knowledge/ui-design.md](assets/project/knowledge/ui-design.md) and [knowledge/ui-copy.md](assets/project/knowledge/ui-copy.md) first. Derive them from the domain, the users and the chosen skin.
- **The slices of Phase 2** (§12), each something a user can do, never a layer of code, grouped into tracks, with what each one needs and what it can be built beside. The groundwork slice is the one exception, and it stays small.

The spec is long. Write it in parts: create the file with the first sections, then append the rest section by section. That keeps each write reviewable.

**Done when:**
- every section spec-template.md requires is there, handled as it says;
- the link check, `python3 <this skill's directory>/scripts/check_anchors.py <project>/SPEC.md`, reports no missing links;
- no `<placeholder>` is left, and no *(if …)* tag: an out-of-scope part's elements are dropped, and the in-scope ones keep no tag.

### 6. Review for readiness

Have the spec reviewed once, as [references/readiness-review.md](references/readiness-review.md) says: a fresh reader checks that a builder can build it, with no contradiction, no requirement left without a way to build it, and no read or write in a layer the spec forbids. Then one reader per track walks its slices for what a builder would have to invent. The review doesn't restructure the design.

**Done when** each finding is fixed in the spec, or placed in §13.4 when the user has to decide it, and the link check passes again.

### 7. Write the other files

1. **Write `TODO.md` and `BACKLOG.md`** from [references/plan-templates.md](references/plan-templates.md).
2. **Copy the rest** with `bash <this skill's directory>/scripts/copy_project.sh <project>`. It copies [assets/project/](assets/project/) byte for byte, makes `CLAUDE.md`, `.claude/skills` and `.gitignore`'s line, and checks the result. It stops before writing when the project already has a different file in the way: ask the user what to do with it, with a questionnaire.

The copied files keep `<app>`, `<App>`, `<scope>` and `<tenant>` as they are, since `SPEC.md`'s header gives the names. Never edit them in the project: a change to one is made in this skill.

**Done when:**
- the script ends with `copy check passed`;
- no `<placeholder>` or *(if …)* tag is left in `TODO.md` or `BACKLOG.md`;
- every round in `TODO.md` has a **Try it** line and ends on a **Done when** line, and its slices, tracks and needs are SPEC §12's.

### 8. Commit, and push if asked

1. **Initialize.** Run `git init -b main` unless the directory is already a repository. If it is, keep its remote, and look before you change anything. The build rules work from `main`, so when its branch has another name, ask with a questionnaire: "Rename it to main (Recommended)" or "Keep it, and create main from it".
2. **Commit** the files with a message that says what they are. Follow the user's commit conventions.
3. **Push** only if the user gave a remote:
   - set `origin` and run `git push -u origin main`;
   - if HTTPS fails for lack of credentials while `ssh -T git@github.com` authenticates, switch `origin` to the SSH form of the same URL and push again;
   - if the remote already has commits, stop and ask with a questionnaire. The options are "Push to a new branch and leave main alone (Recommended)", "Use a different remote" and "Commit locally only". Never force-push.

**Done when** the commit exists, and is pushed if the user asked.

### 9. Report

Tell the user, briefly:
- where the repository is, and what's in it;
- the five decisions that shape the design most;
- the design direction in a sentence, and the slices of Phase 2 by track, so they can object before anything is built;
- how many tracks their computer can build at once, and what would allow more;
- the upstream dependencies on building blocks;
- the capabilities confirmed in a checkout that building-blocks.md doesn't list yet, and the known gaps found closed, so it can be updated;
- the open questions that need them;
- the next step: TODO.md's Phase 0, that the build stops after each round for them to try it, and that they can set a goal instead, such as "complete the app", to have it run on its own, with reviews in place of their approval. For that, the open questions are best answered first.
