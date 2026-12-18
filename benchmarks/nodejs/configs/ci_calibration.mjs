import calibration from "./parser_calibration.mjs";

export default {
  ...calibration,
  baseline: "local",
  candidate: "local",
  rounds: 2,
  warmupMs: 10,
  batchMs: 10,
  batches: 3,
};
