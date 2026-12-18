import { pathToFileURL } from "node:url";
import { grammars } from "@chevrotain/benchmark-grammars";
import { Command } from "commander";
import { z } from "zod";
import { targetType } from "./targets/resolve.ts";

const target = z
  .string()
  .refine(targetType, "Expected local, latest, or an exact npm version");
const positiveInt = z.int().positive();
export const grammarNames = Object.keys(grammars) as (keyof typeof grammars)[];
const optionsSchema = z.strictObject({
  baseline: target,
  candidate: target,
  grammar: z.enum(["all", ...grammarNames]).default("all"),
  scenario: z.enum(["parse", "cst"]),
  recoveryEnabled: z.boolean().default(false),
  rounds: positiveInt.multipleOf(
    2,
    "Use an even number of rounds so each target runs first equally often.",
  ),
  warmupMs: positiveInt,
  batchMs: positiveInt,
  batches: positiveInt,
});

export type Options = z.infer<typeof optionsSchema>;
export type RunOptions = Options & { grammar: keyof typeof grammars };

function command() {
  return new Command("bun run benchmark")
    .description("Supply benchmark options or use --config alone.")
    .exitOverride()
    .configureOutput({ writeErr: () => {} })
    .option("--config <file.mjs>", "Complete configuration file", once)
    .option("--baseline <version|latest|local>", "Reference build", once)
    .option("--candidate <version|latest|local>", "Build to compare", once)
    .option(
      "--grammar <name>",
      `Input grammar: ${grammarNames.join(", ")} or all (default)`,
      once,
    )
    .option("--scenario <parse|cst>", "Parser mode", once)
    .option("--recovery-enabled", "Enable parser error recovery", once)
    .option("--rounds <n>", "Even number of paired rounds", numeric)
    .option("--warmup-ms <n>", "Warmup per process in milliseconds", numeric)
    .option("--batch-ms <n>", "Minimum batch duration in milliseconds", numeric)
    .option("--batches <n>", "Timed batches per process", numeric);
}

function once(value: string, previous: unknown) {
  if (previous !== undefined) throw Error("Duplicate flag");
  return value;
}

function numeric(value: string, previous: unknown) {
  return Number(once(value, previous));
}

export const usage = command().helpInformation();

export async function parseOptions(args: string[]): Promise<Options> {
  const { config, ...values } = command().parse(args, { from: "user" }).opts();
  if (config !== undefined) {
    if (Object.keys(values).length)
      throw Error(
        "Do not combine --config with other flags. Put all benchmark options in the configuration file.",
      );
    if (!config.endsWith(".mjs"))
      throw Error("The --config file must have an .mjs extension.");
    const module = await import(pathToFileURL(config).href);
    return optionsSchema.parse(module.default);
  }
  return optionsSchema.parse(values);
}
