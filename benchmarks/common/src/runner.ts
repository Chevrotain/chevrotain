import { execFileSync } from "node:child_process";
import { grammars } from "@chevrotain/benchmark-grammars";
import { resolveInput } from "./input.ts";
import type { Target, Targets } from "./targets/resolve.ts";

export interface Pair<T> {
  order: (keyof Targets)[];
  baseline: T;
  candidate: T;
}

export async function run<
  O extends { grammar: keyof typeof grammars; rounds: number },
  T,
>(
  options: O,
  targets: Targets,
  workerArgs: string[],
  scenario: {
    progressSuffix: string;
    validMeasurements(samples: T, options: O): boolean;
  },
) {
  const inputPath = await resolveInput(grammars[options.grammar].input);

  function worker(target: Target, round: number, expected?: string) {
    try {
      const stdout = execFileSync(
        process.execPath,
        [
          ...workerArgs,
          JSON.stringify({ target, options, inputPath, expected }),
        ],
        { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
      );
      return JSON.parse(stdout);
    } catch (error) {
      throw Error(
        `${options.grammar}, ${target.id}, ${round ? `round ${round}` : "preflight"}: ${error}`,
      );
    }
  }
  const expected = worker(targets.baseline, 0);
  if (worker(targets.candidate, 0) !== expected)
    throw Error(
      `${options.grammar} output mismatch: ${targets.baseline.id} vs ${targets.candidate.id}`,
    );
  const pairs: Pair<T>[] = [];
  for (let round = 1; round <= options.rounds; round++) {
    const order: (keyof Targets)[] =
      round % 2 ? ["baseline", "candidate"] : ["candidate", "baseline"];
    function measure(side: keyof Targets): T {
      process.stderr.write(
        `[benchmark] ${options.grammar.toUpperCase()} | Round ${round}/${options.rounds} | ${side} (${targets[side].id})${scenario.progressSuffix}`,
      );
      const samples = worker(targets[side], round, expected);
      if (!scenario.validMeasurements(samples, options)) {
        throw Error(
          `Invalid ${options.grammar} measurements for ${side} in round ${round}`,
        );
      }
      return samples;
    }
    const [first, second] = order.map(measure);
    pairs.push(
      order[0] === "baseline"
        ? { order, baseline: first, candidate: second }
        : { order, baseline: second, candidate: first },
    );
  }
  return pairs;
}
