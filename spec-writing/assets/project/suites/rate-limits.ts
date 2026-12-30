import { expect } from "bun:test";

import type { OperationPolicy } from "./policies";
import { selectPolicies } from "./policies";

/** What better-api's rate limiter answers. An operation's own refusal, such as of too many codes, has a code. */
const TOO_MANY_REQUESTS = {
  status: 429,
  statusText: "Too Many Requests",
  message: "Too many requests. Please try again later.",
};

/**
 * Selects the operations that count against a rate limit.
 *
 * @param policies - every policy of the product
 * @returns The policies with a `rateLimit`.
 */
export function selectRateLimited<
  P extends OperationPolicy & { rateLimit?: unknown },
>(policies: readonly P[]): P[] {
  return selectPolicies(policies, "has a rateLimit", (policy) =>
    Boolean(policy.rateLimit),
  );
}

/**
 * Fails unless an operation is refused past its rate limit, and not before.
 *
 * @param max - how many calls the limit answers in its window
 * @param send - sends the operation, always from the same address, which has sent nothing before
 */
export async function expectRateLimit(
  max: number,
  send: () => Promise<{ error: unknown }>,
): Promise<void> {
  const refusedCalls: number[] = [];
  for (let call = 1; call <= max + 1; call += 1) {
    const { error } = await send();
    if (Bun.deepEquals(error, TOO_MANY_REQUESTS)) refusedCalls.push(call);
  }
  expect(
    refusedCalls,
    `Only call ${max + 1} is past the limit of ${max}. Give the operation's path the limit its policy names, and no other.`,
  ).toEqual([max + 1]);
}
