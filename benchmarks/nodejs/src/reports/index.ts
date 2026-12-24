import { mkdirSync, writeFileSync } from "node:fs";
import { cpus, platform, release, arch } from "node:os";
import { join } from "node:path";
import { packageDir } from "../targets/resolve.ts";
import { summarize } from "../statistics.ts";
import type { Options, Pair, RunOptions, Target } from "../types.ts";
import * as throughputReport from "./throughput.ts";
import * as initReport from "./parser_init.ts";

interface Result {
  grammar: RunOptions["grammar"];
  pairs: Pair[];
}

function formatResult(
  { grammar, pairs }: Result,
  targets: Record<"baseline" | "candidate", Target>,
  scenario: Options["scenario"],
) {
  const formatter = scenario === "parser-init" ? initReport : throughputReport;
  const summary = summarize(pairs, scenario);
  const range = summary.ci95.map((n) => `${n.toFixed(3)}%`).join(" to ");
  const overview = [
    `## ${grammar.toUpperCase()}`,
    formatter.formatSummary(summary, targets),
    `- 95% confidence interval: ${range}\n- Candidate wins: ${summary.wins}/${pairs.length}`,
  ].join("\n\n");
  return {
    overview,
    section: `${overview}

<details>
<summary>Raw ${formatter.sampleLabel} in execution order</summary>

${formatter.formatSamples(pairs)}

</details>`,
    bootstrap: summary.bootstrap,
  };
}

export function report(
  options: Options,
  targets: Record<"baseline" | "candidate", Target>,
  results: Result[],
  start: number,
) {
  const sections = results.map((result) =>
    formatResult(result, targets, options.scenario),
  );
  const { bootstrap } = sections[0];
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
  const elapsedSeconds = (performance.now() - start) / 1000;
  const duration = `Total time: ${elapsedSeconds.toFixed(1)} s`;
  const timing =
    options.scenario === "parser-init"
      ? initReport.timing
      : throughputReport.formatTiming(options);
  const dir = join(packageDir, "results");
  mkdirSync(dir, { recursive: true });
  const path = join(
    dir,
    `${new Date().toISOString().replaceAll(":", "-")}-${options.scenario}.md`,
  );
  writeFileSync(
    path,
    `${title}

${sections.map(({ section }) => section).join("\n\n")}

## Run details

- ${duration}
- Arguments: \`${process.argv.slice(2).join(" ")}\`
- Baseline: \`${targets.baseline.bundle}\`
- Candidate: \`${targets.candidate.bundle}\`
${timing}
- Bootstrap: ${bootstrap.samples} samples, seed ${bootstrap.seed}
- System: ${platform()} ${release()} (${arch()}), ${cpus()[0]?.model}
- Runtime: Node.js ${process.version}, V8 ${process.versions.v8}
`,
  );
  console.log(
    [title, ...sections.map(({ overview }) => overview), duration].join("\n\n"),
  );
  console.log(path);
}
