import { hash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export async function resolveInput(
  input: URL | { url: string; sha256: string },
) {
  if (input instanceof URL) return fileURLToPath(input);

  const dir = join(import.meta.dirname, "../inputs");
  const path = join(dir, input.sha256);
  if (existsSync(path) && hash("sha256", readFileSync(path)) === input.sha256)
    return path;

  console.error(`[benchmark] Downloading ${input.url}`);
  const response = await fetch(input.url, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok)
    throw Error(`Input download failed: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (hash("sha256", bytes) !== input.sha256)
    throw Error(`Input checksum mismatch: ${input.url}`);
  mkdirSync(dir, { recursive: true });
  const temp = `${path}.${process.pid}`;
  writeFileSync(temp, bytes);
  renameSync(temp, path);
  return path;
}
