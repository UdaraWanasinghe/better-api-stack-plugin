# The building blocks

This is a map of what each library in the better-api stack offers and what it was known to lack on 2026-11-12. **It's a starting point for verification, not a source of truth.** Libraries change, so check each capability your spec relies on in the code before writing it down. Cite the file you checked.

The libraries and the npm packages they publish:
- `better-api`: `@betterapi/core`, `@betterapi/client` and the `@betterapi/<name>-plugin` packages;
- `better-billing`: `@aureusapps/billing-plugin`, `@aureusapps/billing-ui`;
- `ui-kit`, `auth-ui`, `admin-ui`, `organization-ui`, `vault-ui`: `@aureusapps/ui-kit`, `@aureusapps/auth-ui`, `@aureusapps/admin-ui`, `@aureusapps/organization-ui`, `@aureusapps/vault-ui`.

These scopes belong to the libraries. The new project publishes under its own scope.

The checkouts are normally siblings of the new project.

If they're elsewhere, ask with a questionnaire, offering the candidate paths you found (SKILL.md's "How to ask"). Inside `better-api`, plugins live in `packages/<name>-plugin`; read each plugin's `src/types/options.ts`, `src/api/routes/`, `src/schema*` and its docs page under `docs/`.

## Contents
- [Server plugins](#server-plugins)
- [UI kits](#ui-kits)
- [How a domain plugin extends them](#how-a-domain-plugin-extends-them)
- [Known gaps](#known-gaps)

## Server plugins

| Plugin (factory, id) | What it gives | Points to check |
| --- | --- | --- |
| **auth-plugin** (`authPlugin`, `auth`) | Users, sessions, accounts. Email and password with verification, and password reset. The session middleware (`createAuthMiddleware`, `getSessionFromCtx`). | Related plugins exist: `two-factor`, `passkey`, `magic-link`, `email-otp`, `phone-number`, `username`, `anonymous`, `sso`, `scim`, `captcha`, `one-tap`, `open-api`, `mcp`, `i18n`. Check that auth-ui has screens for any you plan to use. |
| **admin-plugin** (`adminPlugin`, `admin`) | Platform roles on `user.roles` and `adminUserIds`; ban; user impersonation with a maximum duration; `/admin/has-permission`; `extendAdminAccessControl` for other plugins' statements | Its activity entries for impersonation have **no organization scope**, so a tenant's audit log doesn't show them unless your plugin records its own. |
| **organization-plugin** (`organizationPlugin`, `organization`) | Organizations, members (`member.roles` is a list), invitations, optional teams. Default roles `owner`, `admin` and `member`. `dynamicAccessControl` for custom roles per organization. `extendOrganizationAccessControl(options, { statements, roles })`, called from another plugin's `init`. `membershipLimit` (async, per organization). `creatorRole`. | The default `member` role reads the directory (members, teams, invitations), so end customers usually shouldn't be members. Plugins can add fields to `organization` and `member`; declare them `input: false` if only your plugin may write them. |
| **vault-plugin** (`vaultPlugin`, `vault`) | Encrypted secrets owned by a user or by the app (XChaCha20-Poly1305 under a key derived from `API_SECRET(S)`). `createVaultSecrets(ctx)` lets other plugins use it server-side. Rotation through versioned `API_SECRETS` and `reencryptSecrets`. | Credentials only: it's **not** field encryption for records, and has no organization owner. billing-plugin keeps its payment-provider keys here. |
| **storage-plugin** (`storagePlugin`, `storage`) | An S3-compatible store inside the API. Drivers: memory, file system, S3 upstream (S3, R2, MinIO). Per-bucket size limit, MIME allowlist and opt-in SSE. Presigned URLs. Another plugin can add a bucket in its `init`. | Objects are owned by **one user** (`private` or `public-read`), and deleting that user **deletes their objects**. There's no server-side put, get or presign API for plugins. There are no thumbnails and no malware scanning. Writes run at about 25 MiB/s, with bytes passing through the API. |
| **activity-plugin** (`activityPlugin`, `activity`) | An audit log. Plugins declare actions with `defineActivity` (actions, scope types with `canRead`, `canReadAll`) and record them with core's `recordActivity()` inside the write's transaction. `failClosed` patterns roll a write back if its entry fails, which needs database transactions. Reads: `list-activity` (platform) and `list-scope-activity` (scope owners). | `anonymizeActivityOfUser` anonymizes **all** of a user's entries, with no filter. Its backlog notes that organization-plugin's `activity: ["read"]` grant can be skipped when another plugin extends organization access control first. |
| **billing-plugin** (`billing`, from `@aureusapps/billing-plugin`) | Projects; products; prices, including a price's `recurringTrialPeriodDays`; features with `parameters`; grants (`productFeature.values`); customers (`referenceType: "organization"` for organization buyers); subscriptions (`trialing`, `active`, `past_due`, `paused`, `unpaid`, `canceled`, `expired`, `incomplete`); invoices, refunds, usage, regions. Providers: Stripe, Polar, Paddle, Dodo Payments, Creem. `list-customer-features` (the buyer's own, or an organization's with `feature:read`) and `list-project-customer-features` (a seller's, with `customer:read`): every grant of the products a customer's `trialing`, `active` or `past_due` subscriptions and `paid` purchases sell, each with its `values`. `getBillingAdapter` for read-only access from another plugin. `organizationRoles` option. | **No access decision, by design**: the features endpoints answer every grant unmerged, and your plugin resolves what a plan allows from them (two grants of one feature, which limit wins). Grant values are stored **unchecked**. There are no emails or dunning (apps use `onEvent`). Polar can't sell a quantity above 1. `organizationRoles: false` grants nothing and also creates no `billingAdmin` or `billingViewer` roles. |

core (`@betterapi/core`) owns plugins (`definePlugin`, last plugin wins, so order matters), error codes (`defineErrorCodes`), the list query (`search`, `filter`, `sortBy`, `limit` ≤ 100, `offset`), rate limiting, and database hooks. Check whether core runs a plugin's database hooks on **another plugin's models** before relying on it. If it doesn't, that's an upstream dependency.

## UI kits

All are React 19, built on ui-kit's core, with compound components, WCAG 2.2 AA and a translation namespace each. Read each kit's `src/components/` for the current list.

| Kit | Screens |
| --- | --- |
| **ui-kit** | Core components (shadcn on Base UI), and inputs shadcn lacks: `number-input`, `object-select`, `file-picker`, `image-cropper`, `date-time-picker`, `money-input`, `chart`, `page-layout`, `scoped-panel`, the data table and list. `COMPONENTS.md` holds the rules every library follows. |
| **auth-ui** | Sign in and up, password reset, change email and password, delete account, linked accounts, profile, sessions, `UserAccountPage`. No two-factor screens as of 2026-11-12. |
| **admin-ui** | `UsersPage`, `UserPage`, create and update user, roles selector, user sessions, impersonation |
| **organization-ui** | `CreateOrganization`, `OrganizationsPage`, `OrganizationSettingsPage`, `MembersPage`, `MemberPage`, `CreateInvitation`, `AcceptInvitationPage`, `OrganizationRolesPage` (with `PermissionsSelector`, which reads `permissionResources.*` and `permissionActions.*` labels), teams pages, organization switcher |
| **vault-ui** | `SecretsPage`, `SecretPage`, create and update secret, secret select |
| **billing-ui** | Buyer: `PricingTable`, `CheckoutButton`, `CheckoutStatus`, `CurrentPlan`, `ChangePlan`, `ManageBillingButton`, `UserInvoices`, `CancelSubscriptionDialog`, `ResumeSubscriptionButton`, `RequestRefundDialog`. Seller: `SalesOverviewPage`, `ProjectSubscriptionsPage`, `CustomersPage`, `ProjectInvoicesPage`, `ProjectRefundRequestsPage`, `ProductsPage`, `FeaturesPage`, `PricingTablePage` |

## How a domain plugin extends them

Read `better-billing/packages/billing-plugin`, a plugin built on organization-plugin: its `init`, `src/access/extend-organization.ts` and its test instance.

The patterns:
- **Statements and roles** go in through `extendOrganizationAccessControl` (and `extendAdminAccessControl`) from `init`.
- **Fields** are added to other plugins' models through the plugin's schema.
- **Activity** is declared once and recorded in the write's transaction.
- **Errors** come from `defineErrorCodes`, exported through an import-free `./errors` subpath.
- **The client plugin** is `<app>ClientPlugin`.
- **Endpoint files** follow better-api's `packages/CLAUDE.md`: one endpoint per file, named `<entity>-<action>.ts` from its registered path, with validators in `./validators` and types in `XInput` / `XResponse`.

## Known gaps

The gaps found while specifying earlier products, as of 2026-11-12. Re-check each, and list the ones your product hits under the spec's "Dependencies on other repositories", with what happens if they don't land:

| Repository | Gap |
| --- | --- |
| storage-plugin | App-owned objects that no user deletion touches. A server-side object API: put, get, head, delete, presign. |
| core / organization-plugin | Database hooks on another plugin's models, if core lacks them |
| organization-ui | A public labels API for `PermissionsSelector`, so another kit can label its permissions without writing organization-ui's translation keys |
| auth-ui | Two-factor screens |
| activity-plugin | Anonymizing a user's entries filtered by source and action. `list-scope-activity` joining the actor. |
| better-billing | Grant values validated against feature parameters |
