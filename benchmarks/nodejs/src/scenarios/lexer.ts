import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { measure } from "../measurement.ts";
import type { RunOptions } from "../types.ts";
import {
  fingerprintOutput,
  type Grammar,
} from "@chevrotain/benchmark-common/output";

export { progressSuffix, validMeasurements } from "../measurement.ts";

export function run(
  { lexer }: Grammar,
  options: RunOptions,
  inputPath: string,
  expected?: string,
) {
  assert(options.scenario === "lexer");
  const text = readFileSync(inputPath, "utf8");
  const { tokens, errors } = lexer.tokenize(text);
  assert.deepEqual(errors, []);
  const fingerprint = fingerprintOutput(tokens, expected);
  if (expected === undefined) return fingerprint;
  return measure(() => {
    const result = lexer.tokenize(text);
    if (result.errors.length) throw Error(result.errors[0].message);
  }, options);
}
