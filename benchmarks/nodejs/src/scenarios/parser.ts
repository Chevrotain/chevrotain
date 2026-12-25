import assert from "node:assert/strict";
import { checkOutput, type Grammar } from "@chevrotain/benchmark-common/output";
import { measure } from "../measurement.ts";
import type { RunOptions } from "../types.ts";

export { progressSuffix, validMeasurements } from "../measurement.ts";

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
