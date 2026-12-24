# React expert: decisions

What's already decided about the product's React code, and what's known and open. The expert never re-raises a **Settled** item as a finding. Add an item when a review settles a question, with where it's written down.

## Settled

- **React 19 only.** No `forwardRef`; refs are props. `<Context value>` and `use(Context)` (`knowledge/ui-writing.md` §14).
- **`render` is the only way to render your own element.** No `as`, no `asChild`; it's ui-kit's API, and the product passes it through (`knowledge/ui-writing.md` §8).
- **What a kit ships is rendered from the kit,** set up through its props, callbacks and parts. Behavior a kit or ui-kit owns is fixed upstream (SPEC §13.3), never wrapped or copied here (`knowledge/ui-writing.md` §1, §2).
- **The kits' data is read through their hooks,** such as organization-ui's `useOrganizationSession`, never copied under a query key of `<app>-ui`'s (`knowledge/ui-writing.md` §1).
- **Requests go through the typed client** from `useAPI()`, in a hook per endpoint family, with a key function per endpoint in `src/lib` and writes reading again through `src/lib/reads-again.ts` (`knowledge/ui-writing.md` §7).
- **What the user may do comes from `useAccess()`'s `can(operation)`,** never a rule worked out again in a component (`knowledge/ui-writing.md` §7).
- **No router in `<app>-ui`.** Links go through core `PageLink` and `useOpenPage()` (`knowledge/architecture.md`, Inside the UI package).
- **Every word comes from `use<App>Translation`,** and the direction from its `dir` (`knowledge/ui-writing.md` §12).
- **A look is the skin's,** through theme tokens and core's class names, never a React context (`knowledge/ui-writing.md` §11).

## Known and open (don't report again, check whether fixed)

Nothing yet.

## Revisit

Nothing yet.
