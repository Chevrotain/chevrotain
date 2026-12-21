import { median, quantile } from "d3-array";
import { randomInt, randomLcg } from "d3-random";
import type { Measurements, Options, Pair } from "./types.ts";

export function summarize(pairs: Pair[], scenario: Options["scenario"]) {
  function time(samples: Measurements) {
    return Array.isArray(samples)
      ? median(samples, (b) => b.elapsedMs / b.count)!
      : samples.coldMs;
  }
  const baseline = pairs.map((p) => time(p.baseline));
  const candidate = pairs.map((p) => time(p.candidate));
  const changes = baseline.map((ms, i) =>
    scenario === "parser-init"
      ? (100 * (ms - candidate[i])) / ms
      : 100 * (ms / candidate[i] - 1),
  );
  const seed = 42,
    samples = 10000;
  const sampleIndex = randomInt.source(randomLcg(seed))(changes.length);
  const medians = Array.from(
    { length: samples },
    () => median(changes.map(() => changes[sampleIndex()]))!,
  );
  return {
    baseline: median(baseline)!,
    candidate: median(candidate)!,
    changePercent: median(changes)!,
    ci95: [quantile(medians, 0.025)!, quantile(medians, 0.975)!],
    wins: changes.filter((change) => change > 0).length,
    bootstrap: { seed, samples },
  };
}
