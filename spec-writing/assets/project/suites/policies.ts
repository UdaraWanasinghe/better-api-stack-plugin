/** What names an operation, as its policy declares it. */
export type OperationPolicy = { surface: string; name: string };

/**
 * Selects the policies a suite tries.
 *
 * @param policies - every policy of the product
 * @param need - what such a policy has, as the error's words after "No policy"
 * @param isTried - tells whether the suite tries a policy
 * @returns The policies, in their order.
 * @throws {Error} When there are none, since a suite without a case would pass.
 */
export function selectPolicies<P extends OperationPolicy>(
  policies: readonly P[],
  need: string,
  isTried: (policy: P) => boolean,
): P[] {
  const tried = policies.filter(isTried);
  if (tried.length === 0) {
    throw new Error(
      `No policy ${need}, so this suite tries nothing. Declare it in the policies that need it, or delete the suite.`,
    );
  }
  return tried;
}
