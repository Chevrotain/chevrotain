import calibration from "./ci_calibration.mjs";

export default {
  ...calibration,
  scenario: "lexer",
  lexer: { positionTracking: "full" },
};
