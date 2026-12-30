import { expect, test } from "bun:test";

import type { CustomerIdsTrial } from "./customer-ids";
import { expectCustomerIds, selectCustomerIds } from "./customer-ids";

const MISSING = { status: 404, code: "NOT_FOUND" };

const INVALID = { status: 400, code: "VALIDATION_ERROR" };

const FORBIDDEN = { status: 403, code: "FORBIDDEN" };

/** The records there are, each with who has it. */
const OWNERS: Record<string, string> = {
  "order-1": "ada",
  "file-1": "ada",
  "order-2": "ben",
  "file-2": "ben",
};

type Input = Record<string, unknown>;

/** Answers a caller who names records: theirs as saved, any other as missing, and one file alone as invalid. */
function answer(caller: string, input: Input) {
  if (typeof input.fileIds === "string") return { data: null, error: INVALID };
  const isTheirs = Object.values(input)
    .flat()
    .every((id) => OWNERS[id as string] === caller);
  return isTheirs
    ? { data: { ok: true }, error: null }
    : { data: null, error: MISSING };
}

/** Sends an operation that takes an order and its files, answered as given. */
const trialOf = (answerCall: typeof answer): CustomerIdsTrial => ({
  ids: ["orderId", "fileIds"],
  ours: { orderId: "order-1", fileIds: ["file-1"] },
  theirs: { orderId: "order-2", fileIds: ["file-2"] },
  send: async (input) => answerCall("ada", input),
  sendAsAnother: async (input) => answerCall("ben", input),
  missing: MISSING,
});

test("passes when another customer's id answers as an unknown one", async () => {
  await expectCustomerIds(trialOf(answer));
});

test.each([
  [
    "anyone reaches a record by its id",
    () => ({ data: { ok: true }, error: null }),
    "Another customer must be answered as if this one's records didn't exist.",
  ],
  [
    "another customer's file is taken",
    (caller: string, { orderId }: Input) => answer(caller, { orderId }),
    "Another customer's fileIds must answer as one that doesn't exist.",
  ],
  [
    "an unknown id answers unlike another customer's",
    (caller: string, input: Input) =>
      input.orderId === "nothing"
        ? { data: null, error: FORBIDDEN }
        : answer(caller, input),
    "An unknown orderId answers unlike another customer's",
  ],
  [
    "the customer's own ids are refused",
    () => ({ data: null, error: MISSING }),
    "The customer's own ids are refused",
  ],
])("fails when %s", async (_, answerCall, message) => {
  await expect(expectCustomerIds(trialOf(answerCall))).rejects.toThrow(message);
});

test("selects the operations that take an id of a customer's, and fails when there are none", () => {
  const cancel = { surface: "customer", name: "cancel-order" };
  const list = { surface: "customer", name: "list-orders" };
  const fields: Record<string, string[]> = {
    "cancel-order": ["storeId", "id", "orderId", "fileIds", "paid", "reason"],
    "list-orders": ["storeId", "limit"],
  };
  const select = (policies: (typeof cancel)[]) =>
    selectCustomerIds(policies, ({ name }) => fields[name] ?? [], ["storeId"]);

  expect(select([list, cancel])).toEqual([
    ["cancel-order", cancel, ["id", "orderId", "fileIds"]],
  ]);
  expect(() => select([list])).toThrow("No policy takes an id of a customer's");
});
