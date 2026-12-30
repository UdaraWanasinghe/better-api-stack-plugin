import type { RuleTester } from "oxlint/plugins-dev";

// oxlint exports only its tester, so a rule's type is read from that.
type Rule = Exclude<Parameters<RuleTester["run"]>[1], { createOnce: unknown }>;

/** Reports a cast to `never`, for which neither linter has a rule of its own. */
const noAsNever: Rule = {
  create: (context) => ({
    TSAsExpression(node) {
      if (node.typeAnnotation.type !== "TSNeverKeyword") return;
      context.report({
        node,
        message:
          "`as never` turns off the type check. Make the type right instead.",
      });
    },
  }),
};

export default {
  meta: { name: "shared" },
  rules: { "no-as-never": noAsNever },
};
