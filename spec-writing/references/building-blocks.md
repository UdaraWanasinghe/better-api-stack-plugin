# The building blocks

This is what each library in the better-api stack offers, and what it was known to lack, on 2026-11-12, unless a row says it was checked later. **It's the source the spec relies on:** a capability listed here is taken as it says. Only a capability it doesn't list is confirmed in the library's checkout, as SKILL.md's research step says, and named in the report so it can be added here.

**A deliberate scope or a gap.** Each library leaves some things out on purpose: billing-plugin decides no access, vault-plugin holds no records. A product that needs one of those designs it in its own plugin. A gap is something a library means to do and doesn't yet. It goes upstream, as one of the spec's dependencies ([Known gaps](#known-gaps)).

The libraries and the npm packages they publish:
- `better-api`: `@betterapi/core`, `@betterapi/client` and the `@betterapi/<name>-plugin` packages;
- `better-billing`: `@aureusapps/billing-plugin`, `@aureusapps/billing-ui`;
- `ui-kit`, `auth-ui`, `admin-ui`, `organization-ui`, `vault-ui`: `@aureusapps/ui-kit`, `@aureusapps/auth-ui`, `@aureusapps/admin-ui`, `@aureusapps/organization-ui`, `@aureusapps/vault-ui`.

These scopes belong to the libraries. The new project publishes under its own scope.

To confirm a capability that isn't listed: inside `better-api`, plugins live in `packages/<name>-plugin`, with their options in `src/types/options.ts`, their endpoints in `src/api/routes/`, their models in `src/schema*`, and a docs page under `docs/`.

## Contents
- [Server plugins](#server-plugins)
- [UI kits](#ui-kits)
- [How a domain plugin extends them](#how-a-domain-plugin-extends-them)
- [Known gaps](#known-gaps)

## Server plugins

| Plugin (factory, id) | What it gives | Points to check |
| --- | --- | --- |
| **auth-plugin** (`auth`) | Users, sessions, accounts. Email and password with verification, and password reset. The session middleware (`createAuthMiddleware`, `getSessionFromCtx`). | Related plugins exist: `two-factor`, `passkey`, `magic-link`, `email-otp`, `phone-number`, `username`, `anonymous`, `sso`, `scim`, `captcha`, `one-tap`, `open-api`, `mcp`, `i18n`. Check that auth-ui has screens for any you plan to use. |
| **admin-plugin** (`admin`) | Platform roles on `user.roles` and `adminUserIds`; ban; user impersonation with a maximum duration; `/admin/has-permission`; `extendAdminAccessControl` for other plugins' statements | Its activity entries for impersonation have **no organization scope**, so they don't appear in a tenant's audit log. |
| **organization-plugin** (`organization`) | Organizations, members (`member.roles` is a list), invitations, optional teams. Default roles `owner`, `admin` and `member`. `dynamicAccessControl` for custom roles per organization. `extendOrganizationAccessControl(options, { statements, roles })`, called from another plugin's `init`. `membershipLimit` (async, per organization). `creatorRole`. | The default `member` role reads the directory (members, teams, invitations). Plugins can add fields to `organization` and `member`; declare them `input: false` if only your plugin may write them. |
| **vault-plugin** (`vault`) | Encrypted secrets owned by a user or by the app (XChaCha20-Poly1305 under a key derived from `API_SECRET(S)`). `createVaultSecrets(ctx)` lets other plugins use it server-side. Rotation through versioned `API_SECRETS` and `reencryptSecrets`. | Credentials only: it's **not** field encryption for records, and has no organization owner. billing-plugin keeps its payment-provider keys here. |
| **storage-plugin** (`storage`) | An S3-compatible store inside the API. Drivers: memory, file system, S3 upstream (S3, R2, MinIO). Per-bucket size limit, MIME allowlist and opt-in SSE. Presigned URLs. Another plugin can add a bucket in its `init`. Checked 2026-11-15: an object's owner is a user, an organization or the app, and the app's objects outlive whoever uploaded them. Server functions from `@betterapi/core/storage`: `addStorageBucket`, `createStoragePresignedUrl`, `deleteStorageObject`, `listStorageObjects`. | A user's objects are deleted with the user, and an organization's with the organization. There are no thumbnails and no malware scanning. Writes run at about 25 MiB/s, with bytes passing through the API. |
| **activity-plugin** (`activity`) | An audit log. Plugins declare actions with `defineActivity` (actions, scope types with `canRead`, `canReadAll`) and record them with core's `recordActivity()` inside the write's transaction. `failClosed` patterns roll a write back if its entry fails, which needs database transactions. Reads: `list-activity` (platform) and `list-scope-activity` (scope owners). | — |
| **billing-plugin** (`billing`, from `@aureusapps/billing-plugin`) | Projects; products; prices, including a price's `recurringTrialPeriodDays`; features with `parameters`; grants (`productFeature.values`); customers (`referenceType: "organization"` for organization buyers); subscriptions (`trialing`, `active`, `past_due`, `paused`, `unpaid`, `canceled`, `expired`, `incomplete`); invoices, refunds, usage, regions. Providers: Stripe, Polar, Paddle, Dodo Payments, Creem. For local work (checked 2026-11-15): a fake provider for tests, and simulated providers served over HTTP for checkout in a browser (`src/test-utils/simulators/serve.ts`). `list-customer-features` (the buyer's own, or an organization's with `feature:read`) and `list-project-customer-features` (a seller's, with `customer:read`): every grant of the products a customer's `trialing`, `active` or `past_due` subscriptions and `paid` purchases sell, each with its `values`. `getBillingAdapter` for read-only access from another plugin. `organizationRoles` option. | **No access decision, by design**: the features endpoints answer every grant unmerged, and your plugin resolves what a plan allows from them (two grants of one feature, which limit wins). There are no emails or dunning (apps use `onEvent`). Polar can't sell a quantity above 1. `organizationRoles: false` grants nothing and also creates no `billingAdmin` or `billingViewer` roles. |

core (`@betterapi/core`) owns plugins (`definePlugin`, last plugin wins, so order matters), error codes (`defineErrorCodes`), the list query (`search`, `filter`, `sortBy`, `limit` ≤ 100, `offset`), rate limiting, and database hooks.

## UI kits

All are React 19, built on ui-kit's core, with compound components, WCAG 2.2 AA and a translation namespace each. Read each kit's `src/components/` for the current list.

| Kit | Screens |
| --- | --- |
| **ui-kit** | Core components (shadcn on Base UI), and inputs shadcn lacks: `number-input`, `object-select`, `file-picker`, `image-cropper`, `date-time-picker`, `money-input`, `chart`, `page-layout`, `page-link`, `adaptive-panel`, `scoped-panel`, `query-paginator`, the data table and list. Its own `DESIGN.md` holds the rules every library follows. The product's `<app>-ui` follows this skill's [DESIGN.md](DESIGN.md) instead, written for a product. |
| **auth-ui** | Sign in and up, password reset, change email and password, delete account, linked accounts, profile, sessions, `UserAccountPage`. |
| **admin-ui** | `AdminUsersPage`, `AdminUserPage`, create and update user, roles selector, user sessions, impersonation |
| **organization-ui** | `CreateOrganization`, `OrganizationsPage`, `OrganizationSettingsPage`, `MembersPage`, `MemberPage`, `CreateInvitation`, `AcceptInvitationPage`, `OrganizationRolesPage` (with `PermissionsSelector`), teams pages, organization switcher |
| **vault-ui** | `SecretsPage`, `SecretPage`, create and update secret, secret select |
| **billing-ui** | Buyer: `PricingTable`, `CheckoutButton`, `CheckoutStatus`, `CurrentPlan`, `ChangePlan`, `ManageBillingButton`, `UserInvoices`, `CancelSubscriptionDialog`, `ResumeSubscriptionButton`, `RequestRefundDialog`. Seller: `SalesOverviewPage`, `ProjectSubscriptionsPage`, `CustomersPage`, `ProjectInvoicesPage`, `ProjectRefundRequestsPage`, `ProductsPage`, `FeaturesPage`, `PricingTablePage` |

## How a domain plugin extends them

- **Statements and roles** go in through `extendOrganizationAccessControl` (and `extendAdminAccessControl`) from `init`, as [PLUGINS.md](PLUGINS.md#5-startup) shows.
- **Activity** is declared once and recorded in the write's transaction.
- **Errors** come from `defineErrorCodes`.
- **The plugin's files** follow the conventions of better-api's auth, admin and organization plugins, which the project's [PLUGINS.md](PLUGINS.md) carries.

## Known gaps

The gaps found while specifying earlier products. Re-check, in its checkout, each one your product hits, and list those still open under the spec's "Dependencies on other repositories", with what happens if they don't land:

| Repository | Gap |
| --- | --- |
| storage-plugin | Server functions to put and get an object's bytes, and response overrides on a presigned GET (checked 2026-11-15) |
| core / organization-plugin | Database hooks on another plugin's models: check that core runs them before relying on them |
| organization-ui | A public labels API for `PermissionsSelector`, which reads `permissionResources.*` and `permissionActions.*` translation keys, so another kit can label its permissions without writing them |
| auth-ui | Two-factor screens |
| activity-plugin | Anonymizing a user's entries filtered by source and action: `anonymizeActivityOfUser` anonymizes all of them. `list-scope-activity` joining the actor. Organization-plugin's `activity: ["read"]` grant, which its backlog says can be skipped when another plugin extends organization access control first, as a product plugin's `init` does. |
| better-billing | Grant values validated against feature parameters: they're stored unchecked |
