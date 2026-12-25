# Composing components

How to write a component in this product's UI package. Read it before adding or changing one. Paths are relative to the package (`src/components`, `src/hooks`…). `<app>` is the product's name in kebab-case, as in package names and paths (`@<scope>/<app>-plugin`), and in camelCase in code (`<app>Plugin`); `<App>` is the same name in PascalCase, `<APP>` in SCREAMING_SNAKE_CASE, and `<scope>` is the product's npm scope, as `SPEC.md`'s header gives them. The examples use an `Order` record, which `Orders` lists. Put the product's own records in their place, and its own ending actions too: where the examples delete an order, a product whose records are never deleted (SPEC §5.0) discards, voids or retires it, with that verb in the names, the keys and the words (`OrdersVoidDialog`, `useVoidOrders`).

The package is built on seven others, and the rules name them:

- **ui-kit**: the primitives. Its core is built on ui-sdk, plus what ui-sdk lacks: inputs such as `ImageInput`, and layouts such as `AdaptivePanel` and `PageLayout`. Built from that core are `QueryPaginator`, the form fields, the data list and the data table. Core is the only place that imports ui-sdk, and the only place that decides what a button, an input or a menu looks like.
- **auth-ui, admin-ui, organization-ui, activity-ui, vault-ui and billing-ui**: ready-made components and pages for accounts, platform administration, organizations and teams, the activity log, secrets, and billing. Each is built from ui-kit by these same rules.

Atomic Design gives the levels names. It is a way of structuring components, not a set of rules. ui-kit's core elements, such as `Button` and `Input`, are the atoms. Its composites, such as `InputGroup` and `Select`, and its form fields are the molecules. The kits' ready-made components and this package's component groups, such as organization-ui's `Members` and an `Orders`, are the organisms. Pages are the kits' and this package's, and the app puts them on routes inside its layouts, the templates. A component composes only the levels below its own.

