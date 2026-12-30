import { expect } from "bun:test";

import type { OperationPolicy } from "./policies";
import { selectPolicies } from "./policies";

/** What a policy says is recorded: its own action, and those of the commands it calls. */
export type RecordingPolicy = OperationPolicy & {
  activity?: string | null | undefined;
  calls?: readonly { activity: string }[] | undefined;
};

/** An operation sent with an input that changes something. */
export type RecordedTrial = {
  policy: RecordingPolicy;
  /** Sends the operation, with the same input each time. */
  send: () => Promise<{ error: unknown }>;
  /** Reads the action of every activity entry, oldest first. */
  readActions: () => Promise<readonly string[]>;
};

/** Lists the actions an operation is to record. */
const listActions = ({ activity, calls = [] }: RecordingPolicy): string[] => [
  ...(activity ? [activity] : []),
  ...calls.map((command) => command.activity),
];

/**
 * Selects the operations that record an action.
 *
 * @param policies - every policy of the product
 * @returns The policies with an `activity`, or with commands, which record theirs.
 */
export function selectRecorded<P extends RecordingPolicy>(
  policies: readonly P[],
): P[] {
  return selectPolicies(
    policies,
    "records an action",
    (policy) => listActions(policy).length > 0,
  );
}

/** Runs calls, and lists the actions they recorded, each once: a command may run for two records. */
async function recordedBy(
  readActions: RecordedTrial["readActions"],
  run: () => Promise<void>,
): Promise<string[]> {
  const before = (await readActions()).length;
  await run();
  return [...new Set((await readActions()).slice(before))].sort();
}

/**
 * Fails unless an operation succeeds and records its actions, and no other.
 *
 * @param trial - the operation, and how to send it and read what's recorded
 * @param actions - the actions this input records; the policy's when omitted
 */
export async function expectRecorded(
  { policy, send, readActions }: RecordedTrial,
  actions: readonly string[] = listActions(policy),
): Promise<void> {
  const name = `${policy.surface}/${policy.name}`;
  const recorded = await recordedBy(readActions, async () => {
    const { error } = await send();
    expect(
      error,
      `${name} was refused. Give it a sample input that changes something.`,
    ).toBeNull();
  });
  expect(
    recorded,
    `${name} must record its policy's actions, and no other. Record what's missing, or correct the policy.`,
  ).toEqual([...actions].sort());
}

/**
 * Fails unless, of an operation sent twice at once, one call saves and
 * records, and the other is refused or finds it done.
 *
 * @param trial - the operation, and how to send it and read what's recorded
 * @param refusal - the error the later call answers with, or `null` for a move to a state, which succeeds again
 */
export async function expectSavedOnce(
  { policy, send, readActions }: RecordedTrial,
  refusal: object | null,
): Promise<void> {
  const name = `${policy.surface}/${policy.name}`;
  const recorded = await recordedBy(readActions, async () => {
    const results = await Promise.all([send(), send()]);
    expect(
      results.flatMap(({ error }) => error ?? []),
      refusal
        ? `Of two ${name} at once, one must be refused. Check the record's version in the write itself.`
        : `Two ${name} at once must both succeed. Answer a record already in that state as it is.`,
    ).toEqual(refusal ? [refusal] : []);
  });
  expect(
    recorded,
    `Two ${name} at once must record its policy's actions, and no other. Record only what was saved.`,
  ).toEqual(listActions(policy).sort());
}
