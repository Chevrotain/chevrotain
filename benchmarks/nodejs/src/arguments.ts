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
// The ECMA5 grammar uses Acorn for tokenization, so it cannot measure Chevrotain lexer performance.
export const lexerGrammarNames = grammarNames.filter(
  (name) => name !== "ecma5",
);
const parserSettings = {
  outputCst: z.boolean().optional(),
  recoveryEnabled: z.boolean().optional(),
};
const common = z.strictObject({
  baseline: target,
  candidate: target,
  grammar: z.enum(["all", ...grammarNames]).default("all"),
  ...parserSettings,
  parser: z.strictObject(parserSettings).default({}),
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
const optionsSchema = z
  .discriminatedUnion("scenario", [
    common.extend({ scenario: z.literal("parser-init") }),
    common.extend({
      scenario: z.enum(["parser", "lexer", "visitor"]),
      compareLookahead: z.boolean().optional(),
      warmupMs: positiveInt,
      batchMs: positiveInt,
      batches: positiveInt,
    }),
  ])
  .refine(
    (options) =>
      !("compareLookahead" in options && options.compareLookahead) ||
      (options.scenario === "parser" &&
        options.baseline === "local" &&
        options.candidate === "local"),
    "Lookahead comparisons require the parser scenario and two local targets.",
  )
  .refine(
    ({ scenario, grammar }) => scenario !== "lexer" || grammar !== "ecma5",
    "ECMA5 uses Acorn. Choose JSON, CSS, or MiniJava for the Chevrotain lexer.",
  )
  .refine(
    ({ scenario, parser, outputCst }) =>
      scenario !== "visitor" || (parser.outputCst ?? outputCst) !== false,
    "The visitor scenario requires CST output.",
  )
  .refine(
    ({ outputCst, recoveryEnabled, parser }) =>
      (outputCst === undefined || parser.outputCst === undefined) &&
      (recoveryEnabled === undefined || parser.recoveryEnabled === undefined),
    "Duplicate parser setting at the top level and in parser",
  )
  .transform(({ outputCst, recoveryEnabled, parser, ...options }) => ({
    ...options,
    parser: {
      outputCst:
        parser.outputCst ?? outputCst ?? options.scenario === "visitor",
      recoveryEnabled: parser.recoveryEnabled ?? recoveryEnabled ?? false,
    },
  }));

export type Options = z.infer<typeof optionsSchema>;
export type RunOptions = Options & { grammar: keyof typeof grammars };

function command() {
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
    .option(
      "--scenario <lexer|parser|parser-init|visitor>",
      "Benchmark scenario",
      once,
    )
    .option(
      "--position-tracking <mode>",
      "Lexer: onlyOffset, onlyStart, or full",
      once,
    )
    .option("--output-cst", "Build a concrete syntax tree", once)
    .option("--recovery-enabled", "Enable parser error recovery", once)
    .option("--rounds <n>", "Even number of paired rounds", numeric)
    .option("--warmup-ms <n>", "Throughput: warmup in milliseconds", numeric)
    .option(
      "--batch-ms <n>",
      "Throughput: minimum batch duration in milliseconds",
      numeric,
    )
    .option("--batches <n>", "Throughput: timed batches per process", numeric);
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
  const { positionTracking, ...options } = values;
  return optionsSchema.parse({ ...options, lexer: { positionTracking } });
}
