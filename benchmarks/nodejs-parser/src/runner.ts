import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { grammars } from "@chevrotain/benchmark-grammars";
import { resolveInput } from "./input.ts";
import type { RunOptions, Pair, Target } from "./types.ts";

function order(round: number): Pair["order"] {
  return round % 2 ? ["baseline", "candidate"] : ["candidate", "baseline"];
}

export async function run(
  options: RunOptions,
  targets: Record<"baseline" | "candidate", Target>,
) {
  const inputPath = await resolveInput(grammars[options.grammar].input);

  function worker(target: Target, round: number, expected?: string) {
    try {
      const stdout = execFileSync(
        process.execPath,
        [
          fileURLToPath(new URL("./worker.ts", import.meta.url)),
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
  const pairs: Pair[] = [];
  for (let round = 1; round <= options.rounds; round++) {
    const pair: Pair = { order: order(round), baseline: [], candidate: [] };
    for (const side of pair.order) {
      process.stderr.write(
        `[benchmark] ${options.grammar.toUpperCase()} | Round ${round}/${options.rounds} | ${side} (${targets[side].id}) | Batches: `,
      );
      pair[side] = worker(targets[side], round, expected);
      if (
        pair[side].length !== options.batches ||
        !pair[side].every(
          ({ documents, elapsedMs }) =>
            Number.isInteger(documents) &&
            documents > 0 &&
            Number.isFinite(elapsedMs) &&
            elapsedMs >= options.batchMs,
        )
      ) {
        throw Error(
          `Invalid ${options.grammar} measurements for ${side} in round ${round}`,
        );
      }
    }
    pairs.push(pair);
  }
  return pairs;
}
