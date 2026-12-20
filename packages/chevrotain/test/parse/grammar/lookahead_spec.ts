import { END_OF_FILE } from "../../../src/parse/parser/parser.js";
import { createToken } from "../../../src/scan/tokens_public.js";
import {
  buildAlternativesLookAheadFunc,
  buildLookaheadFuncForOptionalProd,
  buildLookaheadFuncForOr,
  buildSingleAlternativeLookaheadFunction,
  getProdType,
  lookAheadSequenceFromAlternatives,
  PROD_TYPE,
} from "../../../src/parse/grammar/lookahead.js";

import {
  augmentTokenTypes,
  tokenStructuredMatcher,
} from "../../../src/scan/tokens.js";
import { createRegularToken } from "../../utils/matchers.js";
import {
  Alternation,
  Alternative,
  NonTerminal,
  Option,
  Repetition,
  RepetitionMandatory,
  RepetitionMandatoryWithSeparator,
  RepetitionWithSeparator,
  Rule,
  Terminal,
} from "@chevrotain/gast";
import { IToken, TokenType } from "@chevrotain/types";
import { assert, expect } from "chai";

describe("getProdType", () => {
  it("handles `Option`", () => {
    expect(getProdType(new Option({ definition: [] }))).to.equal(
      PROD_TYPE.OPTION,
    );
  });
  it("handles `Repetition`", () => {
    expect(getProdType(new Repetition({ definition: [] }))).to.equal(
      PROD_TYPE.REPETITION,
    );
  });
  it("handles `RepetitionMandatory`", () => {
    expect(getProdType(new RepetitionMandatory({ definition: [] }))).to.equal(
      PROD_TYPE.REPETITION_MANDATORY,
    );
  });
  it("handles `RepetitionWithSeparator`", () => {
    expect(
      getProdType(
        new RepetitionWithSeparator({
          definition: [],
          separator: createToken({ name: "Comma" }),
        }),
      ),
    ).to.equal(PROD_TYPE.REPETITION_WITH_SEPARATOR);
  });
  it("handles `RepetitionMandatoryWithSeparator`", () => {
    expect(
      getProdType(
        new RepetitionMandatoryWithSeparator({
          definition: [],
          separator: createToken({ name: "Comma" }),
        }),
      ),
    ).to.equal(PROD_TYPE.REPETITION_MANDATORY_WITH_SEPARATOR);
  });
  it("handles `Alternation`", () => {
    expect(getProdType(new Alternation({ definition: [] }))).to.equal(
      PROD_TYPE.ALTERNATION,
    );
  });
});

