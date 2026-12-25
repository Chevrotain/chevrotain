import { resolve } from "node:path";
import { median } from "d3-array";
import {
  formatResult,
  writeReport,
} from "@chevrotain/benchmark-common/reports";
import { summarize } from "@chevrotain/benchmark-common/statistics";
import type { Targets } from "@chevrotain/benchmark-common/targets";
import type { Measurements, Options, Pair, RunOptions } from "../types.ts";
import * as throughputReport from "./throughput.ts";
import * as initReport from "./parser_init.ts";

function time(samples: Measurements) {
  return Array.isArray(samples)
    ? median(samples, (b) => b.elapsedMs / b.count)!
    : samples.coldMs;
}

export function report(
  options: Options,
  targets: Targets,
  results: { grammar: RunOptions["grammar"]; pairs: Pair[] }[],
  start: number,
) {
  const init = options.scenario === "parser-init";
  const formatter = init ? initReport : throughputReport;
  const sections = results.map(({ grammar, pairs }) => {
    const summary = summarize(pairs, time, init ? "reduction" : "throughput");
    return formatResult(
      grammar,
      summary,
      pairs.length,
      formatter.formatSummary(summary, targets),
      formatter.sampleLabel,
      formatter.formatSamples(pairs),
    );
  });
  const recovery = options.parser.recoveryEnabled ? "enabled" : "disabled";
  const parser = options.parser.outputCst
    ? "CstParser"
    : "EmbeddedActionsParser";
  const title =
    options.scenario === "lexer"
      ? `# Lexer benchmark (position tracking: ${options.lexer.positionTracking})`
      : options.scenario === "visitor"
        ? "# CST visitor benchmark: explicit visit() dispatch"
        : `# Parser benchmark: ${options.scenario} (${parser}, recovery ${recovery})`;
  writeReport({
    dir: resolve(import.meta.dirname, "../../results"),
    scenario: options.scenario,
    title,
    sections,
    targets,
    details: init ? initReport.timing : throughputReport.formatTiming(options),
    start,
  });
}
