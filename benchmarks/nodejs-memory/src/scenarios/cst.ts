import assert from "node:assert/strict";
import {
  checkOutput,
  countNodes,
  type Grammar,
} from "@chevrotain/benchmark-common/output";
import type { RunOptions } from "../arguments.ts";
import { measureRetainedHeap } from "../measurement.ts";

// Warm up before the baseline GC to reduce noise from lazy initialization and JIT compilation.
const WARMUP_ITERATIONS = 5;

export interface Sample {
  bytes: number;
  nodes: number;
}

export const progressSuffix = "\n";

export function validMeasurements({ bytes, nodes }: Sample) {
  return (
    Number.isSafeInteger(bytes) &&
    bytes > 0 &&
    Number.isSafeInteger(nodes) &&
    nodes > 0
  );
}

export function run(
  { Parser, lexer }: Grammar,
  options: RunOptions,
  inputPath: string,
  expected?: string,
) {
  const parser = new Parser();
  const { tokens, tree, fingerprint } = checkOutput(
    parser,
    lexer,
    inputPath,
    true,
    expected,
  );
  if (expected === undefined) return fingerprint;
  assert(tree);

  function parse() {
    parser.input = tokens;
    const result = parser.parse();
    assert(result && parser.atEnd() && parser.errors.length === 0);
    return result;
  }

  for (let i = 0; i < WARMUP_ITERATIONS; i++) parse();
  const { retained, bytes } = measureRetainedHeap(parse, options.iterations);
  // Keep the reference tree alive across both heap readings.
  const nodes = countNodes(tree);
  for (const root of retained) assert.equal(countNodes(root), nodes);
  return { bytes, nodes };
}
