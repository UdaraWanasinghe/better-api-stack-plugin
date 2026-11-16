# Security

How to review `<app>` for security: a focused review of a change or a question, and, when one is asked for, a full audit of the repository. Read it before either, and before changing a path that guards a boundary: sign-in, sessions, policies and roles, tenants, impersonation, secrets, files, webhooks or vendor callbacks. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, `<scope>` is the product's npm scope, and `<tenant>` is what the product calls an organization, as `SPEC.md`'s header gives them.

The work is defensive and source-first: find what lets a lower-trust principal cross a real boundary, and hand the owners the evidence, a safe local reproduction, a priority and the smallest fix.

## Contents
- [1. What counts as a finding](#1-what-counts-as-a-finding)
- [2. Two modes](#2-two-modes)
- [3. Safety while reviewing](#3-safety-while-reviewing)
- [4. The map](#4-the-map)
- [5. What to check](#5-what-to-check)
- [6. A full audit](#6-a-full-audit)
- [7. Validating a candidate](#7-validating-a-candidate)
- [8. Severity](#8-severity)
- [9. Fixing and recording](#9-fixing-and-recording)
- [10. Anti-patterns](#10-anti-patterns)
- [11. Before a security-relevant change ships](#11-before-a-security-relevant-change-ships)

## 1. What counts as a finding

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

A review that finds nothing reports nothing. It never invents low findings.

## 2. Two modes

- **A focused review** is the default: a change, a question, one path. Use the parts of [§4](#4-the-map) and [§5](#5-what-to-check) that apply, and validate any candidate as [§7](#7-validating-a-candidate) says. It writes no audit files.
- **A full audit** runs only when someone asks for one: an audit, a pen test, or a full or end-to-end review. It follows [§6](#6-a-full-audit). Its records go outside the repository, or in a folder `.gitignore` covers, and aren't committed.

When a request could mean either, ask before starting a full audit.

## 3. Safety while reviewing

- **Source first.** Reading source is always allowed. Running code is limited to the repository's own tests and harness, the test instance over the memory adapter and its fakes (`TEST.md` §4), on this machine.
- **Nothing live.** No deployed app, payment provider, vendor, email service or shared registry. Nothing that spends paid quota, publishes, or fetches or installs a dependency. A script that does any of those, such as `release` or `local-registry`, isn't run during a review.
- **Dummy data.** Dummy users, `<tenant>`s and secrets. Never a real key, an `.env` value or a session token, and never the environment copied into evidence.
- **The minimum effect.** A local check stops at the smallest result that settles the question: a wrong status, one unauthorized dummy record, a policy that disagrees with its route.
- **What source can't show.** Proxy header stripping, TLS, cookie domains set at the edge, bucket policies, a provider's dashboard settings and a framework's runtime defaults are real controls, but they aren't in the repository. Assume neither their presence nor their absence: such a candidate needs validation ([§7](#7-validating-a-candidate)).

## 4. The map

### Principals

| Principal | What it may do by design |
| --- | --- |
| An anonymous visitor | Sign up and sign in, accept an invitation, read what's public |
| A signed-in user | Act for themselves; create a `<tenant>` where the product allows it |
| A member of a `<tenant>` | What their roles grant in that `<tenant>`, through the policies |
| A member of another `<tenant>` | Nothing in this one |
| A customer in the portal, where there is one | Read and edit their own records' fields whose audience is the customer |
| A platform admin | What admin-plugin's roles grant |
| An admin impersonating a user | The user's permissions, limited by the session's impersonation scopes and its time limit, without the special capability |
| The server | Server-only operations, sweeps and the host's in-process calls |
| A payment provider | Webhooks, verified by their signature |
| A vendor, such as an AI model or an email service | What comes back through a callback the host passed in |
| A dependency, the registry or CI | Code that runs in the build or the release |

### Boundaries and where they're enforced

| Boundary | Where it lives in this stack |
| --- | --- |
| Authentication | The auth plugin's configuration in the host's API instance; each surface's session middleware (`api/middlewares/`) |
| An operation's permission | Its policy's requirement (`policies/`), enforced by `createOperation` (`api/create-operation.ts`); and anything registered outside it |
| The `<tenant>` | The tenant id the operation takes, checked by enforcement, and the tenant scope of every query in `adapter/` |
| Surface and audience | The policy's surface; each field's audience in the schema; the customer projection |
| Impersonation | admin-plugin's duration and `impersonationScopes`; each endpoint's scopes (`PLUGINS.md` §9); the special-capability rule in enforcement |
| Allowances and read-only | The policy's effect and allowance; the entitlements service in `utils/`; the database hooks on organization's `member` model |
| Secrets | The vault plugin; what any response, log, error or activity entry carries |
| Files | The storage service in `utils/`; object keys `<tenantId>/<objectId>`; each presigned URL's object, operation and expiry |
| Webhooks | Each provider's signature check, before any handling |
| Vendor callbacks | What the plugin sends a vendor, and what it does with the answer |
| The UI | How `<app>-ui` renders user text, builds links and stores anything in the browser |
| The host | The API mount, page guards (routing only), server rendering's caching, environment variables |
| The supply chain | The root catalog, the lockfile, the local registry, `scripts/release.ts` |

Follow each input from where it enters, through parsing, identity, authorization, normalization and state, into every stored or derived copy and every sink. Look for parallel paths to the same effect: "the effective policy is the weakest parallel path".

## 5. What to check

### Authentication and sign-in

- `Host` and `X-Forwarded-*` headers never decide a reset or verification link, an OAuth callback, `<tenant>` routing, or the client IP used for a limit, unless the ingress strips the client's copies (a deployment fact: needs validation).
- Redirect parameters (`redirect`, `return`, `next`, `url`, `callbackURL`) can't send a user to another site, and nothing user-supplied reaches a `Location` or `Set-Cookie` header.
- OAuth: `state` bound to the session, PKCE, the ID token's issuer, audience, signature and nonce, and the callback bound to the provider that started it. Compare the first callback with the retry and account-link paths.
- Linking an account needs a current session, verified ownership of the new identity, and state bound to the account that started it. Check unlinking, relinking and invitation acceptance for a verified email that collides with another account or `<tenant>`.
- Reset, verification and email change: a random token bound to the user and the action, with an expiry, used once, and invalidating earlier tokens and sessions.
- A private response is never cached by server rendering or an intermediary.

### Sessions, cookies and CSRF

- List every mutation a cookie authenticates. `SameSite` counts only for the contexts actually in use, and sign-in has CSRF needs of its own.
- A session rotates on sign-in, account switch, impersonation and privilege change, and ends on sign-out, password change, revocation, a ban and member removal.
- A cookie's `Domain` and `Path` aren't broader than they need, and credentialed CORS never reflects any `Origin`.
- Follow each credential from issue through storage, transport, use and refresh to revocation.

### Impersonation

- An impersonated session's scopes and time limit hold on every endpoint it can reach, the building blocks' included.
- It never exercises the special capability, and the security matrix proves it.
- Starting and stopping an impersonation rotates the session, and the activity log records it.

### Authorization and operations

- Every endpoint goes through `createOperation` with a policy. A handler registered any other way is a parallel path. Compare the product's operations with the building blocks' endpoints that reach the same state.
- The policy's requirement matches the business rule, and no body field overrides it.
- A bulk, export or import operation checks each item, not just the request.
- An irreversible operation binds its authorization to the final principal, action and resource. A valid permission doesn't prove the user meant that action.
- "The UI constrains users, but the API does not."

### `<tenant>` isolation

- "A tenant or owner field on a record is not isolation." Every read, update, delete, list, count and bulk query in `adapter/` is scoped to the `<tenant>` the enforcement checked, never to an id taken from the body alone.
- Compare the direct, nested, background, admin, import and legacy paths to the same records, and the database hooks and the `server` surface, which run without a member's session.
- Keys include the `<tenant>`: cache keys, object keys, uniqueness constraints, idempotency and deduplication keys.
- A check-then-act race doesn't cross a limit: an allowance's use, a seat, an invitation's acceptance.

### The customer portal and audience

- A customer response carries only the fields whose audience is the customer.
- A hidden field can't be filtered, sorted, searched or counted, which would leak it one bit at a time.
- "Not found" and "no access" answer alike where the difference would reveal another customer's or `<tenant>`'s records.

### Business logic and allowances

- Steps can't be skipped or replayed, and a partial failure rolls back.
- Numbers are checked for negative, zero, overflow and coercion from strings. Expiries hold at their boundary.
- With a configuration missing, a flag off or a dependency down, the product fails closed: no allowance, no access, no unrecorded action.

### Data lifecycle and files

- A presigned URL is bound to its operation, object, `<tenant>` and expiry, and a list, a version or a write is checked as well as a read. Ownership is never inferred from the object key.
- A derived copy, such as an activity entry, an error body, an export or a cache, carries no more than the original's reader may see.
- An export checks each item when it's chosen and again when it's downloaded. An import's contents are untrusted and checked again.
- A removed member, a downgraded role, a ban or a rotated secret takes effect on sessions, caches and queued work. Undo, restore and cancellation apply the current ownership and permissions.
- Old records without a tenant id, and identifiers freed by a deletion, can't be used to reach another `<tenant>`'s data.

### Secrets and crypto

- No secret in a response, a log, an error, a URL or an activity entry's metadata. The vault's values never reach the client.
- Tokens come from a secure random source. Encryption is authenticated, with no static IV or reused nonce, and never falls back to no encryption. Secrets are compared in constant time.

### Webhooks and vendor callbacks

- "'Internal' is not authentication", and a valid schema proves a message's shape, not its sender. A provider's signature, and the account it binds to, are verified before anything privileged runs.
- A handler acts on the customer and the `<tenant>` the verified envelope names, not ones in the body that disagree with it.
- Deduplication happens before the change, keyed within the `<tenant>`. A stale event never overwrites newer state, and an event is acknowledged only after its change commits.
- A transition split across steps, such as a catalog sync or a subscription becoming an allowance, recovers from a partial failure. An unknown event type changes nothing.
- A callback URL a user can set can't reach internal addresses.

### AI features, where the product has them

- "Prompt injection alone is not a finding", and "a guardrail prompt is not a security boundary". What matters is who can put text into another principal's model context.
- An action the model triggers runs as an operation of the requester, through `createOperation`, so the requester's permissions decide. An approval binds the tool, its full arguments, the target and an expiry.
- A model's output reaching a query, a URL or another API is validated first. Structured output fixes the shape, not the authorization.
- Model output rendered as HTML or Markdown is sanitized. The context holds no credentials and no other `<tenant>`'s data, and a loop has a spending limit.

### Resource exhaustion

A finding needs an input-to-cost path, a missing effective bound, and an impact on another user, a shared service or the operator's bill. "A missing rate limit is not enough."
- Pagination, filters and expansions have upper bounds. So do uploads, sessions, cache keys and queued jobs.
- Expensive work, such as password hashing or a vendor call, runs after authentication where it can.
- An allowance is counted on dimensions the user can't inflate, and survives retries and races.
- Work stops when it's canceled, retries don't storm, and one bad record doesn't block a queue.

### The client side

- User text renders as text. Every escape hatch is checked: `dangerouslySetInnerHTML`, rendered Markdown, and `javascript:` or `data:` URLs in links. Interpolation React escapes isn't a finding.
- A `postMessage` handler checks an exact origin.
- Nothing private survives sign-out or a switch of account or `<tenant>` in browser storage, the query cache or a service worker.
- A state-changing action can't be clickjacked, and no secret key ships in a client bundle.

### The host and its configuration

- No development value, environment variable or flag turns off authentication, tenant scoping, transport security or the activity log in production.
- Debug output is gated, stack traces stay out of responses, seed accounts don't exist in production, and no `/debug`, `/admin`, `/metrics` or `/env` route is open.
- An edge runtime doesn't assume other secrets or isolation than the origin does.

### The supply chain and the release

- Packages resolve only from the intended registry for each scope, and the lockfile is committed and used.
- No secret, local configuration or fixture enters the release's files.
- CI is authorization code: untrusted triggers don't run with secrets, and branch names or commit messages never reach a shell unquoted.
- What's tested is what's published, byte for byte.

### Not in scope for this stack

Memory safety and binaries, desktop and mobile IPC, request smuggling in custom parsers, SAML and mTLS, gRPC and message brokers, containers and Kubernetes, and update signing. Add a class here only when the product starts using what it covers, such as WebAuthn, API keys or WebSockets.

## 6. A full audit

### Profiles

- **Quick:** coarse coverage units (surface × boundary × attack class), one pass, one critic, one verifier per candidate.
- **Standard:** the workflow below.
- **Deep:** units split per module and lifecycle, critic passes until one is clean, and separate verifiers for validating a candidate and for checking its final record.

A **scoped** audit covers some paths, one module, or the difference between two commits. Everything else is recorded out of scope, never covered, and the report calls itself partial. A profile changes breadth, never the evidence bar.

### 1. Reconnaissance

From source and local configuration only, produce three maps, each with `file:line` references:
- **Principals and authority:** each principal of [§4](#4-the-map), what it may do by design, how each surface authenticates it, how each resource authorizes it and scopes it to a `<tenant>` or an owner, and how privilege changes, is confirmed, revoked or recovered. Mark which controls source shows and which depend on a deployment fact.
- **Entry surfaces:** every place lower-trust input enters, followed to its sinks and derived copies, with the limits on the way.
- **Local checks:** what the test instance can test with dummy data, what's prohibited ([§3](#3-safety-while-reviewing)), and what only the deployment can answer.

Then write a short architecture summary, at most about 1,000 words: the protected resources, the paths from source to sink and through each lifecycle, and each boundary with the strongest control source shows on it.

### 2. The coverage plan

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

### 3. Hunting

- **Order:** unauthenticated and lowest-trust surfaces first; then boundaries that guard credentials, another `<tenant>`'s data, code execution or the release; then earlier gaps and changed source; then the classes that found real issues before.
- **One boundary per assignment.** A boundary found on the way becomes a new unit, not a detour.
- **The chain to follow:** the principal and what it may do → the value it controls → the control that should reject, bind, isolate, limit or revoke it → the path after that control → the smallest dummy record affected → the fix and its regression test. Stop as soon as it's settled either way.
- **Compare siblings for equivalence, not just presence:** a check in one route and not in the next, a scope in a read and not in its count.
- **Try the sad paths:** absent, empty, zero, negative, maximum, over the limit, duplicated, mixed encoding, stale, revoked, reordered, concurrent, half-migrated, a dependency failing, a rollback.
- **A high or critical root cause** prompts a search for its variants elsewhere.
- **A candidate** holds the full trace from entry through propagation to sink (`file:line` each), the evidence with the strongest control on the path, and a stable fingerprint. One root cause reachable by several paths is one candidate. Independent missing controls are separate ones.

### 4. The coverage critic

After each pass, a fresh reader looks for what the pass missed: unmapped entry points, unchecked parallel paths, lifecycle modes nobody tried, exclusions without a reason, units closed without paths or checks. It proposes coverage, not findings.

### 5. Validation

Every candidate goes through [§7](#7-validating-a-candidate). Then a second fresh pass checks every final confirmed and needs-validation record, not only the confirmed ones.

### 6. The report

1. **Scope and coverage:** what was audited, the profile, "partial" where true, deferred and out-of-scope units, and whether an earlier audit existed. Never a claim that one audit exhausts the product.
2. **Posture:** a short summary.
3. **Confirmed findings:** a table of severity, title, boundary and one-line result.
4. **Each finding:** where it is, the lower-trust principal, a local reproduction through the product's own interface, the conditions, the result, the impact, why it has its priority, the smallest fix and its regression test.
5. **Needs validation:** a separate table of the trace, the blocker, the local step and the check the owner can make. No severity.
6. **Hardening notes and good patterns,** kept apart from the findings.
7. **Coverage counts,** and the last critic's result.

The report is written only after the records are verified, and it never tells anyone to probe a live system.

## 7. Validating a candidate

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

## 8. Severity

Only a confirmed finding has a severity, and it never exceeds the impact actually shown.

| Severity | Anchor, in this stack |
| --- | --- |
| Critical | An unauthenticated actor reads or writes any `<tenant>`'s records, takes over arbitrary accounts, or runs code on the server |
| High | An explicit control fully defeated, with real consequences: authentication bypassed; another `<tenant>`'s records read or written; an impersonated session using the special capability; a stored script running for other users; a forged webhook granting a paid plan |
| Medium | A real boundary crossed with a limited reach, uncommon preconditions or a narrow set of records: a customer reading a staff-only field of their own record; a removed member's session still working for a while |
| Low | Non-secret internals disclosed, or an effect that takes sustained effort for little gain |
| Informational | Confirmed but minimal, useful mainly as a step in a larger finding |

Between high and medium, ask: does the result fully defeat an explicit control for an action with real consequences, or only weaken it? If the damage can't be stated concretely, the severity is lower than it feels.

## 9. Fixing and recording

- **The smallest effective fix sits at the last trusted decision point,** which in this stack is usually a policy's requirement, `createOperation`'s enforcement, an adapter's tenant scope, the audience projection, a validator, or a webhook's signature check. A check added to one route instead of where the rule lives is itself a tangle (`UNTANGLE.md` §3), and leaves the sibling paths open.
- **Each fix has a regression test.** For a general class, such as tenant isolation or a missing permission, that's a row or a case in the generated security matrix (`TEST.md` §4). Otherwise it's a test of the specific path.
- **A review describes fixes; it doesn't make them** unless the task is the fix.
- **Recording:**
  - a confirmed finding is fixed in the change, or goes in `BACKLOG.md` under High, with where it is, how it was found and the fix;
  - a fix that changes the design goes in SPEC §13.5 in the same commit;
  - a needs-validation record goes in `BACKLOG.md` with its blocker and the owner's check;
  - hardening notes stay apart from findings.
- **No secret, token or real user's data** goes in a finding, a commit, `BACKLOG.md` or a test. A reproduction uses the dummy principals of the local harness.

## 10. Anti-patterns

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

## 11. Before a security-relevant change ships

- [ ] **Operations.** Each new endpoint is built by `createOperation` from a policy whose surface and requirement fit the business rule ([§5](#authorization-and-operations)).
- [ ] **`<tenant>`s.** Enforcement checks the tenant id. The adapter scopes every query, list, count and bulk operation to it. Keys include it ([§5](#tenant-isolation)).
- [ ] **Audience.** Customer responses are projected, and a hidden field can't be filtered, sorted or counted.
- [ ] **Impersonation.** The endpoint's scopes are right, and the special capability is refused ([§5](#impersonation)).
- [ ] **Sessions.** A privilege change, a ban or a removal rotates or ends the sessions it affects.
- [ ] **Secrets.** None in a response, a log, an error, a URL or an activity entry.
- [ ] **Files.** A presigned URL is bound to its object, operation, `<tenant>` and expiry.
- [ ] **Webhooks.** The signature is verified before handling, deduplication happens before the change, and a stale event can't overwrite newer state.
- [ ] **Bounds.** Pagination, uploads and expansions are bounded, and expensive work runs after authentication.
- [ ] **UI.** User text renders as text, links allow only safe schemes, and nothing private outlives sign-out.
- [ ] **Dependencies.** No new dependency without a reason, the lockfile is committed, and the release's files hold no secret.
- [ ] **Tests.** The generated security matrix passes, and each fix has its regression test.
