import {
  command,
  commonOptions,
  grammarNames,
  numeric,
  once,
  parse,
  positiveInt,
} from "@chevrotain/benchmark-common/arguments";
import { z } from "zod";

// The ECMA5 grammar uses Acorn for tokenization, so it cannot measure Chevrotain lexer performance.
export const lexerGrammarNames = grammarNames.filter(
  (name) => name !== "ecma5",
);
const parserSettings = {
  outputCst: z.boolean().optional(),
  recoveryEnabled: z.boolean().optional(),
};
const common = commonOptions.extend({
  ...parserSettings,
  parser: z.strictObject(parserSettings).default({}),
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
export type RunOptions = Options & { grammar: (typeof grammarNames)[number] };

export function parseOptions(args: string[]) {
  const cli = command("lexer|parser|parser-init|visitor")
    .option("--output-cst", "Build a concrete syntax tree", once)
    .option("--recovery-enabled", "Enable parser error recovery", once)
    .option("--warmup-ms <n>", "Throughput: warmup in milliseconds", numeric)
    .option(
      "--batch-ms <n>",
      "Throughput: minimum batch duration in milliseconds",
      numeric,
    )
    .option("--batches <n>", "Throughput: timed batches per process", numeric);
  return parse(cli, optionsSchema, args);
}
