import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { grammars } from "@chevrotain/benchmark-grammars";

export type Grammar = ReturnType<
  (typeof grammars)[keyof typeof grammars]["createGrammar"]
>;

export function checkOutput(
  parser: InstanceType<Grammar["Parser"]>,
  lexer: Grammar["lexer"],
  inputPath: string,
  outputCst: boolean,
  expected?: string,
) {
  const { tokens, errors } = lexer.tokenize(readFileSync(inputPath, "utf8"));
  assert.deepEqual(errors, []);
  parser.input = tokens;
  const tree = parser.parse();
  assert.deepEqual(parser.errors, []);
  assert(parser.atEnd());
  if (outputCst) assert.equal(tree?.name, parser.rootRuleName);
  else assert.equal(tree, undefined);

  return {
    tokens,
    tree,
    fingerprint: fingerprintOutput({ tokens, tree }, expected),
  };
}

export type CstNode = NonNullable<ReturnType<typeof checkOutput>["tree"]>;

export function countNodes(node: CstNode): number {
  let count = 1;
  for (const children of Object.values(node.children)) {
    for (const child of children) {
      if ("children" in child) count += countNodes(child);
    }
  }
  return count;
}

export function fingerprintOutput(output: unknown, expected?: string) {
  // Runtime-specific token IDs can differ between builds.
  const normalized = JSON.stringify(output, (_, value) =>
    value?.tokenType
      ? [
          value.tokenType.name,
          value.image,
          value.startOffset,
          value.endOffset,
          value.startLine,
          value.endLine,
          value.startColumn,
          value.endColumn,
        ]
      : value,
  );
  const fingerprint = hash("sha256", normalized);
  if (expected !== undefined)
    assert.equal(fingerprint, expected, "Output changed");
  return fingerprint;
}
