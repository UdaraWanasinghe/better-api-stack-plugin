---
name: spec-writing
description: Starts a new product on the better-api stack (better-api, ui-kit, auth-ui, admin-ui, organization-ui, activity-ui, vault-ui, better-billing). It interviews the user about their requirements, then writes an implementation-ready SPEC.md and the files that go with it (build plan, backlog, and the rules agents follow while building) for a new monorepo, commits them, and pushes them if asked. Use it whenever the user wants to start, plan, spec or set up a new app, product, SaaS or platform on better-api or its UI kits and plugins, even if they only paste a product brief or say "new project".
argument-hint: "[product brief or requirements]"
---

# Spec writing for a new better-api project

You turn a product brief into a new repository whose first commit holds a specification good enough to build from, and the rules its builders follow: better-api's conventions, and on top of them the rules that keep the code **untangled** as it grows, so pieces that change together live together, pieces that change for different reasons stay untied, and everything depends on what changes less. Untangled code saves the agents who build it from searching, breaking things silently and debugging blind.

The new repository holds these files:

| File | What it is |
| --- | --- |
| `SPEC.md` | The product and technical specification: the deliverable that matters most |
| `TODO.md` | The build plan in rounds: Phase 0, Phase 1 and each slice of Phase 2, each ending on a working app, with a **Try it** and a **Done when** line |
| `BACKLOG.md` | Open issues that need the user, by severity, empty at first |
| `AGENTS.md` | The agent notes' entry point, which agents read on every turn: what to read when, the workflow, the rounds, working toward a goal, deciding and asking, the one question, naming and dependencies, copied from this skill's [references/project/AGENTS.md](references/project/AGENTS.md) |
| `CLAUDE.md` | One line, `@AGENTS.md`, so Claude Code reads `AGENTS.md`. Written when copying, not kept in this skill |
| `knowledge/architecture.md` | How the code is shaped: the layers, where a piece goes, inside the plugin (the product's design on top of `knowledge/plugin-writing.md`) and the UI package, and the packages' entries, copied from this skill's [references/project/knowledge/architecture.md](references/project/knowledge/architecture.md) |
| `knowledge/code-standard.md` | How every file is written: style, structure, names, comments, types, untangled code and the checklist, copied from this skill's [references/project/knowledge/code-standard.md](references/project/knowledge/code-standard.md) |
| `knowledge/plugin-writing.md` | The conventions of any better-api plugin, which `<app>-plugin` follows, copied from this skill's [references/project/knowledge/plugin-writing.md](references/project/knowledge/plugin-writing.md) |
| `knowledge/ui-writing.md` | The component rules for `<app>-ui`, copied from this skill's [references/project/knowledge/ui-writing.md](references/project/knowledge/ui-writing.md) |
| `knowledge/ui-design.md` | How every screen is designed and judged: the bar, the design direction, the craft, every state, the kits' screens, the screenshot passes and the checklist, copied from this skill's [references/project/knowledge/ui-design.md](references/project/knowledge/ui-design.md) |
| `knowledge/ui-copy.md` | How every word users read is written, in every language: the voice, each kind of text, what never appears, the glossary, translations and the checklist, copied from this skill's [references/project/knowledge/ui-copy.md](references/project/knowledge/ui-copy.md) |
| `knowledge/landing-page.md` | How the landing page is designed and built: the bar, the patterns, the message, showing the product, the design, where it lives, speed and accessibility, the screenshot passes and the checklist, copied from this skill's [references/project/knowledge/landing-page.md](references/project/knowledge/landing-page.md) |
| `knowledge/docs-writing.md` | The documentation rules, copied from this skill's [references/project/knowledge/docs-writing.md](references/project/knowledge/docs-writing.md) |
| `knowledge/testing.md` | The test rules, copied from this skill's [references/project/knowledge/testing.md](references/project/knowledge/testing.md) |
| `knowledge/round-review.md` | How finished work is reviewed when the build runs on its own: what's reviewed at once and what in a batch, the logic, the tests, the flow, the screens, the speed, the words and the checklist, copied from this skill's [references/project/knowledge/round-review.md](references/project/knowledge/round-review.md) |
| `knowledge/security-practices.md` | How secure code is written: principals, boundaries, practices, where a fix goes and the checklist, copied from this skill's [references/project/knowledge/security-practices.md](references/project/knowledge/security-practices.md) |
| `.agents/skills/plugin-writing/` | The skill that writes a better-api plugin to `knowledge/plugin-writing.md` and the repository's own notes, copied from this skill's [references/project/.agents/skills/plugin-writing/](references/project/.agents/skills/plugin-writing/) |
| `.agents/skills/security-auditing/` | The skill for a security review or audit, copied from this skill's [references/project/.agents/skills/security-auditing/](references/project/.agents/skills/security-auditing/) |
| `.agents/skills/write-code/` | The skill that writes the code outside the plugin (the UI package, the host app and its e2e mode, the example app when the spec has one, the browser tests and the scripts) to `knowledge/code-standard.md` and the rules for its kind, copied from this skill's [references/project/.agents/skills/write-code/](references/project/.agents/skills/write-code/) |
| `.agents/skills/write-docs/` | The skill that writes the TSDoc, the host app's docs and, with a docs site, its pages, previews and examples to `knowledge/docs-writing.md`, copied from this skill's [references/project/.agents/skills/write-docs/](references/project/.agents/skills/write-docs/) |
| `.agents/skills/local-registry/` | The skill that publishes the project's packages to the local registry and picks up a package republished there, with the workspace scripts, copied from this skill's [references/project/.agents/skills/local-registry/](references/project/.agents/skills/local-registry/) |
| `.agents/skills/unslop/` | The skill run on the diff before every commit: it removes generated-looking code from a diff without changing behavior, copied from this skill's [references/project/.agents/skills/unslop/](references/project/.agents/skills/unslop/) |
| `.claude/agents/react-expert.md`, `.agents/experts/react/` | The subagent that answers React questions and reviews React code, and its knowledge, settled decisions and instructions, copied from this skill's [references/project/.claude/agents/react-expert.md](references/project/.claude/agents/react-expert.md) and [references/project/.agents/experts/react/](references/project/.agents/experts/react/) |
| `.claude/agents/log-reader.md` | The subagent that reads a long test, build or lint log and reports only the failures and a summary, copied from this skill's [references/project/.claude/agents/log-reader.md](references/project/.claude/agents/log-reader.md) |
| `.claude/skills` | A link to `../.agents/skills`, so Claude Code finds the skills. Created when copying, not kept in this skill |
| `.gitignore` | Lists `.claude/worktrees/`, where each round is built. Written when copying, not kept in this skill |
| `scripts/` | The workspace scripts: publishing to the local registry, refreshing local packages and sharing the computer between agents, copied from this skill's [references/project/scripts/](references/project/scripts/) |

`SPEC.md` lays out the monorepo as [references/architecture.md](references/architecture.md#2-monorepo-layout-spec-92) does. This skill writes only the files above: creating the folder tree is Phase 0 of `TODO.md`, done when building starts, not now.

## How the project is built

The spec and the plan are written for this order, so keep it in mind from the interview on:

| Phase | What it builds | What the user can try at its end |
| --- | --- | --- |
| **0: structure** | The directory structure, the tooling, an app that starts and the first version of its landing page, designed | The landing page, with a first look at the design direction, and signing in |
| **1: the basic UI** | The kits' screens, set up as one designed product: the navigation, accounts, organizations, and administration and billing where in scope | Everything the kits do, in the product's look and words |
| **2: the product** | The product's plugin, screens and business logic, one slice at a time | One more thing the product does, after each slice |

- **Every round ends in a working app.** A round is Phase 0, Phase 1 or one slice of Phase 2. It's built in a git worktree, merged into main, and handed to the user to try.
- **The landing page grows with the app,** when the spec has one. It's designed in Phase 0, each later round updates it with what the app can now do, and a late slice polishes it as a whole.
- **The next round waits for the user's approval.** Their feedback is built the same way first. When they set a goal and leave the build to run, reviews replace the approvals: at once for what everything rests on and what touches money, safety, privacy or sign-in, in batches for the rest.
- **What can be built at once is planned in the spec.** Phase 2 starts with a groundwork slice, and the slices after it are grouped into tracks that need nothing from each other. A single line of slices makes every one wait for all before it.
- **Or the user sets a goal,** such as completing the app, and the build runs on its own. The agent then makes the open decisions itself, each from the industry's standard and with a reason that fits the situation, and asks early about what reason can't settle. Each round is reviewed, and the findings fixed, before the next one starts. `AGENTS.md` and `knowledge/round-review.md` say how.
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
  - the app name, in kebab-case, which gives `<app>` and its other casings (spec-template.md's Names);
  - the product's word for a tenant, what it calls an organization (a clinic, a workspace, a store), which gives `<tenant>`;
  - the author, from `git config user.name`;
  - the npm scope the user owns, which gives `@<scope>/<app>-plugin` and `@<scope>/<app>-ui`. Suggest one from the brief or the git remote's owner. It's the new project's own scope, never one the libraries publish under;
  - the project directory: by default `<app>` inside the current directory, or the current directory itself when it's empty.
- **Framework.** Offer the options [references/frameworks.md](references/frameworks.md) lists. If the user picks a framework that can't render the UI kits, ask what that file says to ask.
- **Optional parts in scope.** Which of these the product needs: **billing** (subscriptions), **portal** (for end users), **files** (storage), **platform admin**, **audit**. Infer them from the brief, and confirm. references/architecture.md tags what each brings by these names. The docs site isn't a question: it's off unless the user brings it up.
- **Social sign-in.** Which providers users can sign in with beside email and password, with `multiSelect`: the two or three that suit the product's users best (Google, GitHub, Microsoft, Apple…), and "None: email and password only". The user names another through "Other". Any provider brings the parts references/architecture.md tags *(if social sign-in)*.
- **Credentials.** Whether the product holds credentials for other services, such as a payment provider's keys or a vendor's token, and who stores them, with `multiSelect`. Skip it when the brief leaves no doubt.
  - "Platform admins": the operator's own keys, managed in the admin area, which needs platform admin in scope;
  - "Users": each user's own keys, such as a clinic owner's messaging account, managed on a page of their own. It brings the parts tagged *(if user secrets)*;
  - "None": the product holds no one's credentials.
- **Example app.** Whether the product gets `examples/<app>-ui-example`: a showcase in the workspace, which depends on both packages as `workspace:*`, with a route per page and a gallery of each component's states. Ask it in the same questionnaire as the optional parts, with two options:
  - "No example app (Recommended)": the host app's e2e mode already serves every page over seeded data, and the browser tests drive the host app either way;
  - "An example app": worth it when others will build on the packages and need to see them used outside the host app, at the cost of a second app to keep in step with every page.
  
  It's off unless the user chooses it. references/architecture.md tags what it brings *(if example app)*.
- **Skin.** The look every screen wears: one of ui-kit's skins, which [references/building-blocks.md](references/building-blocks.md#skins) lists with what each looks like. `ui-sdk`, ui-kit's default, is the plain choice. Ask two questions in one questionnaire:
  - **which skin:** offer the three or four that suit the product, its users and its mood best (a playful consumer app and a clinic's records want different looks), with "ui-sdk: ui-kit's default look" among them when it fits; describe each option's look in the words of that table, and what it says about the product. The user names another skin through "Other";
  - **whether users may switch:** "One skin for everyone (Recommended)", which keeps the product's look its own, or "Users choose", which adds ui-kit's `SkinRadioGroup` with all of ui-kit's skins to the account page and builds a stylesheet per skin, of which a page loads only the one it shows.
  
  Ask it before the landing page, whose style builds on it.
- **Landing page.** The public page at `/` that sells the product to a buyer. [references/project/knowledge/landing-page.md](references/project/knowledge/landing-page.md) names the patterns (its §2) and says how the page is built. Ask one questionnaire of four questions, with the options taken from §2's tables and your recommendation from its rule of thumb, fitted to the product, its buyer and its business model:
  - **the hero:** the layout of the first screen, with an ASCII wireframe of each option in its `preview`;
  - **the sections** that follow the hero, with `multiSelect`;
  - **the business model,** which sets the primary action: developer-first, sales-led, product-led or pricing-forward;
  - **the style:** minimal, dark modern tech, illustrated, long-scroll narrative or one screen. The page wears the chosen skin like every other screen, so recommend the style that extends it ("lean into the <skin> skin"), and say in an option's description when a style would fight it.
  
  Each table has more patterns than a question has room for, so offer the three or four that fit best; the user names another through "Other". When the brief suggests the product may need no public page (an internal tool, or a product behind a parent site), the hero question's last option is "No landing page: `/` goes to sign-in", and the other three questions are skipped if it's chosen. Then ask what the brief leaves open about the page: where the primary action leads (auth-ui's sign-up, a demo-booking link, a waitlist the spec designs), and what proof exists today (customers who can be quoted, real numbers, standards met). Proof that doesn't exist yet is a slot, never an invented quote.
- **Facts only the user has.** What a later slice can't be finished without, asked now since it takes days to get: the country of the first customers, when laws, taxes or units depend on it; the vendor accounts that exist, by name, never their keys; and who will check expert rules, when the product relies on any (medical, legal, financial, safety), with "Nobody yet: the app ships with them turned off" among the options. An answer that isn't there yet is an open question in §13.4, with the slice it blocks.
- **How the work is done.** One questionnaire, whose answers go in §13.2:
  - **how often the build is reviewed when it runs on its own:** "About every five slices (Recommended)", "After every slice", which is the slowest and catches a mistake soonest, or "About every ten slices", the fastest, where one can spread further. Say in the question that what touches money, safety, privacy or sign-in is reviewed at once whichever they pick;
  - **the kits they already trust,** with `multiSelect`, whose components the reviews don't test again;
  - **the ports and addresses kept for them,** such as the one where they try the app, which no agent uses.
  
  Read the computer's memory yourself (`free -g`, or `sysctl hw.memsize` on macOS) and say in the report what it means: about one track at a time under 16 GB, two to three at 32 GB.
- **Git.** Options:
  - "Commit locally only";
  - "Push to <the remote you found>" when an existing checkout or the brief names one.

**Done when** every item has an answer, from the brief, a questionnaire or a default you stated, and no question was asked in plain text.

### 2. Confirm the domain model

Before using any domain term, write down:
- the entities and how they relate;
- the pairs that are easy to confuse: user vs member vs end customer; account vs organization; a record vs its owner.

Ask with a questionnaire ([How to ask](#how-to-ask)), with the model in an option's `preview`. The options are "This matches (Recommended)", plus one per alternative reading you considered (for example "Teams share a workspace" against "Individuals only"), each with its own preview. Corrections can also come through an option's notes.

**Done when** the user picks a model, or has corrected it and you've confirmed the correction the same way.

### 3. Research

This skill's references hold what the spec relies on: [references/building-blocks.md](references/building-blocks.md) for the building blocks, [references/frameworks.md](references/frameworks.md) for the frameworks, and [references/project/knowledge/plugin-writing.md](references/project/knowledge/plugin-writing.md) for how a better-api plugin is written and extends the building blocks. A library's checkout is read only to confirm a capability building-blocks.md doesn't list, and to re-check a known gap the product hits ([its list](references/building-blocks.md#known-gaps)). The checkouts are normally siblings of the project directory; if the one you need isn't, ask with a questionnaire whose options are the candidate paths you found.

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
- **The design direction, navigation, voice and glossary** (§9, UI architecture). Read [references/project/knowledge/ui-design.md](references/project/knowledge/ui-design.md) and [references/project/knowledge/ui-copy.md](references/project/knowledge/ui-copy.md) first. Derive them from the domain, the users and the chosen skin.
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

Write the rest of the files in the table at the top, as [references/project-files.md](references/project-files.md) says.

**Done when:**
- every file, folder and link in the table exists;
- project-files.md's copy check passes;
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
