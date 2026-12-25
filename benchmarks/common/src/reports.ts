import { mkdirSync, writeFileSync } from "node:fs";
import { cpus, platform, release, arch } from "node:os";
import { join } from "node:path";
import type { Targets } from "./targets/resolve.ts";
import type { summarize } from "./statistics.ts";

export function formatResult(
  grammar: string,
  summary: ReturnType<typeof summarize>,
  rounds: number,
  table: string,
  sampleLabel: string,
  samples: string,
) {
  const range = summary.ci95.map((n) => `${n.toFixed(3)}%`).join(" to ");
  const overview = [
    `## ${grammar.toUpperCase()}`,
    table,
    `- 95% confidence interval: ${range}\n- Candidate wins: ${summary.wins}/${rounds}`,
  ].join("\n\n");
  return {
    overview,
    section: `${overview}

<details>
<summary>Raw ${sampleLabel} in execution order</summary>

${samples}

</details>`,
    bootstrap: summary.bootstrap,
  };
}

export function writeReport({
  dir,
  scenario,
  title,
  sections,
  targets,
  details,
  start,
}: {
  dir: string;
  scenario: string;
  title: string;
  sections: ReturnType<typeof formatResult>[];
  targets: Targets;
  details: string;
  start: number;
}) {
  const { bootstrap } = sections[0];
  const elapsedSeconds = (performance.now() - start) / 1000;
  const duration = `Total time: ${elapsedSeconds.toFixed(1)} s`;
  mkdirSync(dir, { recursive: true });
  const path = join(
    dir,
    `${new Date().toISOString().replaceAll(":", "-")}-${scenario}.md`,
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
${details}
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
