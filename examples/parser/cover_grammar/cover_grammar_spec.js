import { expect } from "chai";
import { parse } from "./cover_grammar.js";

describe("Cover grammar", () => {
  const a = { type: "Identifier", name: "a" };
  const b = { type: "Identifier", name: "b" };
  const sum = { type: "Add", left: a, right: b };

  function validAst(text) {
    const result = parse(text);
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).to.be.empty;
    expect(result.validationErrors).to.be.empty;
    return result.ast;
  }

  it("interprets the same list as a sequence or as parameters", () => {
    expect(validAst("(a, b)")).to.deep.equal({
      type: "Sequence",
      expressions: [a, b],
    });
    expect(validAst("(a, b) => a + b")).to.deep.equal({
      type: "ArrowFunction",
      params: [a, b],
      body: sum,
    });
  });

  it("accepts addition as a parenthesized expression", () => {
    expect(validAst("(a + b)")).to.deep.equal(sum);
  });

  function getValidationError(input) {
    const result = parse(input);
    expect(result.lexErrors).to.be.empty;
    expect(result.parseErrors).to.be.empty;
    expect(result.ast).to.be.undefined;
    expect(result.validationErrors).to.have.lengthOf(1);
    return result.validationErrors[0];
  }

  it("rejects an empty list without an arrow", () => {
    const error = getValidationError("()");
    expect(error.message).to.equal("Expected an expression");
    expect(error.token).to.include({ image: ")", startOffset: 1 });
  });

  it("reports the first plus in an invalid parameter", () => {
    const error = getValidationError("(a + b + c) => a");
    expect(error.message).to.equal("Expected a parameter name");
    expect(error.token).to.include({ image: "+", startOffset: 3 });
  });

  it("rejects an integer as a parameter", () => {
    const error = getValidationError("(a, 42) => a");
    expect(error.message).to.equal("Expected a parameter name");
    expect(error.token).to.include({ image: "42", startOffset: 4 });
  });

  it("handles a long arrow function parameter list", () => {
    const names = Array.from({ length: 100 }, (_, i) => `x${i}`);
    const arrow = validAst(`(${names.join(", ")}) => 42`);
    expect(arrow.params).to.have.lengthOf(100);
    expect(arrow.params[99]).to.deep.equal({ type: "Identifier", name: "x99" });
    expect(arrow.body).to.deep.equal({ type: "Integer", value: 42 });
  });

  it("skips parameter validation when the arrow function has no body", () => {
    const result = parse("(a + b) =>");
    expect(result.parseErrors).not.to.be.empty;
    expect(result.validationErrors).to.be.empty;
    expect(result.ast).to.be.undefined;
  });
});
