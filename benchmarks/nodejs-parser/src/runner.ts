import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Options, Pair, Target } from "./types.ts";

function order(round: number): Pair["order"] {
  return round % 2 ? ["baseline", "candidate"] : ["candidate", "baseline"];
}

export function run(
  options: Options,
  targets: Record<"baseline" | "candidate", Target>,
) {
  function worker(target: Target, round: number, expected?: string) {
    try {
      const stdout = execFileSync(
        process.execPath,
        [
          fileURLToPath(new URL("./worker.ts", import.meta.url)),
          JSON.stringify({ target, options, expected }),
        ],
        { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
      );
      return JSON.parse(stdout);
    } catch (error) {
      throw Error(
        `${target.id}, ${round ? `round ${round}` : "preflight"}: ${error}`,
      );
    }
  }
  const expected = worker(targets.baseline, 0);
  if (worker(targets.candidate, 0) !== expected)
    throw Error(
      `Output mismatch: ${targets.baseline.id} vs ${targets.candidate.id}`,
    );
  const pairs: Pair[] = [];
  for (let round = 1; round <= options.rounds; round++) {
    const pair: Pair = { order: order(round), baseline: [], candidate: [] };
    for (const side of pair.order) {
      process.stderr.write(
        `[benchmark] Round ${round}/${options.rounds} | ${side} (${targets[side].id}) | Batches: `,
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
        throw Error(`Invalid measurements for ${side} in round ${round}`);
      }
    }
    pairs.push(pair);
  }
  return pairs;
}
