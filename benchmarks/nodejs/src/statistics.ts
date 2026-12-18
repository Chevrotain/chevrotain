import { median, quantile } from "d3-array";
import { randomInt, randomLcg } from "d3-random";
import type { Batch, Pair } from "./types.ts";

function time(batches: Batch[]) {
  return median(batches, (b) => b.elapsedMs / b.documents)!;
}

function rate(times: number[]) {
  const ms = median(times)!;
  return { opsPerSecond: 1000 / ms, usPerDocument: ms * 1000 };
}

export function summarize(pairs: Pair[]) {
  const baseline = pairs.map((p) => time(p.baseline));
  const candidate = pairs.map((p) => time(p.candidate));
  const changes = baseline.map((ms, i) => 100 * (ms / candidate[i] - 1));
  const seed = 42,
    samples = 10000;
  const sampleIndex = randomInt.source(randomLcg(seed))(changes.length);
  const medians = Array.from(
    { length: samples },
    () => median(changes.map(() => changes[sampleIndex()]))!,
  );
  return {
    baseline: rate(baseline),
    candidate: rate(candidate),
    relativePercent: 100 + median(changes)!,
    ci95: [quantile(medians, 0.025)!, quantile(medians, 0.975)!],
    wins: changes.filter((change) => change > 0).length,
    bootstrap: { seed, samples },
  };
}
