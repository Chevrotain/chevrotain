import assert from "node:assert/strict";
import { markdownTable } from "markdown-table";
import type { summarize } from "@chevrotain/benchmark-common/statistics";
import type { Options, Pair, Target } from "../types.ts";

export const sampleLabel = "batches";

export function formatTiming(
  options: Exclude<Options, { scenario: "parser-init" }>,
) {
  return `- Warmup: ${options.warmupMs} ms per process\n- Batches: ${options.batches} × ${options.batchMs} ms per process`;
}

export function formatSummary(
  summary: ReturnType<typeof summarize>,
  targets: Record<"baseline" | "candidate", Target>,
) {
  return markdownTable(
    [
      ["Role", "Target", "Ops/s", "µs/doc", "Relative"],
      ...(["baseline", "candidate"] as const).map((side) => [
        side,
        targets[side].id,
        (1000 / summary[side]).toFixed(2),
        (summary[side] * 1000).toFixed(2),
        side === "baseline"
          ? "100.00%"
          : `${(100 + summary.changePercent).toFixed(2)}%`,
      ]),
    ],
    { align: ["l", "l", "r", "r", "r"] },
  );
}

export function formatSamples(pairs: Pair[]) {
  return markdownTable([
    ["Round", "Role", "Batch", "Documents", "Elapsed (ms)"],
    ...pairs.flatMap((pair, round) =>
      pair.order.flatMap((side) => {
        const batches = pair[side];
        assert(Array.isArray(batches));
        return batches.map((batch, i) => [
          String(round + 1),
          side,
          String(i + 1),
          String(batch.count),
          String(batch.elapsedMs),
        ]);
      }),
    ),
  ]);
}
