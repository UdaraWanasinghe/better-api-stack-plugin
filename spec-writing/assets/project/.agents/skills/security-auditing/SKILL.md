---
name: security-auditing
description: Reviews the product (its plugin, UI package and host app) for security against knowledge/security-practices.md, from a focused review of a change or one path, or a question about whether something crosses a boundary such as a policy, a tenant, an impersonation, a webhook or a vendor callback, to a full audit, pen test or end-to-end review of the repository. Use for any security review, audit or pen test of the product's code.
metadata:
  internal: true
---

# Security auditing

The bar: defensive and source-first. Find what lets a lower-trust principal cross a real boundary, and hand the owners the evidence, a safe local reproduction, a priority and the smallest fix.

## 1. Read the standard

Read [`knowledge/security-practices.md`](../../../knowledge/security-practices.md) first. A review checks code against it: its principals (§1), its boundaries and where each is enforced (§2), its practices (§3), where a fix goes (§4) and its checklist (§5).

## 2. Know what counts as a finding

A finding names all six:
1. the **lower-trust principal**, such as a member of another `<tenant>`;
2. the **input or action** it controls;
3. the **control** meant to stop it, such as a policy's requirement or the adapter's tenant scope;
4. the **boundary** it crosses;
5. the **principal or resource** affected;
6. the **result**, observed or observable by the owner: a record read, written or deleted that shouldn't be.

Without all six, it isn't a finding. These aren't findings on their own:
- a missing header, cookie flag, MFA prompt or rate limit, until the impact is traced: a missing `HttpOnly` matters only on a cookie that's sensitive and that script doesn't need;
- defense-in-depth advice with no reachable violation;
- guessed deployment, proxy, browser or provider behavior;
- a principal acting within its own authority, or harming only itself;
- a vulnerable dependency nobody can reach or influence;
- a tenant id on a record, a stored token or a secret reference, by itself;
- prompt injection, by itself;
- a parser crash that crosses no boundary.

A resource-exhaustion finding needs an input-to-cost path, a missing effective bound, and an impact on another user, a shared service or the operator's bill. "A missing rate limit is not enough."

For an AI feature, "prompt injection alone is not a finding": what matters instead is in the standard's [§3](../../../knowledge/security-practices.md#ai-features-where-the-product-has-them). Interpolation React escapes isn't a finding.

A review that finds nothing reports nothing. It never invents low findings.

## 3. Pick the mode

- **A focused review** is the default: a change, a question, one path. Use the parts of the standard's §1–§3 that apply, and validate any candidate as [step 5](#5-validate-a-candidate) says. It writes no audit files.
- **A full audit** runs only when someone asks for one: an audit, a pen test, or a full or end-to-end review. It follows [references/full-audit.md](references/full-audit.md). Its records go outside the repository, or in a folder `.gitignore` covers, and aren't committed.

When a request could mean either, ask before starting a full audit.

## 4. Review safely

