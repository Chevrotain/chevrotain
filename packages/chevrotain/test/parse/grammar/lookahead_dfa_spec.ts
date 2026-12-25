import { assert, expect } from "chai";
import type { LookaheadSequence, TokenType } from "@chevrotain/types";
import {
  buildAlternativesLookAheadFunc,
  buildSingleAlternativeLookaheadFunction,
} from "../../../src/parse/grammar/lookahead.js";
import {
  buildDfaLookaheadMachine,
  denseDfaCellCount,
  MAX_DENSE_DFA_CELLS,
} from "../../../src/parse/grammar/lookahead_dfa.js";
import {
  buildDenseDfaAlternativesLookAheadFunc,
  buildDenseDfaSingleAlternativeLookaheadFunction,
} from "../../../src/parse/grammar/lookahead_dfa_dense.js";
import { tokenStructuredMatcher } from "../../../src/scan/tokens.js";
import { createToken } from "../../../src/scan/tokens_public.js";
import { lookaheadInput } from "../../utils/matchers.js";

describe("Dense DFA lookahead", () => {
  const AB = createToken({ name: "AB" });
  const BC = createToken({ name: "BC" });
  const A = createToken({ name: "A", categories: AB });
  const B = createToken({ name: "B", categories: [AB, BC] });
  const C = createToken({ name: "C", categories: BC });

  function denseOr(alternatives: LookaheadSequence[]) {
    return buildDenseDfaAlternativesLookAheadFunc(
      buildDfaLookaheadMachine(alternatives)!,
    )!;
  }

  function denseSingle(paths: LookaheadSequence) {
    return buildDenseDfaSingleAlternativeLookaheadFunction(
      buildDfaLookaheadMachine([paths])!,
    )!;
  }

  it("distinguishes missing paths from an empty path", () => {
    expect(denseOr([])()).to.be.undefined;
    expect(denseOr([[[]]])()).to.equal(0);
    expect(denseSingle([])()).to.be.false;
    expect(denseSingle([[]])()).to.be.true;
  });

  it("keeps every matching category active until the paths diverge", () => {
    const or = denseOr([[[AB, A]], [[B, B]], [[BC, C]]]);
    expect(or.call(lookaheadInput(B, A))).to.equal(0);
    expect(or.call(lookaheadInput(B, B))).to.equal(1);
    expect(or.call(lookaheadInput(B, C))).to.equal(2);
    expect(or.call(lookaheadInput(A, C))).to.be.undefined;
  });

  it("uses the earliest completed alternative on a mismatch or EOF", () => {
    const or = denseOr([[[A, B, C]], [[A, B]], [[]], [[A, C]]]);
    expect(or.call(lookaheadInput(A, B, C))).to.equal(0);
    expect(or.call(lookaheadInput(A, B, A))).to.equal(1);
    expect(or.call(lookaheadInput(A, B))).to.equal(1);
    expect(or.call(lookaheadInput(A, C))).to.equal(2);
    expect(or.call(lookaheadInput())).to.equal(2);
  });

  it("keeps distinct fallbacks for the same remaining category path", () => {
    const or = denseOr([[[AB, C]], [[A]], [[B]]]);
    expect(or.call(lookaheadInput(A))).to.equal(1);
    expect(or.call(lookaheadInput(B))).to.equal(2);
    expect(or.call(lookaheadInput(B, C))).to.equal(0);
  });

  it("handles wide K3 decisions and token IDs outside the table", () => {
    const paths = Array.from({ length: 32 }, (_, i) => [
      A,
      B,
      createToken({ name: `Ending${i}` }),
    ]);
    const or = denseOr(paths.map((path) => [path]));
    const single = denseSingle(paths);
    const high = createToken({ name: "AfterTable" });
    expect(or.call(lookaheadInput(...paths[31]))).to.equal(31);
    expect(single.call(lookaheadInput(...paths[31]))).to.be.true;
    for (const input of [
      [A, B],
      [A, B, C],
      [A, B, high],
    ]) {
      expect(or.call(lookaheadInput(...input))).to.be.undefined;
      expect(single.call(lookaheadInput(...input))).to.be.false;
    }
  });

  it("counts the fallback column and rejects the first cell above the cap", () => {
    const high = {
      ...B,
      tokenTypeIdx: A.tokenTypeIdx! + MAX_DENSE_DFA_CELLS - 2,
    };
    const machine = buildDfaLookaheadMachine([[[A]], [[high]]])!;
    expect(denseDfaCellCount(machine)).to.equal(MAX_DENSE_DFA_CELLS);
    expect(
      buildDenseDfaAlternativesLookAheadFunc(machine)!.call(
        lookaheadInput(high),
      ),
    ).to.equal(1);

    high.tokenTypeIdx++;
    expect(buildDfaLookaheadMachine([[[A]], [[high]]])).to.be.undefined;
    const oversized = { ...machine, maxTokenTypeIdx: high.tokenTypeIdx };
    expect(buildDenseDfaAlternativesLookAheadFunc(oversized)).to.be.undefined;
    expect(buildDenseDfaSingleAlternativeLookaheadFunction(oversized)).to.be
      .undefined;
  });

  it("checks the budget when a second state adds a row without widening the table", () => {
    const far = {
      ...B,
      tokenTypeIdx: A.tokenTypeIdx! + MAX_DENSE_DFA_CELLS / 2 - 2,
    };
    const paths = [[[A, A]], [[far]]];
    expect(denseDfaCellCount(buildDfaLookaheadMachine(paths)!)).to.equal(
      MAX_DENSE_DFA_CELLS,
    );

    far.tokenTypeIdx++;
    expect(buildDfaLookaheadMachine(paths)).to.be.undefined;
  });

  it("stops expanding overlapping categories before exhausting the graph", () => {
    let reads = 0;
    const category = {
      ...AB,
      get categoryMatches() {
        reads++;
        return AB.categoryMatches;
      },
    };
    // Each position can eliminate a different path, producing exponentially many states.
    const alternatives = Array.from({ length: 12 }, (_, i) => [
      [
        ...Array.from({ length: 12 }, (_, j) => (i === j ? A : category)),
        createToken({ name: `End${i}` }),
      ],
    ]);
    expect(buildDfaLookaheadMachine(alternatives)).to.be.undefined;
    expect(reads).to.be.lessThan(MAX_DENSE_DFA_CELLS);
  });

  it("agrees with path scanning on generated paths, including truncated inputs", () => {
    let seed = 0xc0ffee;
    function random(limit: number) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return Math.floor((seed / 4294967296) * limit);
    }

    const expected = [A, B, C, AB, BC];
    const inputs: TokenType[][] = [[]];
    for (let depth = 1; depth <= 4; depth++) {
      const prefixes = inputs.filter((input) => input.length === depth - 1);
      for (const prefix of prefixes) {
        for (const token of [A, B, C]) inputs.push([...prefix, token]);
      }
    }

    for (let fixture = 0; fixture < 40; fixture++) {
      const alternatives = Array.from({ length: 1 + random(4) }, () =>
        Array.from({ length: 1 + random(3) }, () =>
          Array.from(
            { length: random(5) },
            () => expected[random(expected.length)],
          ),
        ),
      );
      // Dynamic tokens force path scanning, independently of DFA eligibility.
      const scanOr = buildAlternativesLookAheadFunc(
        alternatives,
        false,
        tokenStructuredMatcher,
        true,
      );
      const scanSingle = buildSingleAlternativeLookaheadFunction(
        alternatives[0],
        tokenStructuredMatcher,
        true,
      );
      assert(typeof scanOr === "function" && typeof scanSingle === "function");
      const or = denseOr(alternatives);
      const single = denseSingle(alternatives[0]);
      for (const input of inputs) {
        const parser = lookaheadInput(...input);
        const label = `fixture ${fixture}: ${input.map((token) => token.name)}`;
        expect(or.call(parser), label).to.equal(scanOr.call(parser, []));
        expect(single.call(parser), label).to.equal(scanSingle.call(parser));
      }
    }
  });
});
