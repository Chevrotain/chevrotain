import { getRegExpAst } from "../../src/scan/reg_exp_parser.js";
import { firstCharOptimizedIndices } from "../../src/scan/reg_exp.js";
import { expect } from "chai";
import { createToken, Lexer } from "../../src/api.js";

describe("The Chevrotain Lexer First Char Optimization", () => {
  it("considers ignoreCase flag", () => {
    const ast = getRegExpAst(/a/i);
    const firstChars = firstCharOptimizedIndices(
      ast.value,
      {},
      ast.flags.ignoreCase,
    );
    expect(firstChars).to.deep.equal([65, 97]);
  });

  it("considers ignoreCase in range", () => {
    const ast = getRegExpAst(/[a-b]/i);
    const firstChars = firstCharOptimizedIndices(
      ast.value,
      {},
      ast.flags.ignoreCase,
    );
    expect(firstChars).to.deep.equal([65, 66, 97, 98]);
  });

  it("includes characters following a group with an empty alternative", () => {
    const ast = getRegExpAst(/(-|)\d+/);
    const firstChars = firstCharOptimizedIndices(
      ast.value,
      {},
      ast.flags.ignoreCase,
    );

    expect(firstChars).to.include(45);
    expect(firstChars).to.include.members([
      48, 49, 50, 51, 52, 53, 54, 55, 56, 57,
    ]);

    const Int = createToken({ name: "Int", pattern: /(-|)\d+/ });
    const WS = createToken({ name: "WS", pattern: / +/, group: Lexer.SKIPPED });
    const lexer = new Lexer([WS, Int], { positionTracking: "onlyOffset" });
    const lexResult = lexer.tokenize("-1 2");

    expect(lexResult.errors).to.be.empty;
    expect(lexResult.tokens.map((token) => token.image)).to.deep.equal([
      "-1",
      "2",
    ]);
  });

  it("Handles Large CharCode ranges", () => {
    const ast = getRegExpAst(/[\u0100-\u04C4]/);
    const firstChars = firstCharOptimizedIndices(
      ast.value,
      {},
      ast.flags.ignoreCase,
    );
    expect(firstChars).to.deep.equal([256, 257, 258, 259]);
  });

  it("Handles Large CharCode ranges #2", () => {
    const ast = getRegExpAst(/[\u00ff-\u04C4]/);
    const firstChars = firstCharOptimizedIndices(
      ast.value,
      {},
      ast.flags.ignoreCase,
    );
    expect(firstChars).to.deep.equal([255, 256, 257, 258, 259]);
  });
});
