import { assert, expect } from "chai";
import {
  buildAlternativesLookAheadFunc,
  buildSingleAlternativeLookaheadFunction,
} from "../../../src/parse/grammar/lookahead.js";
import {
  buildDfaLookaheadMachine,
  isDfaLookaheadProfitable,
  MAX_DENSE_DFA_CELLS,
} from "../../../src/parse/grammar/lookahead_dfa.js";
import { tokenStructuredMatcher } from "../../../src/scan/tokens.js";
import { createToken } from "../../../src/scan/tokens_public.js";
import { lookaheadInput } from "../../utils/matchers.js";

describe("Lookahead optimization", () => {
  const A = createToken({ name: "A" });
  const B = createToken({ name: "B" });
  const C = createToken({ name: "C" });
  const alternatives = [[[A, B]], [[A, C]]];

  it("requires two non-empty paths and at least one multi-token path", () => {
    expect(isDfaLookaheadProfitable([[[A]], [[B]]])).to.be.false;
    expect(isDfaLookaheadProfitable([[[A, B]], [[]]])).to.be.false;
    expect(isDfaLookaheadProfitable([[[A, B]], [[C]], [[]]])).to.be.true;
    expect(isDfaLookaheadProfitable([[[A, B]], [[C, A]]])).to.be.true;
    expect(isDfaLookaheadProfitable([alternatives.flat()])).to.be.true;
  });

  it("accepts K32 but rejects K33 even after two eligible paths", () => {
    const paths = [...alternatives, [Array(32).fill(A)]];
    expect(isDfaLookaheadProfitable(paths)).to.be.true;
    expect(buildDfaLookaheadMachine(paths)).not.to.be.undefined;

    const tooLong = [...alternatives, [Array(33).fill(A)]];
    expect(isDfaLookaheadProfitable(tooLong)).to.be.false;
    expect(buildDfaLookaheadMachine(tooLong)).to.be.undefined;
  });

  it("uses Dense DFA for mixed-length OR and optional paths without scanning", () => {
    const mixed = [[[A, B]], [[C]]];
    function unexpectedScan(): never {
      throw new Error("Dense DFA should bypass the path matcher");
    }
    const or = buildAlternativesLookAheadFunc(
      mixed,
      false,
      unexpectedScan,
      false,
    );
    const single = buildSingleAlternativeLookaheadFunction(
      mixed.flat(),
      unexpectedScan,
      false,
    );
    assert(typeof or === "function" && typeof single === "function");
    expect(or.call(lookaheadInput(A, B), [])).to.equal(0);
    expect(or.call(lookaheadInput(C), [])).to.equal(1);
    expect(single.call(lookaheadInput(A, B))).to.be.true;
    expect(single.call(lookaheadInput(C))).to.be.true;
    expect(single.call(lookaheadInput(A))).to.be.false;
  });

  it("falls back to path scanning above the cell cap", () => {
    const far = { ...C, tokenTypeIdx: A.tokenTypeIdx! + MAX_DENSE_DFA_CELLS };
    const paths = [[[A, B]], [[A, far]]];
    const or = buildAlternativesLookAheadFunc(
      paths,
      false,
      tokenStructuredMatcher,
      false,
    );
    const single = buildSingleAlternativeLookaheadFunction(
      paths.flat(),
      tokenStructuredMatcher,
      false,
    );
    assert(typeof or === "function" && typeof single === "function");
    expect(or.call(lookaheadInput(A, far), [])).to.equal(1);
    expect(single.call(lookaheadInput(A, far))).to.be.true;
  });

  it("evaluates predicates before selecting a matching alternative", () => {
    const or = buildAlternativesLookAheadFunc(
      alternatives,
      true,
      tokenStructuredMatcher,
      false,
    );
    assert(typeof or === "function");
    const gated = { ALT: () => undefined, GATE: () => false };
    expect(or.call(lookaheadInput(A, B), [gated, { ALT: () => undefined }])).to
      .be.undefined;
  });

  it("matches tokens added to a category after building dynamic lookahead", () => {
    const category = createToken({ name: "DynamicCategory" });
    const paths = [
      [category, B],
      [category, C],
    ];
    const or = buildAlternativesLookAheadFunc(
      paths.map((path) => [path]),
      false,
      tokenStructuredMatcher,
      true,
    );
    const single = buildSingleAlternativeLookaheadFunction(
      paths,
      tokenStructuredMatcher,
      true,
    );
    assert(typeof or === "function" && typeof single === "function");
    const child = createToken({ name: "DynamicChild", categories: category });
    expect(or.call(lookaheadInput(child, C), [])).to.equal(1);
    expect(single.call(lookaheadInput(child, C))).to.be.true;
  });
});
