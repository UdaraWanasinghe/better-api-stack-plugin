import { expect } from "bun:test";

import type { OperationPolicy } from "./policies";
import { selectPolicies } from "./policies";

/** The error code an operation answers with when the plan has too little for it. */
const PLAN_LIMIT_REACHED = "PLAN_LIMIT_REACHED";

/** An operation sent on one plan. */
export type AllowanceTrial = {
  /** What the plan must give for it: what's used with what it takes, or the level it needs. */
  needed: number;
  /** The call's error, or `null` when it succeeded. */
  error: { status: number; code?: string | undefined } | null;
};

/**
 * Selects the operations that take some of an allowance, or need a level of one.
 *
 * @param policies - every policy of the product
 * @returns The policies with an `allowance`.
 */
export function selectAllowanceTakers<
  P extends OperationPolicy & { allowance?: unknown },
>(policies: readonly P[]): P[] {
  return selectPolicies(policies, "has an allowance", (policy) =>
    Boolean(policy.allowance),
  );
}

/**
 * Fails unless an operation is refused on each plan that gives less of its
 * allowance than it needs, and on no other.
 *
 * @param limits - what each plan gives of the operation's allowance
 * @param tryOn - sends the operation from a tenant on a plan, with its records as they were before any other plan's
 */
export async function expectAllowance<Plan extends string>(
  limits: Record<Plan, number>,
  tryOn: (plan: Plan) => Promise<AllowanceTrial>,
): Promise<void> {
  const expected: Record<string, string | null> = {};
  const answers: Record<string, string | null> = {};
  for (const plan of Object.keys(limits) as Plan[]) {
    const { needed, error } = await tryOn(plan);
    expected[plan] = needed > limits[plan] ? PLAN_LIMIT_REACHED : null;
    answers[plan] = error && (error.code ?? String(error.status));
  }

  expect(
    answers,
    `A plan that gives less than the operation needs refuses it with ${PLAN_LIMIT_REACHED}, and any other lets it through. Correct what the operation checks, or its policy's allowance.`,
  ).toEqual(expected);
  expect(
    new Set(Object.values(answers)).size,
    "Every plan answered alike, so the limit wasn't tried. Test with a plan that gives too little and one that gives enough.",
  ).toBe(2);
}
