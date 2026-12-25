import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../../../..");
export const localBundle = join(root, "packages/chevrotain/lib/chevrotain.mjs");

export function build() {
  // Rebuilding the upstream bundle during smoke tests would clean it under sibling tests.
  if (
    process.env.npm_lifecycle_event?.startsWith("test:smoke:") &&
    existsSync(localBundle)
  )
    return;
  console.log("[benchmark] Building the local Chevrotain bundle...");
  execFileSync("pnpm", ["pipeline", "build", "--full", "--filter=chevrotain"], {
    cwd: root,
    stdio: "inherit",
  });
}
