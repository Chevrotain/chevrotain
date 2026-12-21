import parser from "./parser.mjs";

export default {
  ...parser,
  scenario: "lexer",
  lexer: { positionTracking: "onlyOffset" },
};
