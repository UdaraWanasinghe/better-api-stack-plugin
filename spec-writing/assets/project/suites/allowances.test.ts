import { expect, test } from "bun:test";

import { expectAllowance, selectAllowanceTakers } from "./allowances";

/** What each plan gives, where an operation needs 3. */
const LIMITS = { small: 2, exact: 3, large: 10 };

const LIMIT_REACHED = { status: 402, code: "PLAN_LIMIT_REACHED" };

/** Sends an operation that needs 3, refused where a check says. */
const tryWith =
  (isRefused: (limit: number) => boolean, error: object = LIMIT_REACHED) =>
  async (plan: keyof typeof LIMITS) => ({
    needed: 3,
    error: isRefused(LIMITS[plan]) ? (error as typeof LIMIT_REACHED) : null,
  });

test("passes when only a plan that gives too little refuses", async () => {
  await expectAllowance(
    LIMITS,
    tryWith((limit) => limit < 3),
  );
});

test.each([
  ["no plan refuses", tryWith(() => false)],
  ["the last one of a plan is refused", tryWith((limit) => limit <= 3)],
  ["the refusal is another", tryWith((limit) => limit < 3, { status: 500 })],
])("fails when %s", async (_, tryOn) => {
  await expect(expectAllowance(LIMITS, tryOn)).rejects.toThrow(
    "A plan that gives less than the operation needs refuses it with PLAN_LIMIT_REACHED",
  );
});

test("fails when no plan gives too little, or none gives enough", async () => {
  const isTooLittle = (limit: number) => limit < 3;
  const { small, ...enough } = LIMITS;

  for (const limits of [enough, { small }]) {
    await expect(
      expectAllowance(limits as typeof LIMITS, tryWith(isTooLittle)),
    ).rejects.toThrow("Every plan answered alike");
  }
});

test("selects the policies with an allowance, and fails when there are none", () => {
  const free = { surface: "staff", name: "read-order" };
  const taker = { surface: "staff", name: "invite", allowance: { amount: 1 } };

  expect(selectAllowanceTakers([free, taker])).toEqual([taker]);
  expect(() => selectAllowanceTakers([free])).toThrow(
    "No policy has an allowance",
  );
});
