import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { measure } from "../measurement.ts";
import type { RunOptions } from "../types.ts";
import { fingerprintOutput, type Grammar } from "./output.ts";

export { progressSuffix, validMeasurements } from "../measurement.ts";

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

export function run(
  { Parser, lexer }: Grammar,
  options: RunOptions,
  inputPath: string,
  expected?: string,
) {
  assert(options.scenario === "parser");
  const parser = new Parser();
  const { tokens, fingerprint } = checkOutput(
    parser,
    lexer,
    inputPath,
    options.parser.outputCst,
    expected,
  );
  if (expected === undefined) return fingerprint;
  return measure(() => {
    parser.input = tokens;
    parser.parse();
    if (parser.errors.length) throw Error(parser.errors[0].message);
  }, options);
}