context("lookahead specs", () => {
  let IdentTok: TokenType;
  let ColonTok: TokenType;
  let CommaTok: TokenType;
  let EntityTok: TokenType;
  let KeyTok: TokenType;
  let actionDec: Rule;
  let lotsOfOrs: Rule;
  let emptyAltOr: Rule;

  before(() => {
    IdentTok = createToken({ name: "IdentTok" });
    const DotTok = createToken({ name: "DotTok" });
    ColonTok = createToken({ name: "ColonTok" });
    const LSquareTok = createToken({ name: "LSquareTok" });
    const RSquareTok = createToken({ name: "RSquareTok" });
    const ActionTok = createToken({ name: "ActionTok" });
    const LParenTok = createToken({ name: "LParenTok" });
    const RParenTok = createToken({ name: "RParenTok" });
    CommaTok = createToken({ name: "CommaTok" });
    const SemicolonTok = createToken({ name: "SemicolonTok" });
    EntityTok = createToken({ name: "EntityTok" });
    KeyTok = createToken({ name: "KeyTok" });

    const qualifiedName = new Rule({
      name: "qualifiedName",
      definition: [
        new Terminal({ terminalType: IdentTok }),
        new Repetition({
          definition: [
            new Terminal({ terminalType: DotTok }),
            new Terminal({ terminalType: IdentTok, idx: 2 }),
          ],
        }),
      ],
    });
    const paramSpec = new Rule({
      name: "paramSpec",
      definition: [
        new Terminal({ terminalType: IdentTok }),
        new Terminal({ terminalType: ColonTok }),
        new NonTerminal({
          nonTerminalName: "qualifiedName",
          referencedRule: qualifiedName,
        }),
        new Option({
          definition: [
            new Terminal({ terminalType: LSquareTok }),
            new Terminal({ terminalType: RSquareTok }),
          ],
        }),
      ],
    });
    actionDec = new Rule({
      name: "actionDec",
      definition: [
        new Terminal({ terminalType: ActionTok }),
        new Terminal({ terminalType: IdentTok }),
        new Terminal({ terminalType: LParenTok }),
        new Option({
          definition: [
            new NonTerminal({
              nonTerminalName: "paramSpec",
              referencedRule: paramSpec,
            }),
            new Repetition({
              definition: [
                new Terminal({ terminalType: CommaTok }),
                new NonTerminal({
                  nonTerminalName: "paramSpec",
                  referencedRule: paramSpec,
                  idx: 2,
                }),
              ],
            }),
          ],
        }),
        new Terminal({ terminalType: RParenTok }),
        new Option({
          definition: [
            new Terminal({ terminalType: ColonTok }),
            new NonTerminal({
              nonTerminalName: "qualifiedName",
              referencedRule: qualifiedName,
            }),
          ],
          idx: 2,
        }),
        new Terminal({ terminalType: SemicolonTok }),
      ],
    });

    lotsOfOrs = new Rule({
      name: "lotsOfOrs",
      definition: [
        new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Alternation({
                  definition: [
                    new Alternative({
                      definition: [
                        new Terminal({
                          terminalType: CommaTok,
                          idx: 1,
                        }),
                      ],
                    }),
                    new Alternative({
                      definition: [
                        new Terminal({
                          terminalType: KeyTok,
                          idx: 1,
                        }),
                      ],
                    }),
                  ],
                  idx: 2,
                }),
              ],
            }),
            new Alternative({
              definition: [
                new Terminal({
                  terminalType: EntityTok,
                  idx: 1,
                }),
              ],
            }),
          ],
        }),
        new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Terminal({
                  terminalType: DotTok,
                  idx: 1,
                }),
              ],
            }),
          ],
          idx: 3,
        }),
      ],
    });

    emptyAltOr = new Rule({
      name: "emptyAltOr",
      definition: [
        new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Terminal({
                  terminalType: KeyTok,
                  idx: 1,
                }),
              ],
            }),
            new Alternative({
              definition: [
                new Terminal({
                  terminalType: EntityTok,
                  idx: 1,
                }),
              ],
            }),
            new Alternative({ definition: [] }), // an empty alternative
          ],
        }),
      ],
    });
  });

  describe("The Grammar Lookahead namespace", () => {
    it("returns a numeric token ID for the first OPTION in ActionDec", () => {
      const lookahead = buildLookaheadFuncForOptionalProd(
        1,
        actionDec,
        1,
        false,
        PROD_TYPE.OPTION,
      );

      assert(typeof lookahead === "number");
      expect(lookahead).to.equal(IdentTok.tokenTypeIdx);
    });

    it("returns a numeric token ID for the second OPTION in ActionDec", () => {
      const lookahead = buildLookaheadFuncForOptionalProd(
        2,
        actionDec,
        1,
        false,
        PROD_TYPE.OPTION,
      );

      assert(typeof lookahead === "number");
      expect(lookahead).to.equal(ColonTok.tokenTypeIdx);
    });

    it("returns a boolean array for an OPTION with a token category", () => {
      const B = createToken({ name: "B" });
      const C = createToken({ name: "C", categories: [B] });

      const optionRule = new Rule({
        name: "optionRule",
        definition: [
          new Option({
            definition: [
              new Terminal({
                terminalType: B,
                idx: 1,
              }),
            ],
          }),
        ],
      });

      const lookahead = buildLookaheadFuncForOptionalProd(
        1,
        optionRule,
        1,
        false,
        PROD_TYPE.OPTION,
      );

      assert(Array.isArray(lookahead));
      expect(lookahead[B.tokenTypeIdx!]).to.be.true;
      expect(lookahead[C.tokenTypeIdx!]).to.be.true;
    });

    it("returns a numeric token ID for the first MANY in ActionDec", () => {
      const lookahead = buildLookaheadFuncForOptionalProd(
        1,
        actionDec,
        1,
        false,
        PROD_TYPE.REPETITION,
      );

      assert(typeof lookahead === "number");
      expect(lookahead).to.equal(CommaTok.tokenTypeIdx);
    });

    it("returns an OR lookup table of zero-based alternative indexes", () => {
      const lookahead = buildLookaheadFuncForOr(1, lotsOfOrs, 1, false, false);

      assert(typeof lookahead === "object" && !Array.isArray(lookahead));
      expect(lookahead[CommaTok.tokenTypeIdx!]).to.equal(0);
      expect(lookahead[KeyTok.tokenTypeIdx!]).to.equal(0);
      expect(lookahead[EntityTok.tokenTypeIdx!]).to.equal(1);
      expect(lookahead[ColonTok.tokenTypeIdx!]).to.be.undefined;
    });

    it("returns an OR lookup table that includes category members", () => {
      const A = createToken({ name: "A" });
      const B = createToken({ name: "B" });
      const C = createToken({ name: "C", categories: [B] });

      const orRule = new Rule({
        name: "orRule",
        definition: [
          new Alternation({
            definition: [
              new Alternative({
                definition: [
                  new Terminal({
                    terminalType: A,
                    idx: 1,
                  }),
                ],
              }),
              new Alternative({
                definition: [
                  new Terminal({
                    terminalType: B,
                    idx: 1,
                  }),
                ],
              }),
            ],
          }),
        ],
      });

      const lookahead = buildLookaheadFuncForOr(1, orRule, 1, false, false);

      assert(typeof lookahead === "object" && !Array.isArray(lookahead));
      expect(lookahead[C.tokenTypeIdx!]).to.equal(1);
    });

    it("returns a function for an OR with an empty alternative", () => {
      const laFunc = buildLookaheadFuncForOr(1, emptyAltOr, 1, false, false);

      assert(typeof laFunc === "function");
      const choose = (tok: TokenType) =>
        laFunc.call({ LA_FAST: () => createRegularToken(tok) }, []);
      expect(choose(KeyTok)).to.equal(0);
      expect(choose(EntityTok)).to.equal(1);
      // none matches so the last empty alternative should be taken (idx 2)
      expect(choose(CommaTok)).to.equal(2);
    });
  });

  describe("The chevrotain grammar lookahead capabilities", () => {
    let Alpha: TokenType;
    let ExtendsAlpha: TokenType;
    let ExtendsAlphaAlpha: TokenType;
    let Beta: TokenType;
    let Charlie: TokenType;
    let Delta: TokenType;
    let Gamma: TokenType;

    before(() => {
      Alpha = createToken({ name: "Alpha" });
      ExtendsAlpha = createToken({
        name: "ExtendsAlpha",
        categories: Alpha,
      });
      ExtendsAlphaAlpha = createToken({
        name: "ExtendsAlphaAlpha",
        categories: ExtendsAlpha,
      });
      Beta = createToken({ name: "Beta" });
      Charlie = createToken({ name: "Charlie" });
      Delta = createToken({ name: "Delta" });
      Gamma = createToken({ name: "Gamma" });
      augmentTokenTypes([
        Alpha,
        Beta,
        Delta,
        Gamma,
        Charlie,
        ExtendsAlphaAlpha,
      ]);
    });

    context("computing lookahead sequences for", () => {
      it("expands overlapping token categories until the paths diverge", () => {
        const CategoryA = createToken({ name: "CategoryA" });
        const CategoryB = createToken({ name: "CategoryB" });
        createToken({ name: "Shared", categories: [CategoryA, CategoryB] });
        const FirstOnly = createToken({ name: "FirstOnly" });
        const SecondOnly = createToken({ name: "SecondOnly" });
        const Suffix = createToken({ name: "Suffix" });

        function alternative(...tokens: TokenType[]) {
          return new Alternative({
            definition: tokens.map(
              (terminalType) => new Terminal({ terminalType }),
            ),
          });
        }

        const paths = lookAheadSequenceFromAlternatives(
          [
            alternative(CategoryA, CategoryB, FirstOnly, Suffix),
            alternative(CategoryB, CategoryA, SecondOnly, Suffix),
          ],
          4,
        );
        // [Shared, Shared] is a common prefix of both alternatives.
        // FirstOnly or SecondOnly selects the alternative.
        // Lookahead therefore does not need Suffix.
        expect(paths).to.deep.equal([
          [[CategoryA, CategoryB, FirstOnly]],
          [[CategoryB, CategoryA, SecondOnly]],
        ]);
      });

      it("two simple one token alternatives", () => {
        const alt1 = new Alternation({
          definition: [
            new Alternative({
              definition: [new Terminal({ terminalType: Alpha })],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Beta })],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Beta })],
            }),
          ],
        });
        const alt2 = new Terminal({ terminalType: Gamma });

        const actual = lookAheadSequenceFromAlternatives([alt1, alt2], 5);
        expect(actual).to.deep.equal([[[Alpha], [Beta]], [[Gamma]]]);
      });

      it("three simple one token alternatives", () => {
        const alt1 = new Alternation({
          definition: [
            new Alternative({
              definition: [new Terminal({ terminalType: Alpha })],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Beta })],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Beta })],
            }),
          ],
        });
        const alt2 = new Terminal({ terminalType: Gamma });
        const alt3 = new Alternative({
          definition: [
            new Terminal({ terminalType: Delta }),
            new Terminal({ terminalType: Charlie }),
          ],
        });

        const actual = lookAheadSequenceFromAlternatives([alt1, alt2, alt3], 5);
        expect(actual).to.deep.equal([[[Alpha], [Beta]], [[Gamma]], [[Delta]]]);
      });

      it("two complex multi token alternatives", () => {
        const alt1 = new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Terminal({ terminalType: Alpha }),
                new Terminal({ terminalType: Beta }),
              ],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Beta })],
            }),
            new Alternative({
              definition: [
                new Terminal({ terminalType: Alpha }),
                new Terminal({ terminalType: Gamma }),
                new Terminal({ terminalType: Delta }),
              ],
            }),
          ],
        });
        const alt2 = new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Terminal({ terminalType: Alpha }),
                new Terminal({ terminalType: Delta }),
              ],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Charlie })],
            }),
          ],
        });

        const actual = lookAheadSequenceFromAlternatives([alt1, alt2], 5);
        expect(actual).to.deep.equal([
          [[Beta], [Alpha, Beta], [Alpha, Gamma]],
          [[Charlie], [Alpha, Delta]],
        ]);
      });

      it("three complex multi token alternatives", () => {
        const alt1 = new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Terminal({ terminalType: Alpha }),
                new Terminal({ terminalType: Beta }),
                new Terminal({ terminalType: Gamma }),
              ],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Beta })],
            }),
          ],
        });
        const alt2 = new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Terminal({ terminalType: Alpha }),
                new Terminal({ terminalType: Delta }),
              ],
            }),
            new Alternative({
              definition: [new Terminal({ terminalType: Charlie })],
            }),
            new Alternative({
              definition: [
                new Terminal({ terminalType: Gamma }),
                new Terminal({ terminalType: Gamma }),
              ],
            }),
          ],
        });
        const alt3 = new Alternation({
          definition: [
            new Alternative({
              definition: [
                new Terminal({ terminalType: Alpha }),
                new Terminal({ terminalType: Beta }),
                new Terminal({ terminalType: Delta }),
              ],
            }),
            new Alternative({
              definition: [
                new Terminal({ terminalType: Charlie }),
                new Terminal({ terminalType: Beta }),
              ],
            }),
          ],
        });

        const actual = lookAheadSequenceFromAlternatives([alt1, alt2, alt3], 5);
        expect(actual).to.deep.equal([
          [[Beta], [Alpha, Beta, Gamma]],
          [[Charlie], [Gamma], [Alpha, Delta]],
          [
            [Charlie, Beta],
            [Alpha, Beta, Delta],
          ],
        ]);
      });

      it("two complex multi token alternatives with shared prefix", () => {
        const alt1 = new Alternative({
          definition: [
            new Terminal({ terminalType: Alpha }),
            new Terminal({ terminalType: Beta }),
            new Terminal({ terminalType: Charlie }),
            new Terminal({ terminalType: Delta }),
          ],
        });

        const alt2 = new Alternative({
          definition: [
            new Terminal({ terminalType: Alpha }),
            new Terminal({ terminalType: Beta }),
            new Terminal({ terminalType: Charlie }),
            new Terminal({ terminalType: Delta }),
            new Terminal({ terminalType: Gamma }),
            new Terminal({ terminalType: Alpha }),
          ],
        });

        const actual = lookAheadSequenceFromAlternatives([alt1, alt2], 5);
        expect(actual).to.deep.equal([
          [[Alpha, Beta, Charlie, Delta]],
          [[Alpha, Beta, Charlie, Delta, Gamma]],
        ]);
      });

      it("simple ambiguous alternatives", () => {
        const alt1 = new Alternative({
          definition: [new Terminal({ terminalType: Alpha })],
        });
        const alt2 = new Alternative({
          definition: [new Terminal({ terminalType: Alpha })],
        });

        const actual = lookAheadSequenceFromAlternatives([alt1, alt2], 5);
        expect(actual).to.deep.equal([[[Alpha]], [[Alpha]]]);
      });

      it("complex(multi-token) ambiguous alternatives", () => {
        const alt1 = new Alternative({
          definition: [
            new Terminal({ terminalType: Alpha }),
            new Terminal({ terminalType: Beta }),
            new Terminal({ terminalType: Charlie }),
          ],
        });

        const alt2 = new Alternative({
          definition: [
            new Terminal({ terminalType: Alpha }),
            new Terminal({ terminalType: Beta }),
            new Terminal({ terminalType: Charlie }),
          ],
        });

        const actual = lookAheadSequenceFromAlternatives([alt1, alt2], 5);
        expect(actual).to.deep.equal([
          [[Alpha, Beta, Charlie]],
          [[Alpha, Beta, Charlie]],
        ]);
      });
    });

    context("lookahead return types", () => {
      class MockParser {
        public input: IToken[];

        constructor(public inputConstructors: TokenType[]) {
          this.input = inputConstructors.map((currConst) =>
            createRegularToken(currConst),
          );
          // simulation of sentinel EOF tokens.
          this.input.push(END_OF_FILE);
        }

        LA(howMuch: number): IToken {
          if (this.input.length <= howMuch - 1) {
            return END_OF_FILE;
          } else {
            return this.input[howMuch - 1];
          }
        }

        LA_FAST(howMuch: number): IToken {
          return this.input[howMuch - 1];
        }
      }

      it("returns an OR lookup table that preserves category precedence", () => {
        const alternatives = [
          [[ExtendsAlphaAlpha]], // 0
          [[ExtendsAlpha]], // 1
          [[Alpha]], // 2
        ];
        const table = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );

        assert(typeof table === "object" && !Array.isArray(table));
        expect(table[Alpha.tokenTypeIdx!]).to.equal(2);
        expect(table[ExtendsAlpha.tokenTypeIdx!]).to.equal(1);
        expect(table[ExtendsAlphaAlpha.tokenTypeIdx!]).to.equal(0);
      });

      it("returns a lookup table for single-token OR alternatives", () => {
        const alternatives = [
          [[Alpha], [Beta]], // 0
          [[Delta], [Gamma]], // 1
          [[Charlie]], // 2
        ];
        const table = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );

        assert(typeof table === "object" && !Array.isArray(table));
        expect(table[Alpha.tokenTypeIdx!]).to.equal(0);
        expect(table[Beta.tokenTypeIdx!]).to.equal(0);
        expect(table[Delta.tokenTypeIdx!]).to.equal(1);
        expect(table[Gamma.tokenTypeIdx!]).to.equal(1);
        expect(table[Charlie.tokenTypeIdx!]).to.equal(2);
      });

      it("returns an OR lookup table with no entry for unmatched tokens", () => {
        const alternatives = [
          [[Alpha], [Beta]], // 0
          [[Delta], [Gamma]], // 1
        ];
        const table = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );

        assert(typeof table === "object" && !Array.isArray(table));
        expect(table[END_OF_FILE.tokenTypeIdx]).to.be.undefined;
        expect(table[Charlie.tokenTypeIdx!]).to.be.undefined;
      });

      it("returns a function that selects multi-token OR alternatives", () => {
        const alternatives = [
          [
            [Alpha, Beta, Gamma],
            [Alpha, Beta, Delta],
          ], // 0
          [[Alpha, Beta, Beta]], // 1
          [[Alpha, Beta]], // 2 - Prefix of '1' alternative
        ];
        const laFunc = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(laFunc.call(new MockParser([Alpha, Beta, Gamma]), [])).to.equal(
          0,
        );
        expect(
          laFunc.call(new MockParser([Alpha, Beta, Gamma, Delta]), []),
        ).to.equal(0);
        expect(laFunc.call(new MockParser([Alpha, Beta, Delta]), [])).to.equal(
          0,
        );
        expect(laFunc.call(new MockParser([Alpha, Beta, Beta]), [])).to.equal(
          1,
        );
        expect(
          laFunc.call(new MockParser([Alpha, Beta, Charlie]), []),
        ).to.equal(2);
      });

      it("returns a multi-token OR function that reports no match", () => {
        const alternatives = [
          [
            [Alpha, Beta, Gamma],
            [Alpha, Beta, Delta],
          ], // 0
          [[Alpha, Beta, Beta]], // 1
          [[Alpha, Beta], [Gamma]], // 2
        ];
        const laFunc = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(laFunc.call(new MockParser([]), [])).to.be.undefined;
        expect(laFunc.call(new MockParser([Alpha, Gamma, Gamma]), [])).to.be
          .undefined;
        expect(laFunc.call(new MockParser([Charlie]), [])).to.be.undefined;
        expect(laFunc.call(new MockParser([Beta, Alpha, Beta, Gamma]), [])).to
          .be.undefined;
      });

      it("returns a multi-token OR function that matches category members", () => {
        const alternatives = [
          [[ExtendsAlpha, Beta]], // 0
          [[Alpha, Beta]], // 1
        ];

        const laFunc = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(laFunc.call(new MockParser([Alpha, Beta]), [])).to.equal(1);
        expect(
          laFunc.call(new MockParser([ExtendsAlphaAlpha, Beta]), []),
        ).to.equal(0);
      });

      it("returns an OR function that requires the full path after a category match", () => {
        const alternatives = [
          [[ExtendsAlpha, Beta]], // 0
          [[Alpha, Gamma]], // 1
        ];

        const laFunc = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(laFunc.call(new MockParser([Alpha, Beta]), [])).to.be.undefined;
        expect(laFunc.call(new MockParser([ExtendsAlphaAlpha, Delta]), [])).to
          .be.undefined;
      });

      it("returns an OR function that falls back to the empty alternative", () => {
        const alternatives = [
          [[Alpha]], // 0
          [[]], // 1
        ];
        const laFunc = buildAlternativesLookAheadFunc(
          alternatives,
          false,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(laFunc.call(new MockParser([Alpha]), [])).to.equal(0);
        expect(laFunc.call(new MockParser([]), [])).to.equal(1); // empty alternative always matches
        expect(laFunc.call(new MockParser([Delta]), [])).to.equal(1); // empty alternative always matches
      });

      it("returns a boolean array for multiple accepted token IDs", () => {
        const alternative = [[Alpha], [Beta], [Charlie]];
        const table = buildSingleAlternativeLookaheadFunction(
          alternative,
          tokenStructuredMatcher,
          false,
        );

        assert(Array.isArray(table));
        expect(table[Alpha.tokenTypeIdx!]).to.be.true;
        expect(table[Beta.tokenTypeIdx!]).to.be.true;
        expect(table[Charlie.tokenTypeIdx!]).to.be.true;
      });

      it("returns a boolean array that excludes unmatched token IDs", () => {
        const alternative = [[Alpha], [Beta], [Charlie]];
        const table = buildSingleAlternativeLookaheadFunction(
          alternative,
          tokenStructuredMatcher,
          false,
        );

        assert(Array.isArray(table));
        expect(table[Delta.tokenTypeIdx!]).not.to.be.true;
        expect(table[Gamma.tokenTypeIdx!]).not.to.be.true;
      });

      it("returns an OPTION function that matches single- and multi-token paths", () => {
        const alternative = [[Alpha, Beta, Gamma], [Beta], [Charlie, Delta]];
        const laFunc = buildSingleAlternativeLookaheadFunction(
          alternative,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(laFunc.call(new MockParser([Alpha, Beta, Gamma]))).to.be.true;
        expect(laFunc.call(new MockParser([Beta]))).to.be.true;
        expect(laFunc.call(new MockParser([Charlie, Delta]))).to.be.true;
      });

      it("returns an OPTION function that rejects incomplete or mismatched paths", () => {
        const alternative = [[Alpha, Beta, Gamma], [Beta], [Charlie, Delta]];
        const laFunc = buildSingleAlternativeLookaheadFunction(
          alternative,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(laFunc.call(new MockParser([Alpha, Charlie, Gamma]))).to.be
          .false;
        expect(laFunc.call(new MockParser([Charlie]))).to.be.false;
        expect(laFunc.call(new MockParser([Charlie, Beta]))).to.be.false;
      });

      it("returns a multi-token OPTION function that matches category members", () => {
        const alternative = [[Alpha, ExtendsAlpha, ExtendsAlphaAlpha]];
        const laFunc = buildSingleAlternativeLookaheadFunction(
          alternative,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(
          laFunc.call(new MockParser([Alpha, ExtendsAlpha, ExtendsAlphaAlpha])),
        ).to.be.true;
        expect(
          laFunc.call(
            new MockParser([ExtendsAlpha, ExtendsAlpha, ExtendsAlphaAlpha]),
          ),
        ).to.be.true;
        expect(
          laFunc.call(
            new MockParser([
              ExtendsAlphaAlpha,
              ExtendsAlpha,
              ExtendsAlphaAlpha,
            ]),
          ),
        ).to.be.true;
        expect(
          laFunc.call(
            new MockParser([
              ExtendsAlphaAlpha,
              ExtendsAlphaAlpha,
              ExtendsAlphaAlpha,
            ]),
          ),
        ).to.be.true;
      });

      it("returns a multi-token OPTION function that rejects category mismatches", () => {
        const alternative = [[Alpha, ExtendsAlpha, ExtendsAlphaAlpha]];
        const laFunc = buildSingleAlternativeLookaheadFunction(
          alternative,
          tokenStructuredMatcher,
          false,
        );
        assert(typeof laFunc === "function");

        expect(
          laFunc.call(new MockParser([Gamma, ExtendsAlpha, ExtendsAlphaAlpha])),
        ).to.be.false;
        expect(
          laFunc.call(new MockParser([ExtendsAlpha, Alpha, ExtendsAlphaAlpha])),
        ).to.be.false;
        expect(
          laFunc.call(
            new MockParser([ExtendsAlphaAlpha, ExtendsAlpha, ExtendsAlpha]),
          ),
        ).to.be.false;
      });
    });
  });
});
