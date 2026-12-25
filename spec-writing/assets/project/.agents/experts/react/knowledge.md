# React expert: knowledge

What the React expert knows. Part 1 is React itself, part 2 is how the product is built on it, part 3 is the checklist a review walks. Written against React 19.3, the version the UI kits install, on 2026-11-24. When the root `catalog` moves React to a version this file doesn't describe, update it and the date.

## 1. React, as the docs write it

### Rules of React

- **Components and hooks are pure.** Same props, state and context give the same JSX. Render never writes anything that outlives it: no module variables, no store writes, no `ref.current = ...`, no subscriptions. Writing to a value created in this same render is fine (local mutation).
- **Props, state and hook return values are immutable.** Never mutate them, and never mutate a value after passing it to JSX or a hook.
- **Refs are not read or written during render**, except lazy init (`if (ref.current === null) ref.current = ...`).
- **Hooks are called at the top level of a component or custom hook**, unconditionally and in the same order. Never in loops, conditions, after an early return, in event handlers or in class components. `use()` is the one exception: it can be called conditionally.
- **React calls components; you don't.** Never call a component as a function. Never pass hooks around as values.
- **Side effects run in effects or event handlers**, never in render.

### Strict Mode (development)

- Renders every component twice, and calls `useState`, `useMemo` and `useReducer` initializers twice, keeping one result and throwing the other away. Anything an initializer creates must be garbage, never registered anywhere.
- Mounts, unmounts and remounts every effect once (setup, cleanup, setup). An effect whose cleanup doesn't undo its setup shows up here.
- React 19: also runs ref callbacks twice on mount (attach, cleanup, attach).
- What survives the double render must be identical. Ids from `useId` are stable across it.

### Concurrent rendering

