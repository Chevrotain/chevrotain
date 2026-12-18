import { common } from "./common.mjs";

const baseline = "latest";
// Compare the baseline against itself to measure benchmark noise.
const candidate = baseline;

export default { ...common, baseline, candidate, scenario: "parse" };
