export type { Options, RunOptions } from "./arguments.ts";

export interface Target {
  id: string;
  bundle: string;
  llStar?: boolean;
}

export interface Batch {
  elapsedMs: number;
  count: number;
}

export type Measurements = { coldMs: number } | Batch[];

export interface Pair {
  order: ("baseline" | "candidate")[];
  baseline: Measurements;
  candidate: Measurements;
}