- A render can be interrupted, thrown away or replayed. Transitions (`startTransition`, `useTransition`) render in the background and React keeps showing the old UI until the new one is ready. `startTransition` takes async functions since 19 (Actions).
- `useDeferredValue(value, initialValue?)` renders twice: first with the old value, then in the background with the new one.
- **Tearing**: two components reading the same external store in one render see different values. `useSyncExternalStore` prevents it, at the cost of making store updates synchronous (they can't join a transition).
- A render React throws away runs no effects and no cleanup. Anything created during it must be safe to drop.
- **Suspense** hides an already-shown tree with `display: none` and keeps its state; its layout effects clean up while hidden and run again when shown. Passive effects keep running. A tree that suspends before it ever commits never mounts.
- **`<Activity mode="hidden">`** (19.2): keeps the tree's state and DOM, hides it, cleans up all its effects (layout and passive) and renders it at low priority. When shown again, effects set up again. A component can't tell hidden from removed from inside: both run the same cleanup. Code that destroys state in cleanup loses it under Activity.

### Effects

- **Avoid `useEffect` as much as possible.** Effects are an escape hatch from the React paradigm: they let you step outside React and keep a component in step with an external system, such as the DOM, a browser API, a timer, a subscription or a widget that isn't React's. If no external system is involved, there shouldn't be an effect.
- Before writing or passing one, name its external system. When you can't, use what fits instead ([You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)):
  - a value worked out from props or state: work it out during render, with `useMemo` only when it's slow;
  - something a press, a keystroke or a submit causes: its event handler;
  - state to reset when a prop changes: a `key`;
  - state that follows other state: one update in the handler, never a chain of effects;
  - telling a parent about a change: call its callback in the same handler;
  - a store outside React: `useSyncExternalStore`;
  - data from the server: the app's query library or the framework's loader.
- `useLayoutEffect` runs before paint; use it to measure or to sync something the user would otherwise see a frame of. React 19 no longer warns about it on the server.
- `useEffectEvent` (19.2) reads the latest props and state from inside an effect without making them dependencies.
- Order (checked on 19.2.3): setup runs children first, layout effects before passive ones; when a tree unmounts, cleanup runs parent first. Mount: `L+child L+parent E+child E+parent`. Unmount: `L-parent L-child E-parent E-child`. So a root's effects see its parts already set up, and its cleanup runs while they're still there.

### React 19 APIs a library meets

- `ref` is a regular prop on function components. `forwardRef` isn't needed and is on its way out. Ref callbacks can return a cleanup function, which React calls instead of calling the ref with `null`.
- `<Context value={...}>` renders a provider; `Context.Provider` still works.
- `use(promise)` and `use(context)`.
- Forms: `<form action={fn}>`, `useActionState(action, initial)`, `useFormStatus()` from `react-dom`, `useOptimistic`. After a successful action React resets the form's uncontrolled fields (`requestFormReset`), so a custom control must take part in form reset (a native input with a `defaultValue`, or listening for `reset`).
- `useId` gives a stable id across server and client; valid in CSS selectors. Never build ids from counters or `Math.random`.

### Server rendering and hydration

- A module with hooks, context, state or event handlers needs `"use client"` to be imported from a Server Component. A module that only builds elements doesn't.
- Props crossing from server to client must be serializable: no functions except Server Actions, no class instances.
- Hydration must produce the same HTML as the server. Mismatches come from `typeof window`, `Date.now()`, locale formatting (`Intl` defaults to the machine's locale and time zone), random ids and reading the DOM during render. `suppressHydrationWarning` is for one level of text, like timestamps, not a fix.

### Component API conventions React developers expect

- **Controlled and uncontrolled**: `value` + `onValueChange` for controlled, `defaultValue` for uncontrolled, same for `open`/`defaultOpen`, `checked`/`defaultChecked`. Switching between the two after mount warns in React's own inputs. A controlled component whose parent ignores the change keeps showing the parent's value.
- **Events**: `onX` props, called with the value first. Handlers the user passes compose with the library's: the user's runs first and `event.preventDefault()` skips the library's.
- **Rendering your own element**: the user's element gets the merged props, the ref and the handlers.
- **Refs**: every component that renders a DOM element takes `ref` and gives the element.
- **Generics**: `<Select<string>>` or inferred from `value`, `defaultValue` or `onValueChange`. Generic components need no `forwardRef` cast in 19.
- **Types**: `React.ComponentProps<"button">` for native props, `ComponentPropsWithRef` when the ref matters.

### React Compiler (1.0)

- An app that installs `<app>-ui` may run it, and the host app may turn it on. It memoizes automatically when code follows the Rules of React, and bails out (skips a component, silently in production) on: reading or writing refs in render, mutating props or hook results, hooks called conditionally or in loops, `this` inside a component or hook, dynamic hook names.
- Code the compiler compiles can no longer depend on a value being recreated every render. A component that relies on identity changing (or not changing) per render can break under it.

### Common mistakes to flag

- State derived from props copied into state in an effect.
- An object or function created in render passed as a dependency, so the effect runs every render.
- Context values recreated every render, re-rendering every consumer.
- `key={index}` on lists that reorder.
- Reading `ref.current` in render to decide what to render.
- Effects without cleanup for subscriptions, timers or listeners.
- An effect with no external system to name: `useEffect` used where a value worked out in render, an event handler, a `key` or `useSyncExternalStore` belongs.

## 2. How the product is built on React

`knowledge/ui-writing.md` holds the rules in full; this is what a React review leans on.

- **Levels.** ui-kit's core, built on ui-sdk, is the atoms, and the only code that imports ui-sdk. The kits (auth-ui, admin-ui, organization-ui, activity-ui, vault-ui, billing-ui) are built from it, and `<app>-ui`'s component groups and pages are built from both. A component composes only the levels below its own.
- **Providers.** `APIClientProvider`, then each kit's provider (`AuthProvider`, `OrganizationProvider`, and the others the product uses), then `<App>Provider`, all over one query client. The host app renders them.
- **Component groups.** A root, `<Name>`, holds the data and shares it through its context; each part, `<Name><Part>`, reads it, renders its defaults when given no children, and throws outside its root. A list's root is ui-kit's `QueryPaginator`, which holds the query, search, filters, sorting, page and selection; parts read them with `useQueryPaginatorData` and `useQueryPaginatorItem`. A create or update is a sheet on `AdaptivePanel`, and a dialog only confirms.
- **Data.** TanStack Query through the typed client from `useAPI()`: a hook per endpoint family in `src/hooks`, a key function per endpoint in `src/lib`, and one table, `src/lib/reads-again.ts`, naming what each write makes stale. The server's settings come from the client (`$options`, `$schema`), never from props.
- **Hooks.** What a component works out before it renders is a custom hook, beside its one caller or in `src/hooks`; logic worth testing without React is in `src/lib`.
- **Re-renders.** Context values are a `useMemo`, their functions a `useCallback`, a root's default children a module-level constant, and a part likely to sit in a busy tree is `memo`, with array props through ui-kit's `useShallowStable` (`knowledge/ui-writing.md` §15).
- **Server rendering.** Every component renders on the server and hydrates without a mismatch; `"use client"` starts every module with hooks, context or handlers (`knowledge/ui-writing.md` §13). The host app's framework, in SPEC §9, renders the pages.
- **Tests.** A component's cases run in happy-dom, find controls by role and name, and fire every interaction through ui-kit's `actAndSettle`, against the fake API in `src/test/` (`knowledge/testing.md` §5).

## 3. Review checklist

Walk the scope against each line. Prove anything you flag, as `expert.md`'s Proof says.

1. Purity: does anything in render write to a store, a module variable or a ref? Run the change under `<StrictMode>`.
2. Throwaway renders: does an initializer or a render register, subscribe or attach anything?
3. Transitions: does a value changed in a transition show early, or tear between parts?
4. Suspense and Activity: does hiding and showing keep state and let go of outside work?
5. Effects: avoided as much as possible. Each one left names the external system it syncs with, or it's a finding; cleanup undoes setup; no effect copies props into state; layout effect only when the user would see a frame.
6. SSR: same HTML on server and client, no `window` in render, locale- and time-zone-independent text, `useId` ids.
7. API: controlled and uncontrolled both work; handlers compose and can cancel; `ref` and `render` reach the element; types infer the value.
8. Re-renders: context values and the functions in them are stable, default children are constants, and nothing renders again when what it shows didn't change.
9. Data: requests go through the endpoint's hook and key function, writes read again through the table, and no query copies a kit's data.
10. Compiler: no new bailout in user-facing code without a reason.
11. Upstream: is the product redoing, or working around, what a kit or ui-kit already does?
12. Performance: what renders, runs, loads or is requested more than before, measured, and within `knowledge/ui-writing.md` §15 and §16.
13. Docs and examples (`docs-examples`, `examples`) teach the idiomatic way: no effects to sync state, `render` for custom elements.
