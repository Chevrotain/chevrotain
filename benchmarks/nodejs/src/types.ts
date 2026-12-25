import type { Pair as BenchmarkPair } from "@chevrotain/benchmark-common/runner";
import type { Target as Build } from "@chevrotain/benchmark-common/targets";
export type { Options, RunOptions } from "./arguments.ts";

export interface Target extends Build {
  llStar?: boolean;
}

export interface Batch {
  elapsedMs: number;
  count: number;
}

export type Measurements = { coldMs: number } | Batch[];

export type Pair = BenchmarkPair<Measurements>;
