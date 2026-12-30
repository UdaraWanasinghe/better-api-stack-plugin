import { expect, test } from "bun:test";

import { expectRateLimit, selectRateLimited } from "./rate-limits";

const TOO_MANY = {
  status: 429,
  statusText: "Too Many Requests",
  message: "Too many requests. Please try again later.",
};

/** Answers a call by its number, from 1. */
function answerCalls(answer: (call: number) => object | null) {
  let call = 0;
  return async () => {
    call += 1;
    return { error: answer(call) };
  };
}

test("passes when only the call past the limit is refused", async () => {
  await expectRateLimit(
    3,
    answerCalls((call) => (call > 3 ? TOO_MANY : null)),
  );
});

test.each([
  ["the operation has no limit", () => null],
  ["the limit is lower", (call: number) => (call > 2 ? TOO_MANY : null)],
  ["the limit is higher", (call: number) => (call > 4 ? TOO_MANY : null)],
  [
    "the refusal is the operation's own",
    (call: number) =>
      call > 3 ? { ...TOO_MANY, code: "TOO_MANY_CODES" } : null,
  ],
])("fails when %s", async (_, answer) => {
  await expect(expectRateLimit(3, answerCalls(answer))).rejects.toThrow(
    "Only call 4 is past the limit of 3.",
  );
});

test("selects the policies with a limit, and fails when there are none", () => {
  const open = { surface: "public", name: "read-page" };
  const limited = { surface: "public", name: "send-code", rateLimit: "codes" };

  expect(selectRateLimited([open, limited])).toEqual([limited]);
  expect(() => selectRateLimited([open])).toThrow("No policy has a rateLimit");
});
