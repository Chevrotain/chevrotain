import { valid as semverValid } from "semver";
import { build, localBundle } from "./local.ts";
import { latestNpmVersion, resolveNpmBundle } from "./npm.ts";

export { build } from "./local.ts";

export interface Target {
  id: string;
  bundle: string;
}

export type Targets = Record<"baseline" | "candidate", Target>;

export function targetType(id: unknown) {
  if (id === "local") return "local";
  if (id === "latest") return "npm";
  if (typeof id === "string" && semverValid(id) === id) return "npm";
}

async function resolveTarget(id: string): Promise<Target> {
  try {
    const type = targetType(id);
    if (type === "local") {
      build();
      return { id, bundle: localBundle };
    } else if (type === "npm") {
      return { id, bundle: await resolveNpmBundle(id) };
    }
    throw Error("Expected local or an exact npm version");
  } catch (error) {
    throw Error(`Target ${id}: ${error}`);
  }
}

export async function resolveTargets({
  baseline,
  candidate,
}: Record<keyof Targets, string>): Promise<Targets> {
  if (baseline === "latest" || candidate === "latest") {
    const version = await latestNpmVersion();
    if (baseline === "latest") baseline = version;
    if (candidate === "latest") candidate = version;
  }

  if (baseline === candidate) {
    console.log(
      `[benchmark] A/A calibration: measuring ${baseline} twice per round with the same bundle.`,
    );
    const target = await resolveTarget(baseline);
    return { baseline: target, candidate: target };
  }

  return {
    baseline: await resolveTarget(baseline),
    candidate: await resolveTarget(candidate),
  };
}
