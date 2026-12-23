# Reviewing a round

How a finished round is reviewed when the build runs on its own, toward a goal the user set (`AGENTS.md`, Working toward a goal). Nobody tries the app between rounds then, so this review stands in for the user's look at it. Read it when a round's **Done when** holds, before merging. `<app>` is the product's name in kebab-case, as `SPEC.md`'s header gives it, and `<round>` the round's name in `TODO.md`.

The other files in `knowledge/` hold the rules. This one says what to check, how to prove it, and when the round is through.

## Contents
- [1. How it runs](#1-how-it-runs)
- [2. The logic](#2-the-logic)
- [3. The tests](#3-the-tests)
- [4. The flow](#4-the-flow)
- [5. The screens](#5-the-screens)
- [6. The speed](#6-the-speed)
- [7. The words](#7-the-words)
- [8. Before the round merges](#8-before-the-round-merges)

## 1. How it runs

Every round is reviewed: Phase 0, Phase 1 and each slice. The review happens in the round's worktree, before the merge, so nothing is ever built on work that hasn't passed.

1. **Gather what the reviewers need:** the round's diff (`git diff main...HEAD`), its part of `TODO.md` and SPEC §12, a fresh `bun run screens`, and the app running in its e2e mode on the worktree's own port.
2. **Review with fresh eyes.** Where subagents are available, give the work to ones that didn't build it, in parallel: one for the logic and the tests (§2, §3), one for the flow, the screens and the speed (§4 to §6), and one for the words (§7). Give each the material, the sections it covers and the rules they cite, never your own opinion of the work. They report and change nothing. Without subagents, take the sections one at a time yourself, from the running app and the diff rather than from memory.
3. **A finding is something shown,** not a feeling: where it is, what happens, what should happen and the rule or the reason, with the input, the screenshot or the measurement that shows it. Confirm each one before fixing it.
4. **Fix every confirmed finding in this round.** One only the user can settle is asked as `AGENTS.md`'s Deciding and asking says, and goes in `BACKLOG.md`. It holds up the merge when the round doesn't work without it or a later round depends on it. A finding you reject gets its reason in the round's record.
5. **Check the fixes,** and whatever they could have broken, then run `bun run validate` and the browser tests again. Repeat until nothing confirmed is left open. If a finding survives two fixes, its cause isn't understood yet: find the cause before trying a third.
6. **Record it** under the round in `TODO.md`, in a few lines: what was found and fixed, what was rejected and why, what couldn't be checked.

Until the review is through, the round isn't merged, and nothing that depends on it starts.

## 2. The logic

- **It does what the spec says.** Walk each operation of the round against SPEC §5, §9.5 and §9.6: the result, who may call it, the state changes it allows and the errors it answers.
- **The edges hold:** nothing, one, many, the largest value, the same request twice, two people at once, a time zone, a rounding, a permission lost halfway.
- **The algorithm is right, and right for the job.** Say in a sentence why it gives the correct answer for every input, not only for the examples. Check how its cost grows with the data SPEC expects: no request or query per row, no whole table read to show a page. Where a well-known algorithm or a building block's own does the work, a home-made one needs a reason.
- **Rules are proved by property tests** ([testing.md](testing.md) §4): every calculation, lifecycle and ordering rule the round adds states what is always true of it, and a test tries to break that.
- **Boundaries hold.** A round that touches one passes [security-practices.md](security-practices.md)'s checklist.

## 3. The tests

- **They'd catch a mistake.** Break the round's main rules one at a time and see a test fail. A rule nothing guards gets a test.
- **None is redundant.** Measure first, then prune the slow and the repeated:

  ```bash
  cd packages/<app>-plugin && bun test --isolate --reporter=junit --reporter-outfile=$xml   # $xml is a temporary file; each case has its time
  ```

  Playwright's `json` reporter gives each browser test's duration. Start with the slowest ones.
- **Prune a test when another one fails for the same mistake:** an example a property test already covers, a hand-written copy of a generated suite's check, a browser test of what a unit's test shows, a journey that repeats another's steps. Before removing it, break what it guards and see the other test fail. If none does, keep it.
- **A slow test that's needed is made faster:** less setup, a smaller seed, a cheaper layer. Coverage is never traded for speed.

## 4. The flow

Use the running app, as each role the round serves, from signing in to the task being done. Do it with the pointer, then with the keyboard alone, then at phone width.

- **The path is the one SPEC §6 describes,** and it's seamless: each step leads to the next, with no dead end, no detour and nothing asked twice.
- **The user always knows** where they are, what just happened and what to do next.
- **Going back works:** cancel, the browser's back button, a refresh and a shared link keep what they should.
- **Failure is part of the flow:** a refused request, a lost connection or an invalid field leaves the user's work in place and a way forward.
- **It joins the rest of the app.** Earlier journeys that meet this one still make sense, and the way in is where users would look for it.

## 5. The screens

- **Designed by a professional:** each screen passes [ui-design.md](ui-design.md) §8 on its screenshots, and suits its users, its task and SPEC §9's direction.
- **Easy to understand with little effort.** For each screen, ask what the user must read, remember, compare or decide:
  - someone new says what it's for and what to do next within five seconds;
  - nothing has to be remembered from another screen, or worked out when the app could work it out;
  - a choice has a sensible default, and options few people need are a step away;
  - familiar things look and behave as they do in other software ([ui-writing.md](ui-writing.md) §10).
- **Whatever takes effort without helping the task is removed,** not explained with more text.

## 6. The speed

Measure on a production build of the host app, over a local database its `seed` script filled with as many records as SPEC expects, not on the dev server with three rows. The e2e mode's fakes aren't in that build, so what needs a live vendor is measured in the e2e mode instead, and the record says so.

- **Pages meet [ui-writing.md](ui-writing.md) §16's targets** for loading, answering and holding still, with the network and the processor throttled to a mid-range phone's.
- **The task feels immediate.** Typing, opening a sheet, filtering and moving between pages never stutter or flash.
- **Nothing is fetched or rendered twice** without a reason: read the network requests of the round's journey, and have the `react-expert` agent review its React code.

Record the numbers. A page that misses a target is a finding, with its cause.

## 7. The words

Read every text the round adds or changes on the screen, in every language, and check it against [ui-copy.md](ui-copy.md) §8.

- **Natural, professional and easy to understand.** Each sentence is one a person who does this work would say. One that's stiff, vague, padded or cheerful for no reason is rewritten.
- **A translation says what's meant,** in the words people use in that language, not what the English sentence says word for word. Read each language alone, then compare it with the English for meaning only: nothing lost, added or turned around.
- **Complete:** no missing key, no language left in English, and the right plurals, dates and amounts.
- **An agent's reading isn't a native speaker's.** The language stays in `BACKLOG.md` as ui-copy.md §5 says, which doesn't hold up the round.

## 8. Before the round merges

- [ ] **Logic and algorithms** match the spec, hold at the edges, and are proved by property tests.
- [ ] **Tests** catch a broken rule, and the redundant ones are gone.
- [ ] **The flow** was walked in the running app, by pointer, by keyboard and at phone width, and is seamless.
- [ ] **The screens** look professionally designed and take little effort to understand.
- [ ] **The speed** was measured as [§6](#6-the-speed) says and meets its targets.
- [ ] **The words** read naturally in every language, and the translations mean what they should.
- [ ] **Every confirmed finding** is fixed and checked again. One that waits for the user is in `BACKLOG.md`, and no later round depends on it.
- [ ] **`bun run validate` and the browser tests** are green after the last fix.
- [ ] **The record** is in `TODO.md`, with whatever couldn't be checked.
