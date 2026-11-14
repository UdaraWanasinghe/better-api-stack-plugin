---
name: spec-writing
description: Starts a new product on the better-api stack (better-api, ui-kit, auth-ui, admin-ui, organization-ui, vault-ui, better-billing). It interviews the user about their requirements, then writes an implementation-ready, untangled SPEC.md together with TODO.md, BACKLOG.md, CLAUDE.md, DOCS.md and COMPONENTS.md for a new monorepo (apps/<app>-app, packages/<app>-plugin, packages/<app>-ui, e2e, scripts, plus a docs site and an example app if the user wants them), commits it, and pushes it if asked. Use it whenever the user wants to start, plan, spec or set up a new app, product, SaaS or platform on better-api or its UI kits and plugins, even if they only paste a product brief or say "new project".
argument-hint: "[product brief or requirements]"
---

# Spec writing for a new better-api project

You turn a product brief into a new repository whose first commit holds a specification good enough to build from. The design in it is **untangled** before any code exists: pieces that change together live together, pieces that change for different reasons stay untied, and everything depends on what changes less. A design untangled up front saves the agents who build it from searching, breaking things silently and debugging blind. That's why the spec, not the code, is where this work starts.

The new repository holds these files:

| File | What it is |
| --- | --- |
| `SPEC.md` | The product and technical specification: the deliverable that matters most |
| `TODO.md` | The build plan by phase, each phase ending on a **Done when** line |
| `BACKLOG.md` | Open issues by severity, empty or nearly so at first |
| `CLAUDE.md` | The rules agents follow while building: where each change goes, special cases as design signals, comments, tests |
| `DOCS.md` | better-api's documentation rules, copied byte for byte |
| `COMPONENTS.md` | ui-kit's component rules, copied byte for byte |

