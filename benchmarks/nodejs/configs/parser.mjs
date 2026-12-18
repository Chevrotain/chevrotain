import { common } from "./common.mjs";

export default {
  ...common,
  scenario: "parser",
  warmupMs: 300,
  batchMs: 80,
  batches: 9,
};
