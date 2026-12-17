import { mkdirSync, writeFileSync } from "node:fs";
import { cpus, platform, release, arch } from "node:os";
import { join } from "node:path";
import { markdownTable } from "markdown-table";
import { packageDir } from "./targets/resolve.ts";
import { summarize } from "./statistics.ts";
import type { Options, Pair, RunOptions, Target } from "./types.ts";

interface Result {
  grammar: RunOptions["grammar"];
  pairs: Pair[];
}

function formatThroughput(
  summary: ReturnType<typeof summarize>,
  targets: Record<"baseline" | "candidate", Target>,
) {
  return markdownTable(
    [
      ["Role", "Target", "Ops/s", "µs/doc", "Relative"],
      ...(["baseline", "candidate"] as const).map((side) => [
        side,
        targets[side].id,
        summary[side].opsPerSecond.toFixed(2),
        summary[side].usPerDocument.toFixed(2),
        side === "baseline"
          ? "100.00%"
          : `${summary.relativePercent.toFixed(2)}%`,
      ]),
    ],
    { align: ["l", "l", "r", "r", "r"] },
  );
}

function formatBatches(pairs: Pair[]) {
  return markdownTable([
    ["Round", "Role", "Batch", "Documents", "Elapsed (ms)"],
    ...pairs.flatMap((pair, round) =>
      pair.order.flatMap((side) =>
        pair[side].map((batch, i) => [
          String(round + 1),
          side,
          String(i + 1),
          String(batch.documents),
          String(batch.elapsedMs),
        ]),
      ),
    ),
  ]);
}

function formatResult(
  { grammar, pairs }: Result,
  targets: Record<"baseline" | "candidate", Target>,
) {
  const summary = summarize(pairs);
  const range = summary.ci95.map((n) => `${n.toFixed(3)}%`).join(" to ");
  const overview = [
    `## ${grammar.toUpperCase()}`,
    "",
    formatThroughput(summary, targets),
    "",
    `- 95% confidence interval: ${range}`,
    `- Candidate wins: ${summary.wins}/${pairs.length}`,
  ].join("\n");
  return {
    overview,
    section: `${overview}

<details>
<summary>Raw batches in execution order</summary>

${formatBatches(pairs)}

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
  const sections = results.map((result) => formatResult(result, targets));
  const { bootstrap } = sections[0];
  const recovery = options.recoveryEnabled ? "enabled" : "disabled";
  const title = `# Parser benchmark: ${options.scenario} (recovery ${recovery})`;
  const elapsedSeconds = (performance.now() - start) / 1000;
  const duration = `Total time: ${elapsedSeconds.toFixed(1)} s`;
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
- Warmup: ${options.warmupMs} ms per process
- Batches: ${options.batches} × ${options.batchMs} ms per process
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
