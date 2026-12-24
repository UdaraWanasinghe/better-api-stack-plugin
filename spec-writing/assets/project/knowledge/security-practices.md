# Security practices

How secure code is written in `<app>`: the practices a change must hold. Read it before changing a path that guards a boundary: sign-in, sessions, policies and roles, tenants, impersonation, secrets, files, webhooks or vendor callbacks. The `security-auditing` skill reviews code against it. `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, `<scope>` is the product's npm scope, and `<tenant>` is what the product calls an organization, as `SPEC.md`'s header gives them.

## Contents
- [1. Principals](#1-principals)
- [2. Boundaries and where they're enforced](#2-boundaries-and-where-theyre-enforced)
- [3. Practices](#3-practices)
- [4. Where a fix goes](#4-where-a-fix-goes)
- [5. Before a security-relevant change ships](#5-before-a-security-relevant-change-ships)

## 1. Principals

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

## 2. Boundaries and where they're enforced

| Boundary | Where it lives in this stack |
| --- | --- |
| Authentication | The auth plugin's configuration in the host's API instance; each surface's session middleware (`api/middlewares/`) |
| An operation's permission | Its policy's requirement (`policies/`), enforced by `createOperation` (`api/create-operation.ts`); and anything registered outside it |
| The `<tenant>` | The tenant id the operation takes, checked by enforcement, and the tenant scope of every query in `adapter/` |
| Surface and audience | The policy's surface; each field's audience in the schema; the customer projection |
| Impersonation | admin-plugin's duration and `impersonationScopes`; each endpoint's scopes ([plugin-writing.md](plugin-writing.md) §10, [architecture.md](architecture.md#operations)); the special-capability rule in enforcement |
| Allowances and read-only | The policy's effect and allowance; the entitlements service in `utils/`; the database hooks on organization's `member` model |
| Secrets | The vault plugin; what any response, log, error or activity entry carries |
| Files | The storage service in `utils/`; object keys `<organizationId>/<objectId>`; each presigned URL's object, operation and expiry |
| Webhooks | Each provider's signature check, before any handling |
| Vendor callbacks | What the plugin sends a vendor, and what it does with the answer |
| The UI | How `<app>-ui` renders user text, builds links and stores anything in the browser |
| The host | The API mount, page guards (routing only), server rendering's caching, environment variables |
| The supply chain | The root catalog, the lockfile, the local registry |

Follow each input from where it enters, through parsing, identity, authorization, normalization and state, into every stored or derived copy and every sink: a control holds only if it holds on all of them. Parallel paths to the same effect hold the same rule, because "the effective policy is the weakest parallel path".

## 3. Practices

### Authentication and sign-in

- `Host` and `X-Forwarded-*` headers never decide a reset or verification link, an OAuth callback, `<tenant>` routing, or the client IP used for a limit, unless the ingress strips the client's copies, which is a deployment fact source can't show.
- Redirect parameters (`redirect`, `return`, `next`, `url`, `callbackURL`) can't send a user to another site, and nothing user-supplied reaches a `Location` or `Set-Cookie` header.
- OAuth: `state` bound to the session, PKCE, the ID token's issuer, audience, signature and nonce, and the callback bound to the provider that started it. The retry and account-link paths check the same as the first callback.
- Linking an account needs a current session, verified ownership of the new identity, and state bound to the account that started it. Unlinking, relinking and an invitation's acceptance hold when a verified email collides with another account's or `<tenant>`'s: none of them reaches that account or `<tenant>`.
- Reset, verification and email change: a random token bound to the user and the action, with an expiry, used once, and invalidating earlier tokens and sessions.
- A private response is never cached by server rendering or an intermediary.

### Sessions, cookies and CSRF

- Every mutation a cookie authenticates is defended against CSRF. `SameSite` counts only for the contexts actually in use, and sign-in has CSRF needs of its own.
- A session rotates on sign-in, account switch, impersonation and privilege change, and ends on sign-out, password change, revocation, a ban and member removal.
- A cookie's `Domain` and `Path` aren't broader than they need, and credentialed CORS never reflects any `Origin`.
- A credential is protected at every stage of its life: issue, storage, transport, use, refresh and revocation.

### Impersonation

- An impersonated session's scopes and time limit hold on every endpoint it can reach, the building blocks' included.
- It never exercises the special capability, and the security matrix proves it.
- Starting and stopping an impersonation rotates the session, and the activity log records it.

### Authorization and operations

- Every endpoint goes through `createOperation` with a policy. A handler registered any other way is a parallel path. The building blocks' endpoints that reach the same state as the product's operations hold the same rule.
- The policy's requirement matches the business rule, and no body field overrides it.
- A bulk, export or import operation checks each item, not just the request.
- An irreversible operation binds its authorization to the final principal, action and resource. A valid permission doesn't prove the user meant that action.
- "The UI constrains users, but the API does not."

### `<tenant>` isolation

- "A tenant or owner field on a record is not isolation." Every read, update, delete, list, count and bulk query in `adapter/` is scoped to the `<tenant>` the enforcement checked, never to an id taken from the body alone.
- The direct, nested, background, admin, import and legacy paths to the same records hold the same scope, and so do the database hooks and the `server` surface, which run without a member's session.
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

- "A guardrail prompt is not a security boundary." What matters is who can put text into another principal's model context.
- An action the model triggers runs as an operation of the requester, through `createOperation`, so the requester's permissions decide. An approval binds the tool, its full arguments, the target and an expiry.
- A model's output reaching a query, a URL or another API is validated first. Structured output fixes the shape, not the authorization.
- Model output rendered as HTML or Markdown is sanitized. The context holds no credentials and no other `<tenant>`'s data, and a loop has a spending limit.

### Resource exhaustion

Every path from an input to a cost has an effective bound.
- Pagination, filters and expansions have upper bounds. So do uploads, sessions, cache keys and queued jobs.
- Expensive work, such as password hashing or a vendor call, runs after authentication where it can.
- An allowance is counted on dimensions the user can't inflate, and survives retries and races.
- Work stops when it's canceled, retries don't storm, and one bad record doesn't block a queue.

### The client side

- User text renders as text, through every escape hatch too: `dangerouslySetInnerHTML`, rendered Markdown, and `javascript:` or `data:` URLs in links.
- A `postMessage` handler checks an exact origin.
- Nothing private survives sign-out or a switch of account or `<tenant>` in browser storage, the query cache or a service worker.
- A state-changing action can't be clickjacked, and no secret key ships in a client bundle.

### The host and its configuration

- No development value, environment variable or flag turns off authentication, tenant scoping, transport security or the activity log in production.
- Debug output is gated, stack traces stay out of responses, seed accounts don't exist in production, and no `/debug`, `/admin`, `/metrics` or `/env` route is open.
- An edge runtime doesn't assume other secrets or isolation than the origin does.

### The supply chain and the release

- Packages resolve only from the intended registry for each scope, and the lockfile is committed and used.
- No secret, local configuration or fixture enters a published package.
- CI is authorization code: untrusted triggers don't run with secrets, and branch names or commit messages never reach a shell unquoted.
- What's tested is what's published, byte for byte.

### Not in scope for this stack

Memory safety and binaries, desktop and mobile IPC, request smuggling in custom parsers, SAML and mTLS, gRPC and message brokers, containers and Kubernetes, and update signing. Add a class here only when the product starts using what it covers, such as WebAuthn, API keys or WebSockets.

## 4. Where a fix goes

- **The smallest effective fix sits at the last trusted decision point,** which in this stack is usually a policy's requirement, `createOperation`'s enforcement, an adapter's tenant scope, the audience projection, a validator, or a webhook's signature check. A check added to one route instead of where the rule lives leaves the sibling paths open.
- **Each fix has a regression test.** For a general class, such as tenant isolation or a missing permission, that's a row or a case in the generated security matrix ([testing.md](testing.md) §4). Otherwise it's a test of the specific path.
- **A fix that changes the design** goes in SPEC §13.5 in the same commit.
- **No secret, token or real user's data** goes in a commit or a test. A test uses the dummy principals of the local harness.

## 5. Before a security-relevant change ships

- [ ] **Operations.** Each new endpoint is built by `createOperation` from a policy whose surface and requirement fit the business rule ([§3](#authorization-and-operations)).
- [ ] **`<tenant>`s.** Enforcement checks the tenant id. The adapter scopes every query, list, count and bulk operation to it. Keys include it ([§3](#tenant-isolation)).
- [ ] **Audience.** Customer responses are projected, and a hidden field can't be filtered, sorted or counted.
- [ ] **Impersonation.** The endpoint's scopes are right, and the special capability is refused ([§3](#impersonation)).
- [ ] **Sessions.** A privilege change, a ban or a removal rotates or ends the sessions it affects.
- [ ] **Secrets.** None in a response, a log, an error, a URL or an activity entry.
- [ ] **Files.** A presigned URL is bound to its object, operation, `<tenant>` and expiry.
- [ ] **Webhooks.** The signature is verified before handling, deduplication happens before the change, and a stale event can't overwrite newer state.
- [ ] **Bounds.** Pagination, uploads and expansions are bounded, and expensive work runs after authentication.
- [ ] **UI.** User text renders as text, links allow only safe schemes, and nothing private outlives sign-out.
- [ ] **Dependencies.** No new dependency without a reason, the lockfile is committed, and no published package holds a secret.
- [ ] **Tests.** The generated security matrix passes, and each fix has its regression test.
