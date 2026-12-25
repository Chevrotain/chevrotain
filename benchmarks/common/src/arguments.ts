import { pathToFileURL } from "node:url";
import { grammars } from "@chevrotain/benchmark-grammars";
import { Command, CommanderError } from "commander";
import { z } from "zod";
import { targetType } from "./targets/resolve.ts";

const target = z
  .string()
  .refine(targetType, "Expected local, latest, or an exact npm version");
export const positiveInt = z.int().positive();
export const grammarNames = Object.keys(grammars) as (keyof typeof grammars)[];
export const commonOptions = z.strictObject({
  baseline: target,
  candidate: target,
  grammar: z.enum(["all", ...grammarNames]).default("all"),
  lexer: z
    .strictObject({
      positionTracking: z
        .enum(["onlyOffset", "onlyStart", "full"])
        .default("onlyOffset"),
    })
    .prefault({}),
  rounds: positiveInt.multipleOf(
    2,
    "Use an even number of rounds so each target runs first equally often.",
  ),
});

export function once(value: string, previous: unknown) {
  if (previous !== undefined) throw Error("Duplicate flag");
  return value;
}

export function numeric(value: string, previous: unknown) {
  return Number(once(value, previous));
}

export function command(scenarios: string) {
  return new Command("pnpm run benchmark")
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
    .option(`--scenario <${scenarios}>`, "Benchmark scenario", once)
    .option(
      "--position-tracking <mode>",
      "Lexer: onlyOffset, onlyStart, or full",
      once,
    )
    .option("--rounds <n>", "Even number of paired rounds", numeric);
}

export async function parse<T>(
  cli: Command,
  schema: z.ZodType<T>,
  args: string[],
) {
  try {
    const { config, ...values } = cli.parse(args, { from: "user" }).opts();
    if (config !== undefined) {
      if (Object.keys(values).length)
        throw Error(
          "Do not combine --config with other flags. Put all benchmark options in the configuration file.",
        );
      if (!config.endsWith(".mjs"))
        throw Error("The --config file must have an .mjs extension.");
      const module = await import(pathToFileURL(config).href);
      return schema.parse(module.default);
    }
    const { positionTracking, ...options } = values;
    return schema.parse({ ...options, lexer: { positionTracking } });
  } catch (error) {
    if (error instanceof CommanderError && error.exitCode === 0)
      process.exit(0);
    throw Error(
      `${error instanceof Error ? error.message : error}\n${cli.helpInformation()}`,
    );
  }
}
