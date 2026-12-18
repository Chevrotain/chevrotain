import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { grammars } from "@chevrotain/benchmark-grammars";
import { measure } from "../measurement.ts";
import type { Measurements, RunOptions } from "../types.ts";

export const progressSuffix = " | Batches: ";

export function validMeasurements(samples: Measurements, options: RunOptions) {
  return (
    options.scenario === "parser" &&
    Array.isArray(samples) &&
    samples.length === options.batches &&
    samples.every(
      ({ count, elapsedMs }) =>
        Number.isInteger(count) &&
        count > 0 &&
        Number.isFinite(elapsedMs) &&
        elapsedMs >= options.batchMs,
    )
  );
}

export type Grammar = ReturnType<
  (typeof grammars)[RunOptions["grammar"]]["createGrammar"]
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

  // Compare public token content, independent of runtime-specific token IDs.
  const normalized = JSON.stringify({ tokens, tree }, (_, value) =>
    value?.tokenType
      ? [value.tokenType.name, value.image, value.startOffset, value.endOffset]
      : value,
  );
  const fingerprint = hash("sha256", normalized);
  if (expected !== undefined)
    assert.equal(fingerprint, expected, "Parser output changed");
  return { tokens, fingerprint };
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
    options.outputCst,
    expected,
  );
  if (expected === undefined) return fingerprint;
  return measure(() => {
    parser.input = tokens;
    parser.parse();
    if (parser.errors.length) throw Error(parser.errors[0].message);
  }, options);
}