- **Source first.** Reading source is always allowed. Running code is limited to the repository's own tests and harness, the test instance over the memory adapter and its fakes ([`knowledge/testing.md`](../../../knowledge/testing.md) §4), on this machine.
- **Nothing live.** No deployed app, payment provider, vendor, email service or shared registry. Nothing that spends paid quota, publishes, or fetches or installs a dependency. A script that does any of those, such as `local-registry`, isn't run during a review.
- **Dummy data.** Dummy users, `<tenant>`s and secrets. Never a real key, an `.env` value or a session token, and never the environment copied into evidence.
- **The minimum effect.** A local check stops at the smallest result that settles the question: a wrong status, one unauthorized dummy record, a policy that disagrees with its route.
- **What source can't show.** Proxy header stripping, TLS, cookie domains set at the edge, bucket policies, a provider's dashboard settings and a framework's runtime defaults are real controls, but they aren't in the repository. Assume neither their presence nor their absence: such a candidate needs validation ([step 5](#5-validate-a-candidate)).

## 5. Validate a candidate

A fresh reader, one that didn't hunt this candidate and hasn't seen another verifier's verdict, tries to refute it:
- the trace's first step is a real lower-trust entry, and its last is the claimed sink, re-read at every cited line;
- the strongest controls on the path are accounted for;
- the minimum result reproduces locally;
- the likelihood, the impact, the confidence and the fix claim no more than the evidence shows.

It ends in one of three states:

| State | Needs |
| --- | --- |
| **Confirmed** | The complete path, an independently observed result, and every condition stated |
| **Needs validation** | A decisive fact outside source or the local harness, named exactly, with a local step and a check the owner can make. Never a place to park a guess. No severity. |
| **Rejected** | Refuted by source, local behavior, a control on the path, missing impact or an impossible precondition. Kept, so the next audit doesn't raise it again. |

A candidate source disproves is rejected, not "needs validation". When a framework's default is unknown, the candidate needs validation: "do not turn an unverified critical claim into a lower-severity confirmed finding." A change that strengthens a verdict, or alters its root cause, trace, impact or severity, goes to another fresh verifier.

A record holds:
- its verdict, fingerprint, title and description, its trace and its evidence;
- if confirmed, its root cause and the intended behavior, its conditions (authentication, role, user interaction, configuration, data state, timing, a third party), the reproduction and its observed result, the fix, the severity with likelihood and impact each scored and explained, and the confidence;
- if it needs validation, the claimed root cause, its blockers and its validation plan;
- if rejected, the claimed root cause and the reason.

## 6. Rank its severity

Only a confirmed finding has a severity, and it never exceeds the impact actually shown.

| Severity | Anchor, in this stack |
| --- | --- |
| Critical | An unauthenticated actor reads or writes any `<tenant>`'s records, takes over arbitrary accounts, or runs code on the server |
| High | An explicit control fully defeated, with real consequences: authentication bypassed; another `<tenant>`'s records read or written; an impersonated session using the special capability; a stored script running for other users; a forged webhook granting a paid plan |
| Medium | A real boundary crossed with a limited reach, uncommon preconditions or a narrow set of records: a customer reading a staff-only field of their own record; a removed member's session still working for a while |
| Low | Non-secret internals disclosed, or an effect that takes sustained effort for little gain |
| Informational | Confirmed but minimal, useful mainly as a step in a larger finding |

Between high and medium, ask: does the result fully defeat an explicit control for an action with real consequences, or only weaken it? If the damage can't be stated concretely, the severity is lower than it feels.

## 7. Record it

A review fixes what it confirms when the fix is clear and needs no decision, as `AGENTS.md`'s Backlog says, unless the user asked only for a report. A fix follows the standard's §4: where it goes, its regression test, and the design decision it records in SPEC.

- A confirmed finding whose fix is clear is fixed now, with its regression test, and reported as fixed. One whose fix needs the user goes in `BACKLOG.md` under High, whatever its severity, with that severity, where it is, how it was found, the question and the recommended fix. Security items come first in High, the most severe at the top.
- A needs-validation record goes in `BACKLOG.md` under High too, after the confirmed ones, marked "needs validation" in place of a severity, with its blocker and the owner's check.
- Hardening notes stay apart from findings.
- No secret, token or real user's data goes in a finding or `BACKLOG.md`. A reproduction uses the dummy principals of the local harness.

## 8. Avoid the anti-patterns

1. A checklist deviation presented as a vulnerability.
2. Defense-in-depth advice with no reachable violation.
3. Testing a live or shared system where a local check would settle it.
4. Guessing provider, proxy, browser, identity or deployment behavior that source doesn't show.
5. A principal's own authority, or harm to itself, reported as a crossed boundary.
6. A runtime effect reported as stronger than what was observed.
7. Results in loose prose that can't be deduplicated or checked.
8. A severity on a needs-validation record.
9. A report written before its records are verified, or one that disagrees with them.
10. Trusting a "this is safe because" comment without verifying it. Read code named `temp`, `hack` or `legacy`, half-finished features and untested edge cases closely, and check the history for reverted fixes and removed secrets.
