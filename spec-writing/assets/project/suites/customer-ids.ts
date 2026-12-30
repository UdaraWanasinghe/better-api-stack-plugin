import { expect } from "bun:test";

import type { OperationPolicy } from "./policies";
import { selectPolicies } from "./policies";

type Input = Record<string, unknown>;

type Result = { data: unknown; error: unknown };

/** An operation sent by a customer, with their own ids and with others. */
export type CustomerIdsTrial = {
  /** The input's fields that name something of the customer's. */
  ids: readonly string[];
  /** An input that names the customer's own. */
  ours: Input;
  /** An input that names another customer's. */
  theirs: Input;
  /** Sends the operation as the customer. */
  send: (input: Input) => Promise<Result>;
  /** Sends the operation as another customer. */
  sendAsAnother: (input: Input) => Promise<Result>;
  /** The error a record that doesn't exist answers with. */
  missing: unknown;
};

/**
 * Selects the operations whose input takes ids of a customer's own records.
 *
 * @param policies - the policies of the customers' surface
 * @param listFields - lists the fields an operation's validator takes
 * @param notOwned - the id fields that name nothing of a customer's, such as a tenant's
 * @returns Each operation's name, its policy and those fields.
 */
export function selectCustomerIds<P extends OperationPolicy>(
  policies: readonly P[],
  listFields: (policy: P) => readonly string[],
  notOwned: readonly string[],
): [name: string, policy: P, ids: string[]][] {
  const listIds = (policy: P) =>
    listFields(policy).filter(
      (field) => /(^id|Ids?)$/.test(field) && !notOwned.includes(field),
    );
  return selectPolicies(
    policies,
    "takes an id of a customer's",
    (policy) => listIds(policy).length > 0,
  ).map((policy) => [policy.name, policy, listIds(policy)]);
}

/**
 * Fails unless another customer's id is answered exactly as one that doesn't
 * exist, so an answer never tells that a record is there.
 *
 * @param trial - the operation's inputs, and who sends them
 */
export async function expectCustomerIds(
  trial: CustomerIdsTrial,
): Promise<void> {
  const { ids, ours, theirs, send, sendAsAnother, missing } = trial;
  expect(
    (await sendAsAnother(ours)).error,
    "Another customer must be answered as if this one's records didn't exist. Find each record among the caller's own.",
  ).toEqual(missing);
  for (const id of ids) {
    const unknown = Array.isArray(ours[id]) ? ["nothing"] : "nothing";
    const swapped = await send({ ...ours, [id]: theirs[id] });
    const invented = await send({ ...ours, [id]: unknown });
    expect(
      swapped,
      `Another customer's ${id} must answer as one that doesn't exist. Find the record among the caller's own.`,
    ).toEqual({ data: null, error: missing });
    expect(
      invented,
      `An unknown ${id} answers unlike another customer's, which tells that theirs exists. Answer both alike.`,
    ).toEqual(swapped);
  }
  expect(
    (await send(ours)).error,
    "The customer's own ids are refused, so the refusals above prove nothing. Correct the sample input.",
  ).toBeNull();
}
