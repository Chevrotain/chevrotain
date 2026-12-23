import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

export const localBundle = "packages/chevrotain/lib/chevrotain.mjs";

export function build(root: string) {
  // Rebuilding the upstream bundle during smoke tests would clean it under sibling tests.
  if (
    process.env.npm_lifecycle_event?.startsWith("test:smoke:") &&
    existsSync(join(root, localBundle))
  )
    return;
  console.log("[benchmark] Building the local Chevrotain bundle...");
  execFileSync("pnpm", ["pipeline", "build", "--full", "--filter=chevrotain"], {
    cwd: root,
    stdio: "inherit",
  });
}
