# State machines

How business logic with steps is written: as a state machine, in XState 5, with a drawing made from its code. Read it before adding or changing anything that has states: a record's lifecycle, or a flow that waits, retries or goes offline. The examples use a product named `shop`, with an `Order` record.

**Why.** A machine puts in one place what is allowed when, by name, so a state nobody thought of has nowhere to hide. The user reviews the business logic from its drawing, without reading code.

## Contents
1. [What gets a machine](#1-what-gets-a-machine)
2. [A record's machine](#2-a-records-machine)
3. [Asking it](#3-asking-it)
4. [A flow that runs](#4-a-flow-that-runs)
5. [The drawing and the page](#5-the-drawing-and-the-page)
6. [Tests](#6-tests)
7. [What a machine doesn't prevent](#7-what-a-machine-doesnt-prevent)
8. [Before it ships](#8-before-it-ships)

## 1. What gets a machine

| The logic | Write it as |
| --- | --- |
| A record that moves through steps: an order, an invitation, a payment | A machine in the plugin's `domain/<resource>-machine.ts` ([§2](#2-a-records-machine)). It decides, and never runs |
| A flow that goes on by itself: a queue that sends and retries, an upload, a wizard whose steps depend on answers | A machine in the UI package's `src/lib/<flow>-machine.ts`, which a component runs ([§4](#4-a-flow-that-runs)) |
| Several records with the same life, as SPEC §5.0's entries have | One machine they share. A type with steps of its own gets its own |
| A calculation, a format, an order of things | A plain function |
| Who may do something | The policies. The machine is asked once they've said yes |
| Something open or closed, chosen or not | `useState`. One boolean isn't a lifecycle |
| A request's loading and error | The query or the mutation, which holds them already |

Two signs that a machine is missing: two booleans or dates that must agree (`isSending` and `hasFailed`), and an `if` on a record's dates outside `domain/`.

**Don't write a second kind of machine beside it:** no table of allowed steps, no `switch` over a status, no reducer that acts as one.

## 2. A record's machine

A state lists every event that can be asked of the record there, each with its rules, tried from the top:
- a rule that **refuses** carries the error code in its `meta` and has no `target`, so nothing moves. XState alone says only that an event isn't allowed, and the user needs to know why;
- the **last rule** lets it through: `{ target: "placed" }` moves the record, `{}` allows something that doesn't move it.

```ts
import type { SnapshotFrom } from "xstate";
import { assertEvent, setup } from "xstate";

/** What can be asked of an order, by its operation's name, with what its rules can't read from the order. */
export type OrderEvent =
  | { type: "update-order" }
  | { type: "place-order"; soldOut: readonly string[] }
  | { type: "ship-order"; isPaid: boolean }
  | { type: "cancel-order" };

/** What the machine answers: go on, it was done already, or why not. */
export type OrderAnswer =
  | { is: "allowed" }
  | { is: "done-already" }
  | { is: "refused"; code: "INVALID_STATE" | "ITEMS_SOLD_OUT" | "ORDER_UNPAID" };

const DONE_ALREADY = { meta: { is: "done-already" } } as const;

/** Builds the rule that refuses something, which moves nothing. */
const refuse = <const Code extends Extract<OrderAnswer, { is: "refused" }>["code"]>(
  code: Code,
) => ({ meta: { is: "refused", code } }) as const;

const NOT_NOW = refuse("INVALID_STATE");

/** An order's whole life. */
export const orderMachine = setup({
  types: {
    events: {} as OrderEvent,
    transitionMeta: {} as Exclude<OrderAnswer, { is: "allowed" }>,
  },
  guards: {
    "an item is sold out": ({ event }) => {
      assertEvent(event, "place-order");
      return event.soldOut.length > 0;
    },
    "it isn't paid": ({ event }) => {
      assertEvent(event, "ship-order");
      return !event.isPaid;
    },
  },
}).createMachine({
  id: "order",
  initial: "draft",
  states: {
    draft: {
      on: {
        "update-order": {},
        "place-order": [
          { guard: "an item is sold out", ...refuse("ITEMS_SOLD_OUT") },
          { target: "placed" },
        ],
        "ship-order": NOT_NOW,
        "cancel-order": { target: "canceled" },
      },
    },
    placed: {
      on: {
        "update-order": NOT_NOW,
        "place-order": DONE_ALREADY,
        "ship-order": [
          { guard: "it isn't paid", ...refuse("ORDER_UNPAID") },
          { target: "shipped" },
        ],
        "cancel-order": { target: "canceled" },
      },
    },
    shipped: {
      type: "final",
      on: { "ship-order": DONE_ALREADY, "*": NOT_NOW },
    },
    canceled: {
      type: "final",
      on: { "cancel-order": DONE_ALREADY, "*": NOT_NOW },
    },
  },
});

/** What an order's row says of its state. */
export type OrderRow = {
  placedAt?: Date | null | undefined;
  shippedAt?: Date | null | undefined;
  canceledAt?: Date | null | undefined;
};

/** Where an order is in its life. */
export type OrderState = SnapshotFrom<typeof orderMachine>;

/**
 * Reads which state an order is in. This is the only place that works it out.
 *
 * @param row - the order
 * @returns The state, which `matches` a name.
 */
export function readOrderState(row: OrderRow): OrderState {
  const value = row.canceledAt
    ? "canceled"
    : row.shippedAt
      ? "shipped"
      : row.placedAt
        ? "placed"
        : "draft";
  return orderMachine.resolveState({ value });
}

/**
 * Asks whether something may be done to an order.
 *
 * @param state - the order's state
 * @param event - what's asked, with what its rules need to know
 * @returns The answer; a refusal says why.
 */
export function askOrder(state: OrderState, event: OrderEvent): OrderAnswer {
  const [rule] = orderMachine.getTransitionData(state, event);
  if (!rule) throw new TypeError(`An order has no rule for ${event.type}.`);
  return rule.meta ?? { is: "allowed" };
}
```

- **An event is an operation,** by its name in the policies. It brings the facts its rules need and the record doesn't hold (`isPaid`), worked out by the caller. A guard reads the event and the context, never the database or a clock: pass `now` with the event.
- **Every state answers every event.** `"*"` covers the rest in a state that has ended. `ask…` throws when a rule is missing, so the test finds it.
- **The same step twice is `DONE_ALREADY`:** it succeeds without a write.
- **A guard is named after what's wrong,** in plain words, since the drawing prints it: "ship order, unless it isn't paid". The order of the rules is the order the user is refused in.
- **Two things at once are parallel states** (`type: "parallel"`), such as an order's payment and its delivery when neither waits for the other. Never one state per pair.
- **The state is read from the row,** by `read<Resource>State` alone. Work it out from dates and facts that are stored anyway, or store the state in one column when the dates can't tell it. Never both: two truths drift apart. A row that can't exist throws rather than being guessed at.
- **Nothing runs on the server.** No actor, no `invoke`, no `after`: the database holds the state between requests. What happens later, such as an expiry, is a date the state is read from, or an operation the scheduled sweep calls.

## 3. Asking it

The operations and the screens ask the same machine, and nothing else decides from a record's dates or status:

```ts
/**
 * Refuses a step an order's state doesn't allow.
 *
 * @returns true if it was done already and there's nothing to write; false otherwise.
 * @throws {APIError} When the state refuses it, with the reason's code.
 */
export function requireOrderStep(order: OrderRow, event: OrderEvent): boolean {
  const answer = askOrder(readOrderState(order), event);
  if (answer.is === "refused") {
    throw APIError.from("CONFLICT", SHOP_ERROR_CODES[answer.code]);
  }
  return answer.is === "done-already";
}
```

- **On the server,** the row is read in the operation's own transaction, and the write holds only for the `version` that was read, or the row is locked. Otherwise two people can both be allowed ([§7](#7-what-a-machine-doesnt-prevent)).
- **On a screen,** `readOrderState(order).matches("placed")` chooses what's shown, and `askOrder` whether a button is there or why it's off. Whether this member may do it at all is still `can(operation)`.
- **The adapter writes what the step means,** such as `shippedAt`. The machine never writes.

## 4. A flow that runs

In the UI, a machine can also do things: call the server, wait and try again.

```ts
import { assign, fromPromise, setup } from "xstate";

/** How often a file is sent again by itself before its user is asked. */
const MOST_RETRIES = 3;

/** One file on its way to the server. */
export const uploadMachine = setup({
  types: {
    context: {} as { file: File; retries: number },
    events: {} as { type: "send" } | { type: "retry" } | { type: "cancel" },
    input: {} as { file: File },
  },
  actors: {
    sendFile: fromPromise<void, File>(() =>
      Promise.reject(new Error("Provide sendFile.")),
    ),
  },
  delays: {
    "a pause": ({ context }) => 1000 * 2 ** context.retries,
  },
  guards: {
    "it was tried too often": ({ context }) => context.retries >= MOST_RETRIES,
  },
}).createMachine({
  id: "upload",
  context: ({ input }) => ({ file: input.file, retries: 0 }),
  initial: "chosen",
  states: {
    chosen: { on: { send: { target: "sending" } } },
    sending: {
      invoke: {
        id: "sendFile",
        src: "sendFile",
        input: ({ context }) => context.file,
        onDone: { target: "sent" },
        onError: [
          { guard: "it was tried too often", target: "failed" },
          { target: "waiting" },
        ],
      },
      on: { cancel: { target: "canceled" } },
    },
    waiting: {
      after: {
        "a pause": {
          target: "sending",
          actions: assign({ retries: ({ context }) => context.retries + 1 }),
        },
      },
      on: { retry: { target: "sending" }, cancel: { target: "canceled" } },
    },
    failed: {
      on: {
        retry: { target: "sending", actions: assign({ retries: 0 }) },
        cancel: { target: "canceled" },
      },
    },
    sent: { type: "final" },
    canceled: { type: "final" },
  },
});
```

The component provides what the machine can't know, and runs it with `@xstate/react`:

```tsx
const [state, send] = useMachine(
  uploadMachine.provide({
    actors: {
      sendFile: fromPromise<void, File>(({ input }) => uploadFile(input)),
    },
  }),
  { input: { file } },
);

if (state.matches("failed")) {
  return <Button onClick={() => send({ type: "retry" })}>{t("upload.retry")}</Button>;
}
```

- **Name everything** in `setup()`: `actors`, `delays`, `guards`, and an `id` for each `invoke`. The drawing shows the names, and a test replaces the actors by them.
- **It starts on an event,** what a person did, not when the component appears: in development, React's Strict Mode starts every component twice. A request that may be sent again carries a `requestId`, so the server does it once.
- **No effect of your own.** `useMachine` starts and stops the actor. What a press causes is an event sent from its handler, and the browser going offline an actor (`fromCallback`), not a `useEffect` that sends events.
- **Its context holds only what the states need.** What the server knows stays in the query cache.
- **What must outlive the page,** such as a queue of unsent entries, is stored as its data and read back into a state, as a row is.

## 5. The drawing and the page

`bun run draw-machines` (`scripts/draw-machines.ts`) writes each machine's drawing twice, from its `<name>-machine.ts`, which exports one machine: to `packages/<package>/docs/<name>.mmd`, for tools that read the file, and into the machine's page, as its first `mermaid` block, which editors and GitHub draw. Markdown can't include a `.mmd` file, and a picture of it would go out of date unnoticed, so the page holds neither a link alone nor a PNG. `bun run validate` runs it with `--check`, and fails when either is out of date. Never edit a drawing. The order above gives:

```mermaid
stateDiagram-v2
  state "draft" as draft
  state "placed" as placed
  state "shipped" as shipped
  shipped --> [*]
  state "canceled" as canceled
  canceled --> [*]
  [*] --> draft
  draft --> placed: place order<br/>[unless an item is sold out]
  draft --> canceled: cancel order
  placed --> shipped: ship order<br/>[unless it isn't paid]
  placed --> canceled: cancel order
```

Each machine has a page, `docs/state-machines/<name>.md`, two pages at most, written for the user, who may not read code:
1. the drawing, in the `mermaid` block the script writes, with a link to the `.mmd`;
2. a table of the states: what can be done in each, and what can't and why;
3. how a rule is changed;
4. what this machine doesn't prevent.

**The user reviews the drawing** of each new machine, and of each one whose rules a round changes. Hand it over as a picture, and look at it yourself first: an arrow that seems to leave the wrong box misleads whoever reviews it. Render it with any Mermaid renderer on this computer, kept out of the repository's dependencies.

## 6. Tests

A record's machine is tested beside its file. Two tests cover every pair, over a row in each state (`ROWS`) and each event with nothing in its way and what its operation writes (`EVENTS`):

```ts
test("every state is reached, by a row and by the events", () => {
  const events = Object.values(EVENTS).map(({ event }) => event);
  const reached = getShortestPaths(orderMachine, { events }).map(
    ({ state }) => state.value,
  );
  expect(new Set(reached)).toEqual(
    new Set(ROWS.map((row) => readOrderState(row).value)),
  );
});

test("every event in every state has an answer, and moves to what its operation writes", () => {
  for (const row of ROWS) {
    for (const { event, writes } of Object.values(EVENTS)) {
      const state = readOrderState(row);
      // It throws where the state has no rule for the event.
      const isAllowed = askOrder(state, event).is === "allowed";
      const [next] = transition(orderMachine, state, event);
      const written = readOrderState(isAllowed ? { ...row, ...writes } : row);
      expect([event.type, next.value]).toEqual([event.type, written.value]);
    }
  }
});
```

- **Type `EVENTS` by the event's type,** `{ [Type in OrderEvent["type"]]: … }`, so a new event without its entry doesn't compile.
- **Then one test per refusal,** by its name: the event with that one thing wrong, and the code it's answered with. The tests above pass when a rule lets too much through, since they only try events with nothing in the way.
- **The generated suites still run:** the lifecycle matrix (SPEC §9.5) asks through the operations, so an operation that forgets to ask fails there.
- **A guard that names a state,** with `stateIn(…)`, isn't checked by the compiler. A test holds that every state named that way exists.
- **A flow** is tested with `createActor`, its actors replaced through `.provide()`, and a `SimulatedClock`, so no test waits.
- **Two people at once** is a test of its own, on the real database, for each step that moves money, stock or anything else that must happen once.

## 7. What a machine doesn't prevent

Say this in its page too, so nobody relies on it for these:

| Mistake | What prevents it |
| --- | --- |
| A rule that's written wrong or forgotten | The user's review of the drawing, and a test per refusal |
| Two people at once, each allowed | The transaction, with the `version` or a lock |
| A number that can't be right | The validator and the field's limits |
| An operation or a screen that doesn't ask | The lifecycle matrix, and the review: search for the record's dates outside `domain/` |
| Someone who may not do it | The policies |

## 8. Before it ships

- [ ] **It's a machine** where [§1](#1-what-gets-a-machine) says so, and no table, `switch` or pair of booleans decides the same beside it.
- [ ] **Every state answers every event,** each refusal with its code, and the guards' names read as plain sentences in the drawing.
- [ ] **One reader, one place to ask.** `rg` finds no other code that works the state out from the record's dates or status.
- [ ] **Asked in the transaction** that writes, against the `version` that was read or under a lock.
- [ ] **Tested:** every state with every event, each refusal, and two at once where it must happen once.
- [ ] **Drawn and looked at.** `bun run draw-machines --check` passes, the page is up to date, and the hand-over shows the user the picture.
