# A full audit

The workflow for a full audit of the repository. [SKILL.md](../SKILL.md) holds the finding bar (step 2), the safety rules (step 4), validation (step 5) and severity (step 6); [`knowledge/security-practices.md`](../../../../knowledge/security-practices.md) holds the principals, the boundaries and the practices it audits against.

## Profiles

- **Quick:** coarse coverage units (surface × boundary × attack class), one pass, one critic, one verifier per candidate.
- **Standard:** the workflow below.
- **Deep:** units split per module and lifecycle, critic passes until one is clean, and separate verifiers for validating a candidate and for checking its final record.

A **scoped** audit covers some paths, one module, or the difference between two commits. Everything else is recorded out of scope, never covered, and the report calls itself partial. A profile changes breadth, never the evidence bar.

## 1. Reconnaissance

From source and local configuration only, produce three maps, each with `file:line` references:
- **Principals and authority:** each principal of [`security-practices.md`](../../../../knowledge/security-practices.md) §1, what it may do by design, how each surface authenticates it, how each resource authorizes it and scopes it to a `<tenant>` or an owner, and how privilege changes, is confirmed, revoked or recovered. Mark which controls source shows and which depend on a deployment fact.
- **Entry surfaces:** every place lower-trust input enters, followed to its sinks and derived copies, with the limits on the way.
- **Local checks:** what the test instance can test with dummy data, what's prohibited ([SKILL.md](../SKILL.md) step 4), and what only the deployment can answer.

Then write a short architecture summary, at most about 1,000 words: the protected resources, the paths from source to sink and through each lifecycle, and each boundary with the strongest control source shows on it.

## 2. The coverage plan

A **coverage unit** is an entry surface × a boundary × a module × an attack class. Name each part from source, so the same unit has the same name in the next audit: `api/routes/staff/order-cancel.ts`, `adapter/orders.ts#tenant scope`, `orders`, `Tenant isolation`. A unit records its starting paths, the attack classes chosen and excluded (each exclusion with the source fact behind it), the paths reviewed, each check (its invariant, its method, its result), its candidates and anything unresolved.

| State | Means |
| --- | --- |
| planned | Not reviewed yet |
| covered | Paths and checks recorded, nothing unresolved, no candidate |
| candidate | The same, with candidates |
| blocked | Partly reviewed, with a named blocker |
| deferred | Not reached, with the reason |
| not applicable, out of scope | Not reviewed, with the reason |

**The plan is the coverage claim.** "Auth reviewed" is not evidence; a unit's paths and checks are. A unit nobody reached stays deferred, never dropped. An earlier audit's open units are where this one starts, never what it skips. An earlier rejection skips only that exact claim, on unchanged source.

## 3. Hunting

- **Order:** unauthenticated and lowest-trust surfaces first; then boundaries that guard credentials, another `<tenant>`'s data, code execution or the release; then earlier gaps and changed source; then the classes that found real issues before.
- **One boundary per assignment.** A boundary found on the way becomes a new unit, not a detour.
- **The chain to follow:** the principal and what it may do → the value it controls → the control that should reject, bind, isolate, limit or revoke it → the path after that control → the smallest dummy record affected → the fix and its regression test. Stop as soon as it's settled either way.
- **Compare siblings for equivalence, not just presence:** a check in one route and not in the next, a scope in a read and not in its count.
- **Try the sad paths:** absent, empty, zero, negative, maximum, over the limit, duplicated, mixed encoding, stale, revoked, reordered, concurrent, half-migrated, a dependency failing, a rollback.
- **A high or critical root cause** prompts a search for its variants elsewhere.
- **A candidate** holds the full trace from entry through propagation to sink (`file:line` each), the evidence with the strongest control on the path, and a stable fingerprint. One root cause reachable by several paths is one candidate. Independent missing controls are separate ones.

## 4. The coverage critic

After each pass, a fresh reader looks for what the pass missed: unmapped entry points, unchecked parallel paths, lifecycle modes nobody tried, exclusions without a reason, units closed without paths or checks. It proposes coverage, not findings.

## 5. Validation

Every candidate goes through [SKILL.md](../SKILL.md) step 5. Then a second fresh pass checks every final confirmed and needs-validation record, not only the confirmed ones.

## 6. The report

1. **Scope and coverage:** what was audited, the profile, "partial" where true, deferred and out-of-scope units, and whether an earlier audit existed. Never a claim that one audit exhausts the product.
2. **Posture:** a short summary.
3. **Confirmed findings:** a table of severity, title, boundary and one-line result.
4. **Each finding:** where it is, the lower-trust principal, a local reproduction through the product's own interface, the conditions, the result, the impact, why it has its priority, the smallest fix and its regression test.
5. **Needs validation:** a separate table of the trace, the blocker, the local step and the check the owner can make. No severity.
6. **Hardening notes and good patterns,** kept apart from the findings.
7. **Coverage counts,** and the last critic's result.

The report is written only after the records are verified, and it never tells anyone to probe a live system.
