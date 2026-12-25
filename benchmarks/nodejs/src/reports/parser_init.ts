import assert from "node:assert/strict";
import { markdownTable } from "markdown-table";
import type { summarize } from "@chevrotain/benchmark-common/statistics";
import type { Pair, Target } from "../types.ts";

export const sampleLabel = "samples";
export const timing = "- Cold initialization: one instance per process";

export function formatSummary(
  summary: ReturnType<typeof summarize>,
  targets: Record<"baseline" | "candidate", Target>,
) {
  return markdownTable(
    [
      ["Role", "Target", "ms/instance", "Time reduction"],
      ...(["baseline", "candidate"] as const).map((side) => [
        side,
        targets[side].id,
        summary[side].toFixed(3),
        side === "baseline" ? "—" : `${summary.changePercent.toFixed(2)}%`,
      ]),
    ],
    { align: ["l", "l", "r", "r"] },
  );
}

export function formatSamples(pairs: Pair[]) {
  return markdownTable([
    ["Round", "Role", "ms/instance"],
    ...pairs.flatMap((pair, round) =>
      pair.order.map((side) => {
        const sample = pair[side];
        assert(!Array.isArray(sample));
        return [String(round + 1), side, String(sample.coldMs)];
      }),
    ),
  ]);
}