## Contents
- [Standards](#standards)
- [1. Reuse before you build](#1-reuse-before-you-build)
- [2. Build from ui-kit's primitives](#2-build-from-ui-kits-primitives)
- [3. Where components live](#3-where-components-live)
- [4. Component groups](#4-component-groups)
- [5. Pages](#5-pages)
- [6. Sheets and dialogs](#6-sheets-and-dialogs)
- [7. Data](#7-data)
- [8. Composition and API](#8-composition-and-api)
- [9. Web standards and accessibility](#9-web-standards-and-accessibility)
- [10. Usability](#10-usability)
- [11. Styling](#11-styling)
- [12. Text and locales](#12-text-and-locales)
- [13. Rendering on the server](#13-rendering-on-the-server)
- [14. React](#14-react)
- [15. Re-renders](#15-re-renders)
- [16. Performance](#16-performance)
- [17. Tests](#17-tests)
- [18. Before it ships](#18-before-it-ships)

## Standards

The rules below apply these standards. Where a case comes up that no rule covers, follow the standard.

### Formal and legal

- **[WCAG 2.2](https://www.w3.org/TR/WCAG22/)**, at level AA: the accessibility standard, which ISO publishes as ISO/IEC 40500:2025 (ISO/IEC 40500:2012 is WCAG 2.0). It covers contrast, keyboard operation, visible focus, target size, identifying errors and suggesting fixes, and more ([§9](#9-web-standards-and-accessibility)).
- **[WAI-ARIA](https://www.w3.org/TR/wai-aria/)** and the **[ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)** (APG): the roles, states and properties a custom widget exposes. The APG's patterns give the exact keys and semantics of a dialog, tabs, a combobox, a menu or a grid, the nearest thing to a specification of how a custom component behaves ([§9](#9-web-standards-and-accessibility)).
- **ISO 9241**, the ergonomics of human-system interaction: part 110 (2020), the interaction principles; part 161 (2025), the visual user-interface elements and when to use each; and part 210 (2019), human-centered design ([§10](#10-usability)).
- **The law**: Section 508 (US federal ICT, WCAG 2.0 AA), the ADA (the Title II rule, WCAG 2.1 AA), EN 301 549 (V3.2.1, WCAG 2.1 AA; V4.1.1, published in September 2026, WCAG 2.2 AA) and the European Accessibility Act, in force for many products and services sold in the EU since 28 June 2025, whose technical reference is EN 301 549. Their requirements for web content are WCAG's success criteria at level AA, so a component that meets WCAG 2.2 AA meets each of them, and one that falls short leaves the product short too.

### Platform and web

- **[The HTML Living Standard](https://html.spec.whatwg.org/)** (WHATWG): the elements, what each means and how each behaves. A native element comes before ARIA: the [first rule of ARIA use](https://www.w3.org/TR/using-aria/#rule1) is not to use ARIA where an element does the job ([Native elements before ARIA](#native-elements-before-aria)).
- **[The Design Tokens format](https://www.designtokens.org/)** (W3C Design Tokens Community Group, stable since version 2025.10): colors, dimensions, typography and the rest as portable tokens ([Theme tokens only](#theme-tokens-only)).
- **[Core Web Vitals](https://web.dev/articles/vitals)**: LCP, INP and CLS, how soon the page shows, how fast it answers and how still it holds ([§16](#16-performance)).
- **[W3C Internationalization](https://www.w3.org/International/)**: right-to-left text, text that grows in translation and formats that follow the locale ([§12](#12-text-and-locales), [Logical properties](#logical-properties)).

### Usability principles

Widely used, not formal standards ([§10](#10-usability)).

- **[Nielsen's 10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)**: visibility of system status, error prevention, recognition rather than recall and the rest.
- **[Laws of UX](https://lawsofux.com/)**: Fitts's law (a target's size and distance), Hick's law (the number of choices) and Jakob's law (follow familiar conventions).
- **[Atomic Design](https://atomicdesign.bradfrost.com/)** (Brad Frost): a method of structuring components into atoms, molecules and organisms, as above.

## 1. Reuse before you build

What one of the seven packages already does is rendered from that package, never built again. Before writing a component, look for it in their exports: each package has a folder per component in its `src/components/`, and its docs list them.

| The product needs | Use |
| --- | --- |
| Signing in and up, password reset, email and password changes, linked accounts, the profile, sessions, deleting the account | auth-ui: `SignIn`, `SignUp`, `SignOutButton`, `UserAccountPage` and their parts |
| Platform users, their roles and sessions, impersonation | admin-ui: `AdminUsersPage`, `AdminUserPage`, `AdminUsers`, `AdminRolesSelect`, `AdminStopImpersonatingButton` |
| Organizations, members, invitations, roles and permissions, teams, the switchers, an organization's activity log | organization-ui: `OrganizationsPage`, `OrganizationPage`, `MembersPage`, `MemberPage`, `CreateInvitation`, `OrganizationRolesPage`, `PermissionsSelector`, `TeamsPage`, `OrganizationSwitcher`, `TeamSwitcher`, `OrganizationActivityPage` |
| The activity log of the platform, or of a record of the product's own | activity-ui: `ActivityPage`, `Activity`, each over a `scope` |
| Secrets, and a field that picks one | vault-ui: `SecretsPage`, `SecretPage`, `Secrets`, `SecretSelect`, `SecretSelectField` ([§7](#7-data)) |
| Pricing, checkout, the buyer's plan and invoices; the seller's catalog, customers and sales | billing-ui: `PricingTable`, `CheckoutButton`, `CurrentPlan`, `ChangePlan`, `UserInvoices`, `ProductsPage`, `CustomersPage`, `SalesOverviewPage` |
| Anything else | ui-kit's primitives ([§2](#2-build-from-ui-kits-primitives)) |

- **Render it as it is.** Set it up through its props, its callbacks and its parts. A ready-made page goes on a route of the app as it ships. A part laid out among its children replaces or leaves out what the product does differently.
- **Nearly right is still reused.** Replace the one part that differs, pass a callback in place of its default action, or wrap it in a component of this package's that adds what the product needs around it. Don't copy its code here: a copy misses every fix the package makes after.
- **What it can't do is asked for upstream.** A need that none of its props, parts or callbacks meets is a change to that package, listed among the spec's upstream dependencies (SPEC §13.3). Until it lands, the spec says what the product does without it.
- **Its words are its own.** Change them through its props and children, never by writing keys into its translation namespace.
- **Its data is its own.** Sessions, the active organization and members are read through the kits' hooks, such as organization-ui's `useOrganizationSession`, never copied under a query key of this package's. A hook of this package's over theirs only narrows what it returns, so a sign-in, a switch of organization or a role change made anywhere reaches this package at once.
- **Its provider wraps this package's.** The tree is `APIClientProvider`, auth-ui's `AuthProvider`, organization-ui's `OrganizationProvider` and the provider of each other kit the product uses, such as activity-ui's `ActivityProvider` and vault-ui's `VaultProvider`, then this package's `<App>Provider`, all over one query client.

## 2. Build from ui-kit's primitives

What the kits don't have is built from ui-kit. A component never styles a bare `<button>` or `<input>`, and never imports ui-sdk itself.

| For | Use |
| --- | --- |
| A list read from a list endpoint | `QueryPaginator`, in its list layout ([Over QueryPaginator](#over-querypaginator)) |
| A short list that fits one page, or an endpoint that isn't paged | core `Card` and `Item` ([A card or a row of its own](#a-card-or-a-row-of-its-own)) |
| Creating or editing a record | `AdaptivePanel`, as a sheet ([§6](#6-sheets-and-dialogs)) |
| Asking the user to confirm | core `AlertDialog` ([Dialogs confirm](#dialogs-confirm)) |
| A page | core `PageLayout`, with `PageLayoutColumns` and `PageLayoutSection` for a record's page ([§5](#5-pages)) |
| A form | ui-kit's `Form`, `FormFields`, `FormError` and `FormSubmit`, its fields (`TextInputField`, `NumberInputField`, with a currency `format` for money, `SelectField`…) and `buildFormFields` |
| Picking a record a list endpoint returns | `SelectField`, or `Select` outside a form, with a `SelectInput` for search, `filter={false}`, `query` and `onQueryChange` for the endpoint's search, and `onLoadMore` for its next page |
| Picking from a short, fixed list | `SelectField`, or `Select` outside a form, with a `SelectInput` when the list is long |
| A link to one of the app's pages | core `PageLink`, and `useOpenPage()` in code ([§5](#5-pages)) |
| Nothing to show, still loading, a status | core `Empty`, `Skeleton` and `Badge` |

When a component must look like a core one without being it, it takes the look from core rather than copying classes: core exports class names for that, such as `pageLayoutTitleClassName`.

### What ui-kit lacks

A piece only this product needs, such as a badge for its own statuses, is a component of this package, composed from core. A piece any app could use, such as a new kind of input or overlay, belongs in ui-kit: ask for it upstream, list it among the spec's upstream dependencies (SPEC §13.3), and compose it once it lands. Don't build it inline in the component that needs it.

Logic that isn't JSX goes in `src/lib`, where it can be tested without rendering, and a hook goes in `src/hooks`, or beside its one caller ([§14](#14-react)).

## 3. Where components live

### The package

```
src/
├── components/
│   ├── index.ts          re-exports every folder's index.ts
│   ├── orders/           a component group: Orders, its parts, its sheets and its dialog
│   ├── orders-page/      a page that lists: OrdersPage
│   ├── order-page/       a record's page: OrderPage
│   ├── order-select/     a component that stands alone: OrderSelect
│   └── shared/           code several folders share; it imports no component folder
├── hooks/                a hook per endpoint family (use-orders.ts), exported
├── lib/                  React-free logic: the query keys, the reads-again table, what a status means
├── providers/            <App>Provider
├── locales/              the <app> namespace: a folder per language, a file per component folder
├── types/                the public types
└── test/                 the harness, and the fake API, exported as /testing
```

### A file per component

- A page, a component group and each component that stands alone have a folder of their own, named for it in kebab case. A page never shares a folder with the group it shows, and two groups never share one.
- In a folder, each component a caller can render alone is a file of its own: the root, the list item, each sheet, each dialog, each panel and each form. Parts that live only inside one of them, such as a root's toolbar, content, total and pagination, share a file named for it (`orders-parts.tsx`).
- What only the folder uses, such as its contexts, its names and a hook only its components call, is a file in the folder that its `index.ts` doesn't export.
- The folder's `index.ts` exports every component and part in it, each with its `…Props` type, and `components/index.ts` re-exports every folder's.
- Code two folders need goes in `shared/`, which imports no component folder, except the shared test suites (`*.cases.tsx`), which run every member of a pattern. A folder imports another only to render that component, as a page renders its group.
- What differs from a folder's pattern, and why, goes in `knowledge/ui-components.md`, under the folder's name: the root `CLAUDE.md` is the repository's only one. Leave it out when nothing does.

### A component group's folder

```
orders/
├── index.ts                      every component and part, with its Props type
├── orders.tsx                    Orders: the root, over QueryPaginator
├── orders-context.ts             the root's contexts, and useOrdersContext
├── orders-names.ts               the names its parts check: ROOT, LIST, ITEM, DELETE_DIALOG
├── orders-parts.tsx              the toolbar, content, list, empty state, error, total, pagination
├── orders-buttons.tsx            OrdersCreateButton, OrdersDeleteButton
├── order-list-item.tsx           OrderListItem and its parts
├── orders-create-sheet.tsx       OrdersCreateSheet, over CreateOrder
├── orders-update-sheet.tsx       OrdersUpdateSheet, over UpdateOrder
├── orders-delete-dialog.tsx      OrdersDeleteDialog, the confirmation
├── create-order.tsx              CreateOrder: the panel, on AdaptivePanel
├── create-order-context.ts       its options' context
├── create-order-form.tsx         CreateOrderForm
├── update-order.tsx              UpdateOrder, beside update-order-context.ts and update-order-form.tsx
├── use-orders-columns.ts         a hook only this folder calls
├── orders.cases.tsx              the root's cases, which orders.test.tsx runs
└── create-order.server.test.tsx  a server render
```

### A page's folder

```
orders-page/
├── index.ts
├── orders-page.tsx          OrdersPage, its header's parts and OrdersPageContent
└── orders-page-names.ts     ROOT

order-page/
├── index.ts
├── order-page.tsx           OrderPage, its header and its columns
├── order-page-context.ts    the order, read once for every section
└── order-page-items.tsx     a file per section: OrderPageItems and its parts
```

## 4. Component groups

A component group is a root and its parts, nested as a tree. The root holds the state and the parts show it. Each level is a component of its own, so a caller who lays the parts out replaces any level and keeps the rest:

```tsx
<Orders>                          {/* the root, over QueryPaginator */}
  <OrdersToolbar>
    <OrdersToolbarSection>
      <OrdersSearchInput />
    </OrdersToolbarSection>
    <OrdersToolbarSection>
      <OrdersTotal />
      <OrdersCreateButton />      {/* opens OrdersCreateSheet */}
    </OrdersToolbarSection>
  </OrdersToolbar>
  <OrdersContent>
    <OrdersList>                  {/* the list layout */}
      <OrderListItem>             {/* repeated for each order */}
        <OrderListItemTitle />
        <OrderListItemDescription />
        <OrderListItemActions />
      </OrderListItem>
    </OrdersList>
  </OrdersContent>
  <OrdersEmpty />
  <OrdersPagination />
  <OrdersCreateSheet />           {/* the overlays the buttons and the rows open */}
  <OrdersUpdateSheet />
  <OrdersDeleteDialog />
</Orders>
```

### Every part is exported

Each part, at every level of the tree, is exported from its folder's `index.ts` and from the package, with its `…Props` type, so an app can lay out any level. What only the parts use stays inside: the contexts (but the types the root's props take), the names, a hook only the folder calls, and `shared/`.

### The root's context

- The root holds what its parts share in a context it renders: the scope it reads in, such as an organization's id; what the user may do (`canCreate`, `canUpdate`, `canDelete`); the functions that open its sheets and its dialog; and `onError`. The value is a `useMemo` ([§15](#15-re-renders)).
- A part reads it through the root's hook, `useOrdersContext(part)`, which throws outside the root with an error that names both: `OrdersCreateButton must be used within an Orders`. Parts never pass shared state to each other through props, through module state or by making a second request.
- A context is split where its parts change for different reasons. `Orders` gives its create sheet and its update sheet a context each, beside its own, so opening the delete dialog renders neither sheet again.
- The rows aren't copied into it. `QueryPaginator` holds the list's query, search, filters, sorting, page and selection. A part reads them with `useQueryPaginatorData`, and an item's parts read its row with `useQueryPaginatorItem`.

### Over QueryPaginator

Every list read from a list endpoint is a group whose root renders `QueryPaginator`.

- The root passes it its own name as `root`, the model, the rows' key, the query key and its params, `enabled`, the rows' actions and `getRowId`, and spreads the rest of its props on it. The model's fields it leaves out, their order, the fields hidden at first and the sorting at first are module-level constants.
- Each part wraps the paginator's part of its role (`OrdersToolbar` is `QueryPaginatorToolbar`, `OrdersList` is `QueryPaginatorList`) and passes its own name and the root's (`part="OrdersList" root={ROOT}`), so it throws outside its root and its `data-slot` is its name in kebab case. There are no wrapper components in between.
- **The list layout is the default, and the only one unless asked for:** `layouts={["list"]}`. Offer the table layout, a column per field, only when the spec or the user asks for it. Then `layouts` puts the one asked for first, and `QueryPaginatorLayoutToggle` switches between them.
- A row is `OrderListItem` over `QueryPaginatorItem`, with parts named for the row: `OrderListItemMedia`, `…Content`, `…Title`, `…Description`, `…Actions` and `…Checkbox`, each over the item's part of that role. `OrdersList`'s children are one item's parts, which it repeats for each row, and its TSDoc says so.

### Default parts

- The root alone is the whole group. Given no children, it renders its default parts, a module-level constant (`const DEFAULT_PARTS = (<>…</>)`), never JSX written in the default parameter ([§15](#15-re-renders)).
- So does every part: the toolbar renders its sections, the list its item, the item its title, description and actions, and a title its text.
- The overlays the buttons and the rows open, the sheets and the delete dialog, are among the root's default children. A caller who leaves one out leaves what opens it opening nothing.
- A part with nothing to show renders nothing, not an empty element: the create button for a user who may not create, the empty state while there are rows.

### Names

- The root is named for the records it lists, in the plural (`Orders`), and its parts are its name and their role (`OrdersToolbar`, `OrdersCreateButton`). A row is the record in the singular (`OrderListItem`, `OrderListItemTitle`).
- A panel is the verb and the record (`CreateOrder`, `UpdateOrder`), and its form is `<Panel>Form` (`CreateOrderForm`). The group's sheets and dialog are the root's name and their job (`OrdersCreateSheet`, `OrdersDeleteDialog`).
- A page is the root's name and `Page` (`OrdersPage`), a record's page the record's name and `Page` (`OrderPage`), and their parts follow the same rule (`OrdersPageTitle`).
- A component is named for what it does, not for what it's drawn in: `OrderSummary`, not `OrderSummaryCard`.
- Props and results are named for the record: `createOrderOptions`, `onOrderCreated`, `onOrdersDeleted`, `OrderSavedResult { order }`, `OrdersDeletedResult { orderIds }`.

### Behavior shared as hooks

Groups that behave alike, as every list of records with create, update and delete does, share that behavior as hooks in `shared/`: the sheets' open state, the rows' actions, the delete dialog's state, the create and update form hooks, and the guard that keeps a sheet open while its request runs. Each group keeps its own parts, fields and text. A shared suite runs every member of a pattern through the same cases ([§17](#17-tests)).

## 5. Pages

A page is a thin wrapper over core `PageLayout`, whose parts it names for itself:

```tsx
<OrdersPage>                  {/* PageLayout */}
  <OrdersPageHeader>          {/* PageLayoutHeader */}
    <OrdersPageTitle />       {/* PageLayoutTitle: "Orders" */}
    <OrdersPageDescription /> {/* PageLayoutDescription */}
    <OrdersPageActions />     {/* PageLayoutActions */}
  </OrdersPageHeader>
  <OrdersPageContent>         {/* Orders itself */}
    <OrdersToolbar />
    <OrdersContent />
    <OrdersCreateSheet />     {/* laid out by hand, so the overlays too */}
    <OrdersUpdateSheet />
    <OrdersDeleteDialog />
  </OrdersPageContent>
</OrdersPage>
```

- Each part renders `PageLayout`'s part of its role and passes its own name and the page's (`<PageLayoutTitle part="OrdersPageTitle" root={ROOT}>`), so it throws outside its page.
- **The content part is the group.** `OrdersPageContent` is `Orders`: it takes `Orders`' props, its children are `Orders`' parts, and it keeps `Orders`' `data-slot`. So the tree runs page, content, list, item, with no prop on the page for each thing a caller might change.
- The page takes only what it shares with its parts: the scope it shows, such as an organization's id; the getters of the app's pages its records link to (`getOrderHref`); and `children`. A part's own prop wins over the page's: `OrdersPageContent`'s `organizationId` over `OrdersPage`'s.
- A record's page reads its record once, in its context, and lays out its sections in `PageLayoutColumns`: a `PageLayoutColumn` for the main sections and one for the side. Each section is a part in a file of its own, on `PageLayoutSection` (`OrderPageItems`, with its `…Title`, `…Description` and `…Content`).
- A link to another of the app's pages is core `PageLink`, and code opens one with the function `useOpenPage()` returns. Both hand the URL to the router of the app's `NavigationProvider`, or to the browser without one, so no page imports a router or takes an `onNavigate`. A record created on a list page opens its own page when the page has its getter.
- **No plain anchor.** Every link, here and in the host app (its nav, menus and landing page), is core `PageLink`, never an `<a href>` or a part rendered as one (`render={<a href=… />}`). A link that looks like a button is core `PageLinkButton`; an `Item`, a `MenuItem` or a card that goes somewhere renders `PageLink` (`render={<PageLink href=… />}`). A link to another site, or with a `target`, is a `PageLink` too, which leaves it to the browser. Its look is its `underline` (`hover`, `always` or `none`), not an `underline` class.
- A kit's page that does the job is used as it is ([§1](#1-reuse-before-you-build)): auth-ui's `UserAccountPage`, organization-ui's `MembersPage`, billing-ui's `ProductsPage`.

## 6. Sheets and dialogs

### Create and update open as sheets

- Creating or editing a record is a panel on `AdaptivePanel` (`CreateOrder`, `UpdateOrder`) whose `variant` defaults to `"sheet"`: it slides in from the side of the window and leaves the page in view behind it. `AdaptivePanel`'s own default is `"dialog"`, so the panel sets it. A caller passes `"card"` to put the panel in a page, or `"dialog"` when the spec asks for one.
- The sheet comes in from the right unless the caller passes another `side` to its content part. The side is physical, so an app in a right-to-left language passes `left` ([Logical properties](#logical-properties)).
- Its parts are the panel's name and their role, each over `AdaptivePanel`'s part of that role: `CreateOrderTrigger`, `…Content`, `…Header`, `…Title`, `…Description`, `…Body` and `…Footer`. Its body holds its form, `CreateOrderForm`, which holds only the record's own: its validator, its mutation and its fields. A form inside a panel takes the panel's options unless given its own.
- In a group, `OrdersCreateSheet` and `OrdersUpdateSheet` are thin wrappers over the panels as sheets, each part wrapping the panel's part of the same role. The root opens them, from the toolbar's create button and a row's edit action, and they stay mounted, so the sheet slides in and out.
- The sheet closes once its form saves. While the request runs it stays open, ignoring Escape, a press outside it and Cancel, so its answer, saved or refused, shows in it.

### Dialogs confirm

By default, a dialog asks the user to confirm, and does nothing else.

- An action that deletes data or can't be undone is confirmed first in core `AlertDialog` (`OrdersDeleteDialog`): a title that names what it acts on, the records it will act on listed above the button, then Cancel and the action ([Errors](#errors)).
- It stays open while its request runs. When the server refuses some of the records, it stays open with those, and reports only the ones it acted on.
- A create or an edit is a sheet, and a record shown in full is a sheet or a page. A form goes in a dialog only when the spec asks for one, by passing `variant="dialog"` to its panel.

## 7. Data

- **Through the typed client only.** Every request goes through the API client from `useAPI()`, never through `fetch`.
- **A hook per endpoint family**, in `src/hooks` (`use-orders.ts`: `useOrders`, `useOrder`, `useCreateOrder`, `useUpdateOrder`, `useDeleteOrders`). These are the hooks the package exports.
- **A key function per endpoint**, in `src/lib` (`getOrdersQueryKey`, `getOrderQueryKey`, each with its prefix), never a key built inline or from a model's name. They're exported, so an app can prefetch.
- **Writes read again through one table**, `src/lib/reads-again.ts`: a row per write, naming the queries it makes stale, with groups for what several writes share and each row's reasons in its TSDoc. A write's hook reads its row.
- **Rows carry what they name.** A list or a read asks the endpoint for the records its rows name, where the endpoint offers that, so nothing reads a row by its id. A relation the role can't read is left out, and the row names it by its id.
- **The server's settings, not props.** What the server decides, such as which features it offers or the limits on a field, comes from the client (`useAPI()`: the plugins' settings in `$options.pluginOptions`, the models in `$schema`), with the server's default for any it lacks, never from a prop the app must keep in step with its server. What the server doesn't offer isn't rendered, and the parts around it adjust.
- **Forms from the schema.** A form's validator comes from the plugin over `$schema`, and its fields from ui-kit's `buildFormFields`. A server error is worded from the package's locales.
- **A secret is picked, never typed.** A field that holds a credential, a `<name>SecretId`, is vault-ui's `SecretSelectField`, given as the field's `render` in `buildFormFields`' overrides (vault-ui's `SecretSelect` outside a form). It lists the user's own secrets and ends in "New secret", which stores one and chooses it, so the form sends an id, never the value: no password input carries a credential to this package's endpoints.
  - An edit form starts on the record's secret, named through vault-ui's `useSecret` as the field's `initialSelectedItem`, since the pages the select reads may lack it.
  - A secret the user can't read, another user's, is said to be so in the trigger's placeholder, rather than leaving the field looking empty.
  - The host renders `VaultProvider` among the kits' providers, and vault-ui's `SecretsPage` where whoever stores the secrets reaches it: in the admin area for platform admins' keys, and among the account's pages for users' own. Everyone a form asks for a secret has such a page. A secret belongs to a user, so none shows among a tenant's pages, and no workspace navigation links to one. This package's tests render `VaultProvider` over fake vault routes, as they do the other kits'.
- **What the user may do** comes from `useAccess()`, which reads the plugin's `get-<app>-access`: `can(operation)` for each operation, and the allowances and the access mode. A part the role can't use renders nothing, a used-up allowance is explained, and the server still refuses on its own.

## 8. Composition and API

### Compound parts over props

A component with more than one visible piece is a set of parts that share a context, with a default assembly for the common case ([Default parts](#default-parts)).

Add a part before adding a prop. A prop per variation (`showIcon`, `iconPosition`, `renderFooter`…) grows without end; a part is replaced or left out by the caller.

A part used outside its root throws an error that names the root. An error a part throws, from itself or from a hook it calls, names the component the app rendered, not the hook, and says how to fix it: `OrdersToolbar must be used within an Orders`, not an error that names `useOrdersContext`.

### Components with the same parts share an internal root

Components with the same parts that differ only in their text and their content are thin wrappers over one internal root and its parts, which aren't exported. Each wrapper part passes its own name and its root's (`part` and `root`), and the shared context holds the root's name, so a part throws outside its own root, another wrapper's included.

ui-kit's shared roots work this way, and the package uses them rather than keeping a copy: `QueryPaginator` under each group, `PageLayout` under each page, `AdaptivePanel` under each panel, and core `useScopedPanel` for a panel that checks its root.

### A card or a row of its own

A component that is a whole card, such as a record's summary, is a core `Card` of parts named for it, which render core's card parts (`OrderSummaryHeader` is a `CardHeader`, `OrderSummaryContent` a `CardContent`). `<OrderSummary />` alone is the whole card, and a caller who lays out the parts replaces one and keeps the rest.

- Every part renders its defaults when given no children: the root its parts, the header its title and description, the title its text (`children ?? t("orderSummary.title")`).
- The root's props are its core part's (`ComponentProps<typeof Card>`), the options its parts read and `children`. It hands the options to its parts in a memoized context, so a caller who lays out the parts doesn't pass them again.
- The root is a region named by its title ([Names and form linkage](#names-and-form-linkage)), and its width is a class the caller can override (`cn("w-full", className)`).
- A row is built the same way over core's `Item`, in a short list or on its own: an `Item` whose layout parts are named for the row (`<Row>Media`, `<Row>Content`, `<Row>Title`, `<Row>Description` and `<Row>Actions`, over core's `ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription` and `ItemActions`). A caller lays out a row from the component's parts alone and never imports core's.

### A part that does the work stands on its own

The piece that does the work is a component of its own, which the larger one composes, and an app can render it alone. `OrdersCreateSheetBody` renders `CreateOrderForm`, which an app can also put in a page of its own. As its own props it takes what the root would otherwise give it.

State that parts beside each other share lives in a scope the root renders: a group's toolbar, content and pagination share one search, its filters, its sorting, its page and its selected rows through the contexts its root renders. A piece with no part beside it needs no scope: it holds its own state, and the root hands it only its options, through a context.

The piece inside a part that stands alone reads its options from that context alone and never takes them as props: it works with what it gets. The part decides what that is:

- With no root above it, the part renders the scope, or the options' context, around the piece, from its own props, so it behaves the same alone and in its root.
- Inside a root, given none of those props, it renders the piece as it is, under the root's context.
- Inside a root, given any of them, it wraps the piece in a new provider of the same context, whose value is the root's with each prop the part was given in place of the root's.

A hook beside the context decides which (`use<Scope>Override`). Given the root's value and the part's own props, it returns the value to provide, or `null` when the root's serves as it is, so the part writes `if (!override) return piece`. A part that provides nothing below it, such as a button, needs no hook: it reads its own prop, else its root's, where it uses it.

A part's own prop wins over its root's, everywhere, buttons included, so an app that sets one on a part gets it. It wins only for that part and what it renders, never for the parts beside it. That's why the new provider spreads the root's scope, not a scope of its own: the error shown, the busy state and the focus stay one, and the rest of the root behaves as the root says. `onError` is the exception among callbacks: the root's still hears every error from its parts, once, and the part's own hears its errors too, after it. What a scope holds as state rather than as an option stays the root's.

### Callbacks

- A default action an app may want to do its own way is replaced by a callback, not tuned with flags. Given one, the component hands over what it would act on, such as the record it created, or calls it in place of everything it would do next. A callback that hears each change lets an app keep the state somewhere of its own too.
- Opening one of the app's pages isn't a callback of the component's: it's core `PageLink` or `useOpenPage()` ([§5](#5-pages)). A navigation after which the app's cache would show the session from before, such as starting or stopping an impersonation, is always a full load (`window.location.assign`).
- `onError` hears each error once, from whichever part it came from, and the component shows it too. A validation error shows under its field and isn't reported.
- A callback whose argument an app types with its own generic options is a method's type, whose parameters TypeScript checks both ways: `SuccessHandler<Options> = { handle(result: Result<Options>): void }["handle"]`. A handler typed for the app's options then fits the prop, which takes the default instantiation. A function type or a generic function refuses it. The component itself isn't generic.

### Pass-through props

Every part takes the props of the element or the component it renders, merges `className` through `cn`, spreads the rest and sets `data-slot`, as core's parts do:

```tsx
function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("text-base leading-snug font-medium", className)}
      {...props}
    />
  )
}
```

- `data-slot` is the part's name in kebab case. Other components style by it (`in-data-[slot=button-group]:rounded-lg`), so every part has one.
- A part that is a core part as it stands keeps that part's slot, so what styles core's styles it: `OrderSummaryHeader` is `card-header`. A part with no core counterpart sets its own: `orders-create-button`.
- `ref` is an ordinary prop in React 19 and arrives with the rest. Don't use `forwardRef`.
- A handler the component needs for itself calls the caller's first, `onClick?.(event)`, then does its own work unless the caller's called `event.preventDefault()` (`if (event.defaultPrevented) return`), as ui-kit's do.

### Controlled and uncontrolled

A component with state works both ways. It takes `value`, `defaultValue` and `onValueChange` (and `open`, `defaultOpen` and `onOpenChange` for something that opens), and holds the state itself only when the parent doesn't. ui-kit's `useControllableState` does this.

### The render prop, no wrappers

To change the element a part renders, pass it to `render`:

```tsx
<AdaptivePanelTrigger render={<Button variant="outline" />} />
```

There is no `asChild`. Don't wrap one interactive element in another to get the same effect: a button inside a button, or a link inside a button, is invalid HTML and reads twice to a screen reader.

## 9. Web standards and accessibility

Follow the HTML and WAI-ARIA standards, and meet WCAG 2.2 at level AA ([Standards](#standards)). A number in brackets is the WCAG 2.2 success criterion a rule meets.

### Native elements before ARIA

Use the element that already has the behavior, as the HTML Living Standard defines it: `button` for an action, `a` for navigation, `input`, `select` and `textarea` for input, `label` for a label, `form` around fields that submit together, `dialog` for a modal. That is the first rule of ARIA use: no ARIA where an element does the job. Reach for an ARIA role only when no element fits, and then follow the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) pattern for that widget in full: its roles, its states and its keys. A `div` with an `onClick` is never the answer.

Buttons that aren't submit buttons say `type="button"`.

### Keyboard and focus

- Whatever a pointer can do, the keyboard can do (2.1.1), with the keys the pattern specifies (arrows inside a menu or a listbox, Enter and Space to activate, Escape to close).
- Focus is always visible (2.4.7). Keep core's `focus-visible:` ring; never remove an outline without replacing it.
- Nothing the component keeps on screen covers the element that has focus (2.4.11). A sticky header, a toolbar or a toast leaves it in view: the scroll container's `scroll-padding` (`scroll-pt-*`) makes room for what sticks.
- An overlay moves focus inside when it opens, keeps it there while it is modal, closes on Escape and returns focus to its trigger. Core's sheet, dialog, popover and menus, and `AdaptivePanel` over them, do this already, so compose them rather than positioning a `div`.
- Content that shows on hover or focus, such as a tooltip or a hover card, closes on Escape without the pointer moving, stays while the pointer moves onto it, and stays until it is dismissed or loses both hover and focus (1.4.13). Core's `Tooltip` and `HoverCard` do this; compose them rather than showing a `div` on `onMouseEnter`.
- Tab order follows the order on screen (2.4.3). Don't set a positive `tabIndex`.
- A composite widget is one stop in the tab order, which the arrow keys move inside, as its pattern says. ui-kit's list and table layouts do this for their rows and cells; compose them rather than wiring a grid by hand.
- What a drag does can also be done without one (2.5.7): by a single click or tap, such as a button that moves an item, and by the keyboard. A keyboard alternative alone falls short, since someone who can point but can't drag needs the click.

### Names and form linkage

- Every control has an accessible name (4.1.2). A button with only an icon gets an `aria-label`, as core's `CopyButton` does; a decorative icon gets `aria-hidden`.
- A field's label, description and error are linked to its control (1.3.1). ui-kit's `FormFieldLayout` hands its `children` the `id`, `aria-invalid`, `aria-describedby` and `aria-required` to put on the control. They go on the element that takes focus: spread them on an input, or pass them as `triggerProps` to a select.
- State goes in the attribute made for it (`disabled`, `aria-invalid`, `aria-expanded`, `aria-selected`, `aria-checked`, `aria-busy`), and the styles read that attribute (`aria-invalid:border-destructive`). Don't keep a second, class-only copy of the state. A state with no ARIA attribute goes in a `data-*` one (`data-dragging`).
- A field for the user's own data says what it holds with `autoComplete` (`name`, `email`, `current-password`, `new-password`…), so the browser and assistive technology can fill it in (1.3.5).
- A spinner inside a button is `aria-hidden`, and the button says `aria-busy`, so its name stays its label rather than "Loading Save".
- A message that reports a result without moving focus, such as a form's "Saved" or a list's total, is a live region (4.1.3): `role="alert"` for an error, as core's `Alert` and `FieldError` are, and `role="status"` for other news. The region is in the page before its text arrives, or a screen reader may miss it.
- Text in a language other than the page's carries `lang` (3.1.2).
- A panel that stands on its own, such as a ready-made card, is a `region` named by its title and described by its description: the root sets `aria-labelledby` and `aria-describedby` to their ids, made with `useId` and handed to the title and the description through its context. `aria-labelledby` outranks `aria-label`, so the root leaves it out when the caller passes an `aria-label`. A panel that loads what it shows says `aria-busy` until it has it.

### Errors

- An error says in text what is wrong and where (3.3.1): a field's under the field, the request's at the top of the form. When it can, it says how to fix it (3.3.3): "Enter at least 8 characters", not "Invalid".
- An action that deletes data or can't be undone is confirmed first or can be undone after (3.3.4): a core `AlertDialog` that lists what will go above the button that removes it ([Dialogs confirm](#dialogs-confirm)), or an Undo once it's done.
- What the user entered stays after an error, and nothing asks again for what it already has (3.3.7): a failed submit keeps the form's values, and a form that changes something starts from its current values.
- Signing in tests neither memory nor wits (3.3.8): a password or a code field allows pasting and a password manager (`autoComplete="current-password"`, `one-time-code`), and there is no puzzle to solve.

### What it looks like

- Text has a contrast of at least 4.5:1 against its background, 3:1 for large text (1.4.3), and the edges of controls and the focus ring at least 3:1 (1.4.11).
- A pointer target is at least 24 by 24 CSS pixels (2.5.8). Core's smallest button size, `xs`, is the floor.
- Color is never the only sign of a state (1.4.1). An invalid field has a message, a selected item has a check mark.
- The layout works 320 CSS pixels wide, as at 400% zoom, without scrolling the page sideways (1.4.10). Content that needs two dimensions, such as a table, scrolls inside its own region.
- Text survives being made twice as large (1.4.4) and having its line, letter, word and paragraph spacing widened (1.4.12): nothing that holds text has a fixed height, and sizes are in rem ([No hand-set sizes, rem not px](#no-hand-set-sizes-rem-not-px)).
- Animation respects the reduced-motion setting, which goes beyond AA (2.3.3): put a transition or animation that moves or scales behind `motion-safe:`, or cancel it with `motion-reduce:`. An animation that runs in script reads ui-kit's `usePrefersReducedMotion`.

## 10. Usability

Accessibility makes a component usable by everyone; these principles make it easy to use. They guide rather than test: apply them, and where two pull apart, the user's task decides.

### Nielsen's heuristics

1. **Visibility of system status.** A component shows what it's doing and what came of it: a button with a spinner and `aria-busy` while it saves, skeleton rows while a list loads, a status message when it's done, a list's total.
2. **Match between the system and the real world.** The words are the user's, not the API's: an error code becomes a sentence from the locale files, and a field is called by its label, never its key.
3. **User control and freedom.** Every overlay closes, with Escape and with a button, and leaves things as they were. A view the user changed can go back to its defaults, as a list's filters and sorting have Reset.
4. **Consistency and standards.** The same thing looks and works the same everywhere, which is why a component reuses the kits and composes ui-kit ([§1](#1-reuse-before-you-build), [§2](#2-build-from-ui-kits-primitives)), and a convention wins over an invention ([Laws of UX](#laws-of-ux)).
5. **Error prevention.** A control takes only what's valid where it can: `NumberInput`'s `min` and `max`, `DatePicker`'s `min` and `max`, a select in place of free text. A destructive action is confirmed ([Errors](#errors)).
6. **Recognition rather than recall.** Choices are shown, not typed from memory, and the current value is in view: a select's trigger shows what's chosen, and a confirmation lists what it acts on.
7. **Flexibility and efficiency of use.** Defaults fit the common case, and frequent users get shortcuts: keys for what's done often, and one action for many rows at once.
8. **Aesthetic and minimalist design.** Show what the task needs and keep the rest a step away. A field few users need starts hidden. A toolbar button's text is a `QueryPaginatorToolbarLabel`, which folds away when the toolbar itself has no room, not by the screen's width, since a list in a sidebar layout or a card is narrow on a wide screen.
9. **Help users recognize, diagnose and recover from errors.** An error says in plain words what happened and what to do next, and keeps what the user entered ([Errors](#errors)).
10. **Help and documentation.** A field that needs explaining has a description under it, linked to its control. Help that appears in several places sits in the same place in each (3.2.6).

ISO 9241-110 states the same ground as seven principles: suitability for the user's tasks, self-descriptiveness, conformity with user expectations, learnability, controllability, use error robustness and user engagement. The heuristics cover the first six. User engagement asks that a component answer each action, so the user knows it took, and keep its looks out of the task's way.

### Laws of UX

- **Fitts's law**: the time to reach a target grows with its distance and shrinks with its size. The main action is the largest and sits where the task ends: a form's submit after its last field, a sheet's or a dialog's action at the end of its footer. A destructive action is kept apart from the frequent one, not beside it at the same size. A popup opens at its trigger, and a menu's items are as wide as the menu.
- **Hick's law**: the time to choose grows with the number of choices. Offer fewer at once: a long list gets a search (a `SelectInput` in the `Select`), choices fall into labeled groups, options few people need sit behind a disclosure, and the common choice is already chosen.
- **Jakob's law**: users expect a component to work like the ones they already know. Follow the APG pattern's keys, shadcn's look and the platform's habits: Enter submits a form, Escape closes, a link looks like a link, and a footer holds Cancel then the action, at the end of the row. Something new is worth learning only where nothing familiar fits.

### Choosing the control

ISO 9241-161 names the user-interface elements and when each fits. Choose the control by the choice it offers:

- A yes or no sent with a form is a `Checkbox`; one that takes effect at once is a `Switch`.
- One of a few options, all worth seeing, is a `RadioGroup`; one of many is a `Select`, with `onLoadMore` when an endpoint pages them.
- Several of a list is a `Select` with `multiple`; several values the user types is a `TokenInput`.
- A mode or a view the user switches between is a `ToggleGroup` or `Tabs`.
- An action is a `Button`; going somewhere is a `PageLink`.
- Creating or editing is a sheet; confirming is an `AlertDialog` ([§6](#6-sheets-and-dialogs)).

### Designed with its users

[ui-design.md](ui-design.md) says how a whole screen is designed and judged; read it with this section. ISO 9241-210 makes design a loop: understand who uses the component and for what, design for that, try it and change what fails. A component starts from the task it serves, not from the data it shows, and a change is tried in the running host app before it ships: with a pointer, with the keyboard alone, with a screen reader, on a narrow screen and in right-to-left.

## 11. Styling

### Theme tokens only

Colors, radii and shadows come from ui-kit's theme: `bg-primary`, `text-muted-foreground`, `border-input`, `ring-ring`, `rounded-lg`. No hex, `rgb()` or `oklch()` values, and no Tailwind palette colors (`bg-zinc-100`). A component built on tokens works in dark mode and in a custom theme without a `dark:` class of its own; check both before it ships.

The theme's variables are design tokens, written the way the Design Tokens format would hold them. A color the theme lacks is a new token, asked for in ui-kit, not a value set here:

- It is named for its role, not its value: `--destructive`, not `--red`.
- It is one of the format's types: a color, a dimension, a font family, a font weight, a duration, a cubic Bézier or a shadow.
- A token that means the same as another is an alias of it, and one that follows another is worked out from it.
- It has a value in both themes.

So an app changes the look by setting tokens, not by overriding a component's classes.

### The skin

The host app wears the ui-kit skin SPEC §13.5 names, in `data-skin` on `<html>` (or lets users choose one). A skin draws every kit's parts from the attributes they render, its `data-slot`, `data-variant` and `data-size`, so a component built from those parts wears it with no work of its own. Don't fight it: no class that redraws a part's border, shadow, radius or surface, and no hand-made button or card that the skin can't reach. Check every component in the product's skin and in `ui-sdk`, ui-kit's default, in both themes, before it ships. A look the skin lacks is asked for in ui-kit, as a token is.

### A person's picture is round

A picture of a person, a user's image or their initials in its place, is round; a picture of anything else, a product, an organization's logo or a file, is a rounded square. It's the convention users already read at a glance ([Jakob's law](#laws-of-ux)), so they tell a person from a thing before reading the name beside it. The shape comes from the part's option the skin draws, such as core `Avatar`'s `shape` (`circle` by default, `square` for an organization), never from a radius class. A part with no such option asks ui-kit for one ([The skin](#the-skin)).

### No hand-set sizes, rem not px

Height, padding and text size come from the core element being composed. A new input is an `Input` or an `InputGroup`, so it lines up with every other one. Don't set `h-*` or `text-*` on a control to make it fit.

Where a size is needed, write it in rem (Tailwind's scale, or `text-[0.8rem]`), not in px. The text-size setting changes the root font size, and a px value doesn't follow it.

### Variants through cva

Visual options are `cva` variants, not class strings joined by conditions. Name them as core does (`variant` and `size`, with `default`, `sm`, `lg`…), set them as `data-variant` and `data-size` too, as core's `Button` does, and export the variants function beside the component, so another component can take the look. Core's own variants aren't `cva`: the skin draws them, so a component takes a core part's look by rendering that part with its `variant` and `size`.

### Logical properties

Write direction-relative classes, so the layout mirrors in a right-to-left language:

| Instead of | Write |
| --- | --- |
| `pl-*`, `pr-*` | `ps-*`, `pe-*` |
| `ml-*`, `mr-*` | `ms-*`, `me-*` |
| `left-*`, `right-*` | `start-*`, `end-*` |
| `text-left`, `text-right` | `text-start`, `text-end` |
| `rounded-l-*`, `border-r` | `rounded-s-*`, `border-e` |

An icon that points in a direction (a chevron, an arrow) flips with `rtl:rotate-180`. Read the direction, when code needs it, from `use<App>Translation().dir`, or from the element itself (`getComputedStyle(element).direction`) for code that measures the page.

A side a prop names physically stays physical: a sheet's `side`, `AdaptivePanel`'s content's `side`, and a popup's `data-side=left`. Their classes and their slide keep `left` and `right`, and an app in a right-to-left language passes the other side. `start` and `end` in a prop follow the text instead.

The keys follow the text too: the arrow that points the way it reads moves forward, in a carousel, a grid or a tree.

## 12. Text and locales

No text is written into a component: not a label, a placeholder, an empty state or an `aria-label`. [ui-copy.md](ui-copy.md) says how the words themselves are written, in each language; this section says where they live.

1. Add the key to its component folder's file, `src/locales/en/<folder>.ts`, named as [Naming keys](#naming-keys) says, with a comment saying where it shows, and to the same file of every other language (`locales.test.ts` fails on a missing one). `en/index.ts` joins the files, and `en/shared.ts` holds the groups that name a value. One file per folder lets two features be built at once without meeting in one long file. The kits, being smaller, keep a file per language.
2. Read it with the package's `use<App>Translation`: `t("orders.label")`.
3. Where a caller will want different words, take a prop that defaults to the translation, as `placeholder` does on a select. A part whose content is its text takes the words as its children instead: `OrdersPageTitle` shows `t("ordersPage.title")` when given none.

The keys live in the package's own `<app>` namespace. A kit's words are changed through its props and children, never by writing keys into its namespace ([§1](#1-reuse-before-you-build)).

### Naming keys

Each component is translated on its own: changing one component's text changes no other's.

1. **Generic words are copied.** Each component that shows a generic word ("Edit", "Delete", "Cancel", "Close", "Save changes") has its own key for it. No group holds words for other components.

   | Component | Key | Text |
   |---|---|---|
   | `Orders`' delete dialog | `orders.cancel` | "Cancel" |
   | `UpdateOrder`'s button | `updateOrder.submit` | "Save changes" |
   | `OrderPage`'s action | `orderPage.edit` | "Edit" |

2. **A component that works on its own is keyed under its own name**, in camelCase. It keeps its own key even where another component renders it.

   | Component | Key |
   |---|---|
   | `Orders` | `orders.label` |
   | `CreateOrder` | `createOrder.title`, in `Orders`' sheet too |
   | `OrderPage` | `orderPage.title` |

3. **A component that depends on another is keyed under that root's name**, then its own name less the words the two share. It keeps that key wherever another component reuses it.

   | Component | Root | Key |
   |---|---|---|
   | `OrderListItem` | `Orders` | `orders.listItem.placed` |
   | `OrdersDeleteDialog` | `Orders` | `orders.deleteDialog.title` |
   | `OrderStatusBadge` | `Orders` and `OrderPage` | a copy under each: `orders.statusBadge.label`, `orderPage.statusBadge.label` |

   A component that several roots render, with no root they share, reads its root's copy: the root hands it the group (`textGroup="orders"`).

4. **Field names are under the component that shows them.** A list's names are the same in each of its layouts. These are names for the fields the `$schema` labels none of.

   | Component | Key |
   |---|---|
   | `Orders` (a list) | `orders.fields.customerId` |
   | `CreateOrder` (a form) | `createOrder.fields.notes` |
   | `OrderPage` (a details view) | `orderPage.fields.total` |

5. **Only words that name a value are shared.** These are statuses, providers and terms, and the server's error messages. Each is a group named for what it names, so changing one changes it everywhere it shows.

   | Group | Key |
   |---|---|
   | `orderStatus` | `orderStatus.pending` |
   | `paymentMethodNames` | `paymentMethodNames.card` |
   | `errors` | `errors.ORDER_NOT_FOUND` |

### Action labels

An action is named by its verb alone where what it acts on is named right beside it:

- A row's or an item's actions: a list's row menu is "Actions", and an order's row says "Cancel", not "Cancel order", since the row names the order.
- A menu opened from the thing it acts on: a column header's menu says "Hide".
- A toolbar's action on the selected rows: "Delete (3)".
- A dialog's action under a title that names its object: "Delete" under "Delete order 1042?".

Elsewhere the label names its object: a toolbar's "New order" and a sheet's "Create order", which make something nothing in view names yet, a panel's "Reset filters", and a trigger that may be rendered anywhere. The object stays, too, where the verb alone would mean something else, since a dialog's "Cancel" closes it ("Cancel order"); where two actions with the same verb sit together; and where nothing else names it.

In each language the label reuses the word that language already gives the same action beside it, such as its toolbar's or its dialog's button, rather than a new one.

### Formats

- A number, a date, a time, a list, a unit or a language's name is written by `Intl` in the language shown, never put together by hand: ui-kit's `useDateFormat` and `usePercentFormat`, `Intl.DisplayNames`, `Intl.ListFormat` for "a, b and c".
- A sentence is one key, with what changes in it as placeholders (`"Total: {{total}}"`), never pieced together from several keys, since the order of words differs between languages.
- A count is written so the words around it don't change with it (`Total: {{total}}`, `Delete ({{selected}})`). Where they must ("1 order", "2 orders"), the key takes i18next's plural forms and `count`, and each language gets every form it has.

### Room for longer text

Text grows in translation: German, Russian and French often run a third longer than English, and a short label can double. Hindi needs room above and below the line for its marks, so a line height isn't tightened to make text fit.

- Text wraps, or truncates with the whole text a hover or a focus away, in a tooltip.
- Nothing that holds text has a fixed width, and a control's label never clips.
- Try a new component in the longest of the product's languages, and in a right-to-left one.

### Direction

- The direction comes from the language shown (`use<App>Translation().dir`). A root that may be shown inside a page of the other direction takes `dir` as well.
- Text the user wrote, or that comes from the server, such as a name or a title, may run the other way. Isolate it, with `dir="auto"` on its element or `<bdi>` inline, so an Arabic name doesn't reorder the English around it.
- The layout mirrors through [Logical properties](#logical-properties).

## 13. Rendering on the server

Every component renders on the server, without a DOM, and hydrates without a mismatch.

- No `window`, `document`, `navigator` or `localStorage` at module scope or during render. Read them in an effect or an event handler.
- A file with hooks or event handlers starts with `"use client"`.
- Ids come from `useId`, not from a counter or `Math.random()`.
- Nothing rendered differs between the server and the first client render: no `Date.now()`, no `typeof window` branch in JSX. For a value only the browser knows, such as a choice kept in local storage, use `useSyncExternalStore` with a server snapshot, or read it after mounting.

## 14. React

Follow [React's own rules](https://react.dev/reference/rules) and use React 19's APIs.

- Render is pure: it reads props, state and context and returns elements. It doesn't change a prop, state, a ref or anything outside the component; that happens in an event handler or an effect. Treat state as read-only: copy it to change it (`new Map(previous).set(id, item)`, `[...tags, tag]`).
- Hooks run at the top level, in the same order each render, never after an early return. A component that renders nothing in some state and needs hooks in the other is two components: the outer returns `null`, and the inner holds the hooks.
- Keep the least state, and work out the rest during render: `open` is `openProp ?? ownOpen`, not a copy of the prop kept in step by an effect. To reset state when a prop changes, set it during render against the value last seen, or give the component a `key`.
- **Avoid `useEffect` as much as possible.** Effects are an escape hatch from the React paradigm. If no external system is involved, there shouldn't be one: work the value out during render, act in the event handler, reset state with a `key`. Name the external system before you write an effect.
- An effect keeps the component in step with something outside React: a subscription, a `ResizeObserver`. It cleans up after itself. What a press or a keystroke causes goes in its handler, not in an effect that watches for the state it set. `useLayoutEffect` is for measuring or placing something before the browser paints; everything else is `useEffect`.
- A store outside React, the browser's included, is read with `useSyncExternalStore`, not copied into state by an effect.
- **A flow with steps is a state machine,** not several `useState`s that must agree: one that waits, retries, goes offline, or whose next step depends on answers. [state-machines.md](state-machines.md) §4 says how a component runs one. A screen asks a record's machine what its state allows, and never compares the record's dates.
- An update that depends on the state before it takes the updater form, and returns the same state when nothing changed, so React skips the render: `setOrder((previous) => previous.at(-1) === id ? previous : [...])`.
- A value that doesn't show, such as a timer, a node or whether the user last typed, goes in a ref, read and written in handlers and effects.
- A list's `key` is the item's own id (`getRowId(row)`), not its index, unless the list never reorders, adds or removes in the middle.
- A component is defined at module level, never inside another component: one made in render is a new type each time, so React remounts it and its state is lost.
- Use React 19's forms: `ref` as a prop, `<Context value>` in place of `<Context.Provider>`, and `use(Context)` in place of `useContext`.
- A component renders and answers events. A custom hook does what the component works out before it renders, from its props, its context and the server's settings. Logic two components share is a hook too, not a copy in each: `useOrdersColumns` turns the root's options into the list's columns, and the root only passes them on.
- Such a hook reads the contexts it needs itself (`useAPI`, `use<App>Translation`) rather than taking them from the component. It takes the props it builds from as a `Pick` of the component's props, and its return type is built from the type it extends. The constants it uses live in its file, not the component's.
- A hook only one component calls lives beside it, in its folder, and isn't exported from the folder's `index.ts` (`orders/use-orders-columns.ts`). The component's tests cover it. A hook other components or apps call goes in `src/hooks`. Logic worth testing without React goes in `src/lib`.

## 15. Re-renders

A part renders again only when something it shows has changed. A new render of its parent isn't a reason.

- A context's value is a `useMemo` over what it holds, never an object literal made in render. React compares the value by reference, so a new object re-renders every part that reads the context even when nothing in it changed. The exception is a value that is new on each render anyway, such as one holding the root's rest props; a comment there says so.
- A function in a context's value, or passed to a memoized part, is a `useCallback`, or a `useState` setter, which is stable already.
- What a root works out for its context or its children (columns, the order of fields merged over the defaults, the form's options) is a `useMemo` over its inputs, not a new array or object each render. A chain of them is a `useMemo` per step, each over its own inputs, so a change rebuilds only the steps after it.
- A root's default children are a module-level constant (`DEFAULT_PARTS`, "A constant, so it never renders again."), not JSX written in the default parameter. React skips an element it rendered last time, so the parts render again only when the context they read changes.
- A part an app is likely to render inside a busy tree, such as a switcher in a header, is wrapped in `memo`, so it skips a render of its parent that changes none of its props. `memo` is worth it only when those props are stable, which the rules above see to. An array a caller writes in JSX is new on each render, so the memoized part takes it through ui-kit's `useShallowStable`.
- A context that changes often and has many readers is split, or read through a selector, so each reader re-renders only when the part it reads changes.
- Memoize what something compares: a context's value, a memoized part's props, an effect's dependencies. A primitive, or a value used only in the render that makes it, needs no `useMemo`.

A prop the caller passes as an object or a function is used as it arrives, not copied into a new one, so a caller that keeps it stable gets a component that doesn't re-render.

## 16. Performance

A page is good by the Core Web Vitals when, for three loads in four, its Largest Contentful Paint (LCP) is within 2.5 s, its Interaction to Next Paint (INP) within 200 ms and its Cumulative Layout Shift (CLS) under 0.1. A component rarely sets the page's numbers, but it can spoil each one.

### Showing soon (LCP)

- What the server rendered is the page until it hydrates, so it is whole: nothing the first view shows waits for an effect, a client-only branch or a lazily loaded chunk ([§13](#13-rendering-on-the-server)).
- An image has its size (`width` and `height`, or a box of a set size), so the page lays out before it arrives, and one below the first view loads lazily (`loading="lazy"`).
- Importing one component doesn't load the others. The package imports ui-kit's components from their own entry points (`…/components/core/button`, `…/components/query-paginator`), and a module does nothing at import time but define things, so a bundler drops what isn't used.

### Answering fast (INP)

- An event handler does the least it can before the next paint: an update that re-renders much goes in `startTransition`, and a value that drives heavy work is read through `useDeferredValue`.
- Work on each keystroke waits for a pause: a list's search box is `QueryPaginatorSearchInput`, which waits by itself, and any other input takes ui-kit's `useDebouncedState`.
- A long list renders only the rows in view, as `QueryPaginator`'s list layout does. Don't map a whole endpoint's rows into the page.
- The rules of [§15](#15-re-renders) keep each render small.

### Holding still (CLS)

- What loads takes its space before it arrives: skeleton rows the size of the rows, or a box of the image's or the chart's size.
- Nothing pushes content aside unasked. What appears in answer to the user's own action may, since a shift within 500 ms of an input doesn't count; what appears on its own goes in an overlay, such as a toast, or in space kept for it.
- Animate `transform` and `opacity`, which move nothing else, not `height`, `width`, `top` or `margin`.
- The host app's stylesheet keeps the page's scrollbar room with `html { scrollbar-gutter: stable; }`, so a page that scrolls sits where a short one does instead of shifting sideways as its scrollbar appears. ui-kit's dialogs lock scrolling through that same gutter, so they need nothing more.

## 17. Tests

A component's tests follow [testing.md](testing.md)'s §5: its cases beside it, its controls found by role and name and driven through ui-kit's `actAndSettle`, against the fake API, with a case in its pattern's shared suite.

Each page is tried by hand on its route in the host app before it ships ([§10](#10-usability)). When the spec has an example app, each page also has a route there, and each component's cases show in its gallery.

## 18. Before it ships

- [ ] **Reuse.** No kit already ships it, and what it takes from a kit is composed, not copied ([§1](#1-reuse-before-you-build)).
- [ ] **Structure.** It has its own folder, a page apart from its group, each component a caller can render alone in its own file, and a folder `index.ts` that exports every part ([§3](#3-where-components-live)).
- [ ] **Parts.** The root alone is the whole component, each part renders its defaults when given no children and nothing when it has nothing to show, a part outside its root throws, its parts share data through the root's context, and a part that stands alone takes its own props over its root's for itself alone ([§4](#4-component-groups), [§8](#8-composition-and-api)).
- [ ] **Primitives.** A list from an endpoint is on `QueryPaginator` in the list layout, a page on `PageLayout`, a create or an edit is a sheet on `AdaptivePanel`, and a dialog only confirms ([§2](#2-build-from-ui-kits-primitives), [§5](#5-pages), [§6](#6-sheets-and-dialogs)).
- [ ] **Links.** Every link is core `PageLink` or `PageLinkButton`, never a plain `<a>` or `render={<a />}` ([§5](#5-pages)).
- [ ] **Data.** Requests go through the endpoint's hook and key function, writes read again through the table, and the server's settings come from the client, not props ([§7](#7-data)).
- [ ] **Tests.** Its cases cover what it does, keyboard included, and it has a case in its shared suite ([§17](#17-tests)).
- [ ] **TSDoc.** On the component, and on each prop that isn't passed straight through, written to [docs-writing.md](docs-writing.md)'s §4.
- [ ] **Exports.** Every part and its `…Props` type reaches the package's entry point.
- [ ] **Example.** If the project has an example app, a page has a route there, and each component's cases show in its gallery.
- [ ] **Docs.** If the project has a docs site, a page written to [docs-site.md](docs-site.md)'s §3, with its previews.
- [ ] **Accessibility.** Tried with the keyboard alone and with a screen reader, at 200% zoom and 320 CSS pixels wide, in both themes and in right-to-left, and meets each rule of [§9](#9-web-standards-and-accessibility).
- [ ] **Usability.** It works as its users expect, shows what it's doing, confirms what can't be undone and offers no more choices at once than the task needs ([§10](#10-usability)).
- [ ] **Styling.** It looks right in the product's skin and in `ui-sdk`, a person's picture is round and any other a rounded square, its colors, radii and shadows are theme tokens, its sizes come from core or are in rem, its variants are `cva`, and its classes are logical ([§11](#11-styling)).
- [ ] **Design.** Its screens were captured, looked at and improved, and pass [ui-design.md](ui-design.md)'s §8.
- [ ] **Words.** They pass [ui-copy.md](ui-copy.md)'s §8.
- [ ] **Locales.** Its text is in every language, an action's label is its verb where its row, its menu or its dialog's title names what it acts on ([Action labels](#action-labels)), its numbers and dates go through `Intl`, and its layout holds in the longest language and in right-to-left ([§12](#12-text-and-locales)).
- [ ] **Server rendering.** It renders on the server and hydrates without a mismatch ([§13](#13-rendering-on-the-server)).
- [ ] **React.** Render is pure, `useEffect` is avoided and each effect left names the external system it syncs with, keys are ids, and what the component works out before it renders is a hook ([§14](#14-react)).
- [ ] **Re-renders.** Context values and the functions in them are memoized, and default children are constants ([§15](#15-re-renders)).
- [ ] **Performance.** Nothing shifts as it loads, its handlers stay light, and a long list renders only what's in view ([§16](#16-performance)).
- [ ] **Checks.** `bun run validate` passes.