`SPEC.md` describes the folder tree:
- `apps/<app>-app`
- `packages/<app>-plugin`, `packages/<app>-ui`
- `e2e`, `scripts`
- `docs`, `docs-examples`, `landing` for the docs site, and `examples/<app>-ui-example` for the example app, each only if the user wants it ([step 1](#1-interview))

Creating that tree is Phase 0 of `TODO.md`, done when building starts, not now.

## How to ask

**Every question goes to the user as a questionnaire,** through `AskUserQuestion`, never as plain questions in your reply. A questionnaire lets the user answer in a click and still say something of their own; a list of plain questions makes them write an essay.
- **Suggest the answers.**
  - Each question offers 2–4 options. Your recommendation comes first, with "(Recommended)" at the end of its label.
  - Each option's description says what choosing it means for the product: its cost, what it rules out.
  - The user can always pick "Other" and type their own idea, so options never trap them. Don't add an "Other" option yourself.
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
- **Use `multiSelect`** for "which of these apply" questions: building blocks, untangling additions.
- **Use `preview`** when the options are structures the user should compare side by side: a domain model, a plan table, a route layout.

This applies to every step that asks something, not only the interview.

## Steps

Work through the steps in order. Each ends on a condition that tells you it's done.

### 1. Interview

Read the brief from the arguments and the conversation, and anything it points to (an existing package, an old repository). Then ask, as [How to ask](#how-to-ask) says, for everything it leaves open. Use as many questionnaire rounds as it takes, with your recommendations, inferred from the brief, as the suggested answers.

You need:
- **The product:**
  - what we're building;
  - the problem it solves, which is often not the one the request names first;
  - who asked for it, and their own words where there are any (quotes justify decisions later);
  - constraints: timeline, market and region, languages, devices, dependencies, launch target.
- **The product's open choices.** Every decision the brief implies but doesn't settle, each as a question with the likely answers as options. For example:
  - who holds the subscription;
  - what an AI feature produces;
  - which vendor sits behind a capability;
  - how credits reset;
  - what's private and what's shared.
- **Names and place:**
  - the app name, in kebab-case;
  - the npm scope the user owns, which gives `@<scope>/<app>-plugin` and `@<scope>/<app>-ui`. Suggest one from the brief or the git remote's owner. It's the new project's own scope, never one the libraries publish under;
  - the project directory: by default `<app>` inside the current directory, or the current directory itself when it's empty.
- **Framework.** Offer the React-capable frameworks better-api supports, since the UI kits are React components:
  - TanStack Start (Recommended);
  - Next.js;
  - React Router v7;
  - Astro.
  
  The other frameworks are reachable through "Other". If the user picks one, read [references/frameworks.md](references/frameworks.md), then ask how to handle the UI kits, using the three options it lists.
- **Building blocks in scope.** Which of billing (subscriptions), an end-user portal, file storage, platform admin and audit the product needs. Infer from the brief, and confirm.
- **Docs and example apps.** Whether the repository gets:
  - a **docs site**: `docs/`, `docs-examples/` and `landing/`, with a coverage test on every export;
  - an **example app**: `examples/<app>-ui-example`, a standalone app installing both packages from the registry, with a gallery of every component's states.

  Ask it as one question with four options, so "neither" is a single click: "Docs site and example app", "Docs site only", "Example app only", "Neither". Both earn their upkeep when other developers install `<app>-plugin` and `<app>-ui`, as they do the other kits. When the packages serve only this product's app, nobody reads them. So recommend both when the brief says the packages are for other developers, and "Neither" otherwise.

  Either way:
  - the host app keeps its operating docs in `apps/<app>-app/docs/`;
  - `DOCS.md` still governs TSDoc;
  - without the example app, `e2e/` drives the host app.

  Whatever the user leaves out goes into the spec's Decisions table with the reason, so a later agent doesn't add it back.
- **Git.** Options:
  - "Commit locally only";
  - "Push to <the remote you found>" when an existing checkout or the brief names one.
  
  A different URL comes through "Other".
- **Untangling additions**, offered with these exact descriptions (both recommended):
  - **Comments**: "Remove comments that only restate the code."
  - **Tests**: "Remove tests that wouldn't catch a real bug, and fix the ones that fail without one."
  
  For a new project, the chosen ones become rules in `CLAUDE.md`.

**Done when** every item has an answer, from the brief or from a questionnaire, and no question was asked in plain text.

### 2. Confirm the domain model

Before using any domain term, write down:
- the entities and how they relate;
- the pairs that are easy to confuse: user vs member vs end customer; account vs organization; a record vs its owner.

Ask with a questionnaire ([How to ask](#how-to-ask)), with the model in an option's `preview`. The options are "This matches (Recommended)", plus one per alternative reading you considered (for example "Teams share a workspace" against "Individuals only"), each with its own preview. Corrections come through "Other" or the option's notes.

**Done when** the user picks a model, or has corrected it and you've confirmed the correction the same way.

### 3. Research

Run these in parallel where you can spawn subagents. Give each one the goal and the files to read, not your expected answer.

1. **Building blocks.** Check every capability the product will rely on against the local checkouts, using [references/building-blocks.md](references/building-blocks.md) as the map of where to look and what was known to be missing. A capability the code lacks becomes an **upstream dependency** of the spec, never an imagined feature.
2. **Framework.** Read how better-api mounts in the chosen framework: `better-api/docs/getting-started/frameworks.mdx` and the CLI's `frameworks.config.ts`.
3. **Conventions.** Read how better-billing's plugin extends organization-plugin: its `init`, access-control extension and test instance. That's how the new plugin will extend the building blocks. Design the product itself from its own domain.
4. **Domain facts.** Search the web where the product depends on outside facts: regulations, standards, the competition.

For code references, get each repository's URL with `git remote get-url origin` and its branch, and cite `https://github.com/<org>/<repo>/blob/<branch>/<path>#L<a>-L<b>`.

**Done when** you hold a list of facts with citations, and every capability the spec relies on is either confirmed in code or listed as an upstream dependency.

### 4. Derive the product principles

Write five to nine principles (P1…), each a sentence with its reason, drawn from the domain: what the product's core record is, what must never be lost, where safety beats speed, who may see what. Every later decision cites one.

These principles, not the shape of earlier specs, decide the design. When a case comes up that the spec doesn't cover, the principles settle it.

**Done when** each principle states a rule and why, and none restates another.

### 5. Write SPEC.md

Follow [references/spec-template.md](references/spec-template.md) for the sections, their order and what each must contain. Follow [references/architecture.md](references/architecture.md) for the generic architecture, adapted to the chosen framework and to the building blocks in scope.

Rules for every spec:
- Describe the **contract** (what), not the implementation (how). Data models are JSON shapes. Name an infrastructure choice only where it constrains the design, and say why.
- Design the smallest useful version. State non-goals plainly. Don't imply future functionality that isn't committed.
- Start from users' goals and tasks, not screens. For each screen, say what the user must notice first and name the primary, secondary and tertiary actions. Call out assumptions, risks and unknowns instead of hiding them in UI. Say where a design decision should wait for usage data.
- Every open question carries options and a recommendation.

The spec is long. Write it in parts: create the file with the first sections, then append the rest section by section. That keeps each write reviewable.

**Done when:**
- every section in the template is present, or marked not applicable with a reason;
- `python3 <this skill's directory>/scripts/check_anchors.py <project>/SPEC.md` reports no missing links.

### 6. Untangle the design

Read [references/untangle-rules.md](references/untangle-rules.md). It holds the method of this plugin's `untangle-codebase` skill, applied to a design, and the patterns proven on earlier better-api products.

1. **List the problems.** Go through the spec asking one question: should these pieces change together? Write down every place the design answers it wrong (hidden links, needless links, surplus) and every special case. Change nothing yet.
2. **Redesign.** Find the one fix behind several problems, as if the system had known today's requirements from the start.
3. **Fix the spec.** Remove the special cases the redesign makes unnecessary. Record each fix in the spec's Decisions table, with the problems it solves.
4. **Audit, at most three rounds.**
   - Each round gives a fresh subagent the spec and the prompt from [references/audit-prompts.md](references/audit-prompts.md): the broad prompt in round 1, the strict one after that.
   - Fix what it finds by redesign rather than patching, then run the link check again. A rewrite can introduce new tangles, which is why every round re-reads the whole spec.
   - Stop early when a round answers "No remaining issues worth fixing".
   - Where subagents aren't available, run each round yourself: reread the whole spec against the prompt's checklist.

**Done when** a round comes back clean or three rounds are done. Whatever is still open goes into SPEC.md's open questions, or into `BACKLOG.md`.

### 7. Write the other files

[references/project-files.md](references/project-files.md) has the templates and the rules for:
- `CLAUDE.md`: the untangling rules, plus the chosen additions;
- `TODO.md`: the phases from the spec's roadmap, where Phase 0 creates the folder tree;
- `BACKLOG.md`;
- `DOCS.md` and `COMPONENTS.md`.

`DOCS.md` and `COMPONENTS.md` are copied byte for byte from `better-api/DOCS.md` and `ui-kit/COMPONENTS.md`. They're shared conventions, kept by their own repositories. If you can't find the checkouts, ask with a questionnaire whose options are the candidate paths you found (sibling directories, other checkouts in the user's code directories); a path you didn't find comes through "Other". Never write your own version.

**Done when:**
- all six files exist;
- `cmp` confirms `DOCS.md` and `COMPONENTS.md` match their sources;
- every phase in `TODO.md` ends on a **Done when** line.

### 8. Commit, and push if asked

1. **Initialize.** Run `git init -b main` unless the directory is already a repository. If it is, keep its branch and remote, and look before you change anything.
2. **Commit** the six files with a message that says what they are. Follow the user's commit conventions.
3. **Push** only if the user gave a remote:
   - set `origin` and run `git push -u origin main`;
   - if HTTPS fails for lack of credentials while `ssh -T git@github.com` authenticates, switch `origin` to the SSH form of the same URL and push again;
   - if the remote already has commits, stop and ask with a questionnaire. The options are "Push to a new branch and leave main alone (Recommended)", "Use a different remote" and "Commit locally only". Never force-push.

**Done when** the commit exists, and is pushed if the user asked.

### 9. Report

Tell the user, briefly:
- where the repository is, and what's in it;
- the five decisions that shape the design most;
- the upstream dependencies on building blocks;
- the open questions that need them;
- the next step: TODO.md's Phase 0.

## Gotchas from earlier products

- **Each building block has a deliberate scope; check it before relying on it.** On 2026-11-12:
  - storage-plugin's objects each belong to a user and are deleted with that user; files the app owns belong to an account the app keeps for itself and writes with that account's access key;
  - billing-plugin lists the features a customer holds (`list-customer-features` for a buyer, `list-project-customer-features` for a seller), every grant of what its live subscriptions and paid purchases sell, unmerged; it doesn't decide access or combine limits;
  - vault-plugin holds credentials, not encrypted records.

  A spec that needs more, such as combining grants into limits or encrypted records, designs that part itself.
- **The first draft places composite operations inside low modules.** Most tangles found in audits were reads or writes that span modules. Check each operation against the module layers before the audit does.
- **Every rewrite can introduce a new contradiction.** After a big change, search the spec for the removed concept's old names before calling it done.
- **A requirement that depends on a record's state is two operations.** "update (draft) or approve (final)" can't be one policy.
- **Keep the list of special cases that stay.** A special case kept on purpose, such as an operator organization that isn't a tenant, is named in the spec with its reason, so audits don't flag it again.
