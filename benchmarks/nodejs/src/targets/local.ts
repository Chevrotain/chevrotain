import { execFileSync } from "node:child_process";

export const localBundle = "packages/chevrotain/lib/chevrotain.mjs";

export function build(root: string) {
  // Turbo's ^ci already built the bundle. Rebuilding would clean it during sibling tests.
  if (
    process.env.TURBO_HASH &&
    process.env.npm_lifecycle_event?.startsWith("test:smoke:")
  )
    return;
  console.log("[benchmark] Running the local Chevrotain build with Turbo...");
  execFileSync("bun", ["run", "turbo", "run", "build", "--filter=chevrotain"], {
    cwd: root,
    stdio: "inherit",
  });
}
