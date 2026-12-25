import {
  command,
  commonOptions,
  grammarNames,
  numeric,
  parse,
  positiveInt,
} from "@chevrotain/benchmark-common/arguments";
import { z } from "zod";

const schema = commonOptions.extend({
  scenario: z.literal("cst"),
  iterations: positiveInt,
});

export type RunOptions = z.infer<typeof schema> & {
  grammar: (typeof grammarNames)[number];
};

export function parseOptions(args: string[]) {
  const cli = command("cst").option(
    "--iterations <n>",
    "Number of results to retain per worker",
    numeric,
  );
  return parse(cli, schema, args);
}
