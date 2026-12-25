import assert from "node:assert/strict";
import { markdownTable } from "markdown-table";
import { formatResult } from "@chevrotain/benchmark-common/reports";
import type { Pair } from "@chevrotain/benchmark-common/runner";
import { summarize } from "@chevrotain/benchmark-common/statistics";
import type { Targets } from "@chevrotain/benchmark-common/targets";
import type { Sample } from "./scenarios/cst.ts";

export function formatCst(
  grammar: string,
  pairs: Pair<Sample>[],
  targets: Targets,
  iterations: number,
) {
  const nodes = pairs[0].baseline.nodes;
  const summary = summarize(
    pairs,
    (sample) => {
      assert.equal(sample.nodes, nodes, "CST node count changed");
      return sample.bytes / iterations;
    },
    "reduction",
  );
  const table = markdownTable(
    [
      ["Role", "Target", "Nodes/CST", "Bytes/CST", "Bytes/node", "Reduction"],
      ...(["baseline", "candidate"] as const).map((side) => [
        side,
        targets[side].id,
        String(nodes),
        summary[side].toFixed(1),
        (summary[side] / nodes).toFixed(2),
        side === "baseline" ? "—" : `${summary.changePercent.toFixed(2)}%`,
      ]),
    ],
    { align: ["l", "l", "r", "r", "r", "r"] },
  );
  const samples = markdownTable([
    ["Round", "Role", "Retained bytes per batch"],
    ...pairs.flatMap((pair, i) =>
      pair.order.map((side) => [String(i + 1), side, String(pair[side].bytes)]),
    ),
  ]);
  return formatResult(
    grammar,
    summary,
    pairs.length,
    table,
    "samples",
    samples,
  );
}
