import assert from "node:assert/strict";
import { measure } from "../measurement.ts";
import type { RunOptions } from "../types.ts";
import type { Grammar } from "./output.ts";
import { checkOutput } from "./parser.ts";

export { progressSuffix, validMeasurements } from "../measurement.ts";

type CstNode = NonNullable<ReturnType<typeof checkOutput>["tree"]>;

function countNodes(node: CstNode): number {
  let count = 1;
  for (const children of Object.values(node.children)) {
    for (const child of children) {
      if ("children" in child) count += countNodes(child);
    }
  }
  return count;
}

function createCheckedTraversal(
  parser: InstanceType<Grammar["Parser"]>,
  tree: CstNode,
  defineVisitor: Grammar["defineVisitor"],
) {
  // Count nodes independently before timing so we can detect skipped visits.
  const expectedNodeCount = countNodes(tree);
  const Visitor = defineVisitor(parser);
  const visitor = new Visitor();
  visitor.validateVisitor();

  return function traverse() {
    visitor.count = 0;
    visitor.visit(tree);
    const actualNodeCount = visitor.count;
    if (actualNodeCount !== expectedNodeCount)
      throw Error(
        `Expected ${expectedNodeCount} CST node visits, got ${actualNodeCount}`,
      );
  };
}

export function run(
  { Parser, lexer, defineVisitor }: Grammar,
  options: RunOptions,
  inputPath: string,
  expected?: string,
) {
  assert(options.scenario === "visitor");
  const parser = new Parser();
  const { tree, fingerprint } = checkOutput(
    parser,
    lexer,
    inputPath,
    true,
    expected,
  );
  assert(tree);
  const traverse = createCheckedTraversal(parser, tree, defineVisitor);

  if (expected === undefined) {
    traverse();
    return fingerprint;
  }
  return measure(traverse, options);
}
