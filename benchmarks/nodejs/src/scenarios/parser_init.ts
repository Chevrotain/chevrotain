import type { Measurements, RunOptions } from "../types.ts";
import type { Grammar } from "./output.ts";
import { checkOutput } from "./parser.ts";

export const progressSuffix = "\n";

export function validMeasurements(samples: Measurements) {
  return (
    !Array.isArray(samples) &&
    Number.isFinite(samples.coldMs) &&
    samples.coldMs > 0
  );
}

export function run(
  { Parser, lexer }: Grammar,
  options: RunOptions,
  inputPath: string,
  expected?: string,
) {
  const start = performance.now();
  const parser = new Parser();
  const coldMs = performance.now() - start;
  const { fingerprint } = checkOutput(
    parser,
    lexer,
    inputPath,
    options.parser.outputCst,
    expected,
  );
  return expected === undefined ? fingerprint : { coldMs };
}
