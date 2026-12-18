export type { Options, RunOptions } from "./arguments.ts";

export interface Target {
  id: string;
  bundle: string;
}

export interface Batch {
  elapsedMs: number;
  documents: number;
}

export interface Pair {
  order: ("baseline" | "candidate")[];
  baseline: Batch[];
  candidate: Batch[];
}
