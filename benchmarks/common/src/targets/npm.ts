import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { valid as semverValid } from "semver";

export async function latestNpmVersion(): Promise<string> {
  const response = await fetch("https://registry.npmjs.org/chevrotain/latest", {
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok)
    throw Error(`Could not resolve Chevrotain latest: HTTP ${response.status}`);
  const { version } = await response.json();
  if (typeof version !== "string" || semverValid(version) !== version)
    throw Error("The npm registry returned an invalid Chevrotain version.");
  console.log(`[benchmark] Latest Chevrotain release: ${version}`);
  return version;
}

export async function resolveNpmBundle(version: string): Promise<string> {
  const dir = join(import.meta.dirname, "../../bundles/npm", version);
  const bundle = join(dir, "chevrotain.mjs");
  if (existsSync(bundle)) {
    console.log(`[benchmark] Using cached Chevrotain ${version} bundle.`);
    return bundle;
  }
  console.log(`[benchmark] Downloading Chevrotain ${version}...`);
  const response = await fetch(
    `https://unpkg.com/chevrotain@${version}/lib/chevrotain.mjs`,
    { signal: AbortSignal.timeout(10_000) },
  );
  if (!response.ok)
    throw Error(`Bundle download failed: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length) throw Error("Empty release bundle");
  mkdirSync(dir, { recursive: true });
  const temp = `${bundle}.${process.pid}`;
  writeFileSync(temp, bytes);
  renameSync(temp, bundle);
  return bundle;
}
