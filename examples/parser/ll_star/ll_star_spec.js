import { expect } from "chai";
import { parse } from "./ll_star.js";

describe("LL(*) lookahead", () => {
  function parseValid(input) {
    const { cst, lexErrors, parseErrors } = parse(input);
    expect(lexErrors).to.be.empty;
    expect(parseErrors).to.be.empty;
    return cst.children;
  }

  it("distinguishes a sequence from an arrow parameter list", () => {
    const sequence = parseValid("(a, b)");
    expect(
      sequence.parenthesizedExpression[0].children.expression,
    ).to.have.lengthOf(2);
    const arrow = parseValid("(a, b) => a + b");
    expect(
      arrow.arrowFunction[0].children.Identifier.map((t) => t.image),
    ).to.deep.equal(["a", "b"]);
  });

  it("accepts addition in an expression but rejects an arrow after it", () => {
    expect(parseValid("(a + b)")).to.have.property("parenthesizedExpression");
    const result = parse("(a + b) => a");
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors[0].token.image).to.equal("=>");
  });

  it("accepts an empty list only for an arrow function", () => {
    expect(parse("()").parseErrors).not.to.be.empty;
    expect(parseValid("() => 42")).to.have.property("arrowFunction");
  });

  it("recognizes an arrow function after a long parameter list", () => {
    const names = Array.from({ length: 100 }, (_, i) => `x${i}`);
    const result = parseValid(`(${names.join(", ")}) => 42`);
    const arrow = result.arrowFunction[0].children;
    expect(arrow.Identifier).to.have.lengthOf(100);
    expect(arrow.Identifier[99].image).to.equal("x99");
    expect(arrow.expression[0].children.Integer[0].image).to.equal("42");
  });

  it("rejects a number in an arrow parameter list", () => {
    const result = parse("(a, 42) => a");
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).not.to.be.empty;
  });

  it("rejects a missing closing parenthesis", () => {
    const result = parse("(a");
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).not.to.be.empty;
  });

  it("rejects an arrow function without a body", () => {
    const result = parse("() =>");
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).not.to.be.empty;
  });

  it("reports lexer errors separately", () => {
    expect(parse("(@)").lexErrors).not.to.be.empty;
  });
});
