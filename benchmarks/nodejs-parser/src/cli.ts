import { CommanderError } from "commander";
import { parseOptions, usage } from "./arguments.ts";
import { resolveTargets } from "./targets/resolve.ts";
import { run } from "./runner.ts";
import { report } from "./report.ts";

const start = performance.now();
try {
  const options = await parseOptions(process.argv.slice(2)).catch((error) => {
    if (error instanceof CommanderError && error.exitCode === 0)
      process.exit(0);
    throw Error(`${error.message}\n${usage}`);
  });
  const targets = await resolveTargets(options);
  report(options, targets, run(options, targets), start);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
