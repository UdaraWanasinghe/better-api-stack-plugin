import { expect, test } from "bun:test";

import type { RecordedTrial } from "./recorded-writes";
import {
  expectRecorded,
  expectSavedOnce,
  selectRecorded,
} from "./recorded-writes";

const CHANGED = { status: 409, code: "RECORD_CHANGED" };

/** A workflow, which records an action of its own and one of its command's. */
const POLICY = {
  surface: "staff",
  name: "close-order",
  activity: "order.closed",
  calls: [{ activity: "invoice.sent" }],
};

/** Sends an operation that records those actions, and answers each call with the next error. */
function trialOf(
  recorded: readonly string[],
  errors: readonly (object | null)[] = [null],
): RecordedTrial {
  const actions = ["order.created"];
  let call = 0;
  return {
    policy: POLICY,
    send: async () => {
      const error = errors[call] ?? null;
      call += 1;
      if (!error) actions.push(...recorded);
      return { error };
    },
    readActions: async () => [...actions],
  };
}

const ALL = ["order.closed", "invoice.sent"];

test("passes when an operation records its policy's actions", async () => {
  await expectRecorded(trialOf([...ALL, "invoice.sent"]));
  await expectRecorded(trialOf(["order.reopened"]), ["order.reopened"]);
});

test.each([
  ["nothing is recorded", []],
  ["a command's action is missing", ["order.closed"]],
  ["another action is recorded", [...ALL, "order.created"]],
])("fails when %s", async (_, recorded) => {
  await expect(expectRecorded(trialOf(recorded))).rejects.toThrow(
    "staff/close-order must record its policy's actions",
  );
});

test("fails when the operation is refused", async () => {
  await expect(expectRecorded(trialOf(ALL, [CHANGED]))).rejects.toThrow(
    "staff/close-order was refused.",
  );
});

test("passes when one of two calls is refused, or both find a move done", async () => {
  await expectSavedOnce(trialOf(ALL, [null, CHANGED]), CHANGED);
  await expectSavedOnce(trialOf(ALL, [CHANGED, null]), CHANGED);
  await expectSavedOnce(trialOf(ALL), null);
});

test.each([
  ["both changes are saved", trialOf(ALL), CHANGED, "one must be refused"],
  [
    "both changes are refused",
    trialOf(ALL, [CHANGED, CHANGED]),
    CHANGED,
    "one must be refused",
  ],
  [
    "a move is refused the second time",
    trialOf(ALL, [null, CHANGED]),
    null,
    "must both succeed",
  ],
  [
    "the saved one isn't recorded",
    trialOf([], [null, CHANGED]),
    CHANGED,
    "must record its policy's actions",
  ],
])(
  "of two calls at once, fails when %s",
  async (_, trial, refusal, message) => {
    await expect(expectSavedOnce(trial, refusal)).rejects.toThrow(message);
  },
);

test("selects the policies that record, and fails when there are none", () => {
  const read = { surface: "staff", name: "read-order", activity: null };
  const own = {
    surface: "staff",
    name: "edit-order",
    activity: "order.edited",
  };
  const workflow = {
    surface: "staff",
    name: "ship-order",
    activity: null,
    calls: [{ activity: "order.shipped" }],
  };

  expect(selectRecorded([read, own, workflow])).toEqual([own, workflow]);
  expect(() => selectRecorded([read])).toThrow("No policy records an action");
});
