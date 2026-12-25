import { createToken } from "../../src/scan/tokens_public.js";
import {
  CstParser,
  MixedInParser,
} from "../../src/parse/parser/traits/parser_traits.js";
import { tokenStructuredMatcher as tokenStructuredMatcherStrict } from "../../src/scan/tokens.js";
import { createRegularToken } from "../utils/matchers.js";
import {
  setNodeLocationFull,
  setNodeLocationOnlyOffset,
} from "../../src/parse/cst/cst.js";

import { CstElement, CstNode, IToken, TokenType } from "@chevrotain/types";
import { expect } from "chai";

function createTokenVector(tokTypes: TokenType[]): any[] {
  return tokTypes.map((curTokType) => {
    return createRegularToken(curTokType);
  });
}

const tokenStructuredMatcher = tokenStructuredMatcherStrict as (
  a: CstElement,
  b: TokenType,
) => boolean;

function defineTestSuite(recoveryMode: boolean) {
  context(`CST Recovery: ${recoveryMode}`, () => {
    let A: TokenType;
    let B: TokenType;
    let C: TokenType;
    let D: TokenType;
    let E: TokenType;
    let ALL_TOKENS: TokenType[];

    before(() => {
      A = createToken({ name: "A" });
      B = createToken({ name: "B" });
      C = createToken({ name: "C" });
      D = createToken({ name: "D" });
      E = createToken({ name: "E" });

      ALL_TOKENS = [A, B, C, D, E];
    });

    it("Can output a CST for a flat structure", () => {
      class CstTerminalParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, { recoveryEnabled: recoveryMode });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.CONSUME(A);
          this.CONSUME(B);
          this.SUBRULE(this.bamba);
        });

        public bamba = this.RULE("bamba", () => {
          this.CONSUME(C);
        });
      }

      const input = [
        createRegularToken(A),
        createRegularToken(B),
        createRegularToken(C),
      ];
      const parser = new CstTerminalParser(input);
      const cst: any = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A", "B", "bamba");
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      expect(cst.children.bamba[0].name).to.equal("bamba");
      expect(tokenStructuredMatcher(cst.children.bamba[0].children.C[0], C)).to
        .be.true;
    });

    it("Can output a CST with labels", () => {
      class CstTerminalParser2 extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, { recoveryEnabled: recoveryMode });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.CONSUME(A, { LABEL: "myLabel" });
          this.CONSUME(B);
          this.SUBRULE(this.bamba, { LABEL: "myOtherLabel" });
        });

        public bamba = this.RULE("bamba", () => {
          this.CONSUME(C);
        });
      }

      const input = [
        createRegularToken(A),
        createRegularToken(B),
        createRegularToken(C),
      ];
      const parser = new CstTerminalParser2(input);
      const cst: any = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("myLabel", "B", "myOtherLabel");
      expect(tokenStructuredMatcher(cst.children.myLabel[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      expect(cst.children.myOtherLabel[0].name).to.equal("bamba");
      expect(
        tokenStructuredMatcher(cst.children.myOtherLabel[0].children.C[0], C),
      ).to.be.true;
    });

    it("Keeps Object.prototype labels local to each CST node", () => {
      class LabelParser extends CstParser {
        constructor() {
          super(ALL_TOKENS, { recoveryEnabled: recoveryMode });
          this.performSelfAnalysis();
        }

        public root = this.RULE("root", () => {
          this.SUBRULE(this.item, { LABEL: "constructor" });
          this.SUBRULE2(this.item, { LABEL: "constructor" });
        });

        public item = this.RULE("item", () => {
          this.CONSUME(A, { LABEL: "__proto__" });
        });
      }

      const parser = new LabelParser();
      const input = [createRegularToken(A), createRegularToken(A)];
      parser.input = input;
      const children = parser.root().children;
      expect(children).to.have.keys("constructor");
      const items = children["constructor"] as CstNode[];
      expect(items).to.have.lengthOf(2);
      for (const [index, item] of items.entries()) {
        expect(item.children).to.have.keys("__proto__");
        expect(item.children["__proto__"]).to.have.lengthOf(1);
        expect(item.children["__proto__"][0]).to.equal(input[index]);
      }
    });

    it("Can output a CST with labels in recovery", () => {
      class CstTerminalParserWithLabels extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: true,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.CONSUME(A, { LABEL: "myLabel" });
          this.CONSUME(B);
          this.SUBRULE(this.bamba, { LABEL: "myOtherLabel" });
        });

        public bamba = this.RULE("bamba", () => {
          this.CONSUME(C);
        });
      }

      const input = [createRegularToken(A), createRegularToken(B)];
      const parser = new CstTerminalParserWithLabels(input);
      const cst = parser.testRule();

      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("myLabel", "B", "myOtherLabel");
      expect(tokenStructuredMatcher(cst.children.myLabel[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;

      const bamba = cst.children.myOtherLabel[0] as CstNode;
      expect(bamba.name).to.equal("bamba");
      expect(bamba.recoveredNode).to.be.true;
    });

    it("Can output a CST for a Terminal - alternations", () => {
      class CstTerminalAlternationParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.OR([
            {
              ALT: () => {
                this.CONSUME(A);
              },
            },
            {
              ALT: () => {
                this.CONSUME(B);
                this.SUBRULE(this.bamba);
              },
            },
          ]);
        });

        public bamba = this.RULE("bamba", () => {
          this.CONSUME(C);
        });
      }

      const input = [createRegularToken(A)];
      const parser = new CstTerminalAlternationParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A");
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(cst.children.bamba).to.be.undefined;
    });

    it("Can output a CST for a Terminal - alternations - single", () => {
      class CstTerminalAlternationSingleAltParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.OR([
            {
              ALT: () => {
                this.CONSUME(A);
                this.CONSUME(B);
              },
            },
          ]);
        });
      }

      const input = [createRegularToken(A), createRegularToken(B)];
      const parser = new CstTerminalAlternationSingleAltParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A", "B");
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
    });

    it("Can output a CST for a Terminal with multiple occurrences", () => {
      class CstMultiTerminalParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.CONSUME(A);
          this.CONSUME(B);
          this.CONSUME2(A);
        });
      }

      const input = [
        createRegularToken(A),
        createRegularToken(B),
        createRegularToken(A),
      ];
      const parser = new CstMultiTerminalParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A", "B");
      expect(cst.children.A).to.have.length(2);
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.A[1], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
    });

    it("Can output a CST for a Terminal with multiple occurrences - iteration", () => {
      class CstMultiTerminalWithManyParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.MANY(() => {
            this.CONSUME(A);
            this.SUBRULE(this.bamba);
          });
          this.CONSUME(B);
        });

        public bamba = this.RULE("bamba", () => {
          this.CONSUME(C);
        });
      }

      const input = [
        createRegularToken(A),
        createRegularToken(C),
        createRegularToken(A),
        createRegularToken(C),
        createRegularToken(A),
        createRegularToken(C),
        createRegularToken(B),
      ];
      const parser = new CstMultiTerminalWithManyParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A", "B", "bamba");
      expect(cst.children.A).to.have.length(3);
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.A[1], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.A[2], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      expect(cst.children.bamba).to.have.length(3);

      const children = cst.children.bamba as CstNode[];
      expect(tokenStructuredMatcher(children[0].children.C[0], C)).to.be.true;
      expect(tokenStructuredMatcher(children[1].children.C[0], C)).to.be.true;
      expect(tokenStructuredMatcher(children[2].children.C[0], C)).to.be.true;
    });

    context("Can output a CST for an optional terminal", () => {
      class CstOptionalTerminalParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public ruleWithOptional = this.RULE("ruleWithOptional", () => {
          this.OPTION(() => {
            this.CONSUME(A);
            this.SUBRULE(this.bamba);
          });
          this.CONSUME(B);
        });

        public bamba = this.RULE("bamba", () => {
          this.CONSUME(C);
        });
      }

      it("path taken", () => {
        const input = [
          createRegularToken(A),
          createRegularToken(C),
          createRegularToken(B),
        ];
        const parser = new CstOptionalTerminalParser(input);
        const cst = parser.ruleWithOptional();
        expect(cst.name).to.equal("ruleWithOptional");
        expect(cst.children).to.have.keys("A", "B", "bamba");
        expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;

        const bamba = cst.children.bamba[0] as CstNode;
        expect(bamba.name).to.equal("bamba");
        expect(tokenStructuredMatcher(bamba.children.C[0], C)).to.be.true;
        expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      });

      it("path NOT taken", () => {
        const input = [createRegularToken(B)];
        const parser = new CstOptionalTerminalParser(input);
        const cst = parser.ruleWithOptional();
        expect(cst.name).to.equal("ruleWithOptional");
        expect(cst.children).to.have.keys("B");
        expect(cst.children.A).to.be.undefined;
        expect(cst.children.bamba).to.be.undefined;
        expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      });
    });

    it("Can output a CST for a Terminal with multiple occurrences - iteration mandatory", () => {
      class CstMultiTerminalWithAtLeastOneParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.AT_LEAST_ONE(() => {
            this.CONSUME(A);
          });
          this.CONSUME(B);
        });
      }

      const input = [
        createRegularToken(A),
        createRegularToken(A),
        createRegularToken(A),
        createRegularToken(B),
      ];
      const parser = new CstMultiTerminalWithAtLeastOneParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A", "B");
      expect(cst.children.A).to.have.length(3);
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.A[1], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.A[2], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
    });

    it("Can output a CST for a Terminal with multiple occurrences - iteration SEP", () => {
      class CstMultiTerminalWithManySepParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.MANY_SEP({
            SEP: C,
            DEF: () => {
              this.CONSUME(A);
            },
          });
          this.CONSUME(B);
        });
      }

      const input = [
        createRegularToken(A),
        createRegularToken(C),
        createRegularToken(A),
        createRegularToken(B),
      ];
      const parser = new CstMultiTerminalWithManySepParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A", "B", "C");
      expect(cst.children.A).to.have.length(2);
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.A[1], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;

      expect(cst.children.C).to.have.length(1);
      expect(tokenStructuredMatcher(cst.children.C[0], C)).to.be.true;
    });

    it("Can output a CST for a Terminal with multiple occurrences - iteration SEP mandatory", () => {
      class CstMultiTerminalWithAtLeastOneSepParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.AT_LEAST_ONE_SEP({
            SEP: C,
            DEF: () => {
              this.CONSUME(A);
            },
          });
          this.CONSUME(B);
        });
      }

      const input = [
        createRegularToken(A),
        createRegularToken(C),
        createRegularToken(A),
        createRegularToken(B),
      ];
      const parser = new CstMultiTerminalWithAtLeastOneSepParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("A", "B", "C");
      expect(cst.children.A).to.have.length(2);
      expect(tokenStructuredMatcher(cst.children.A[0], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.A[1], A)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;

      expect(cst.children.C).to.have.length(1);
      expect(tokenStructuredMatcher(cst.children.C[0], C)).to.be.true;
    });

    it("Can output a CST with node full location information", () => {
      class CstTerminalParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            nodeLocationTracking: "full",
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.SUBRULE(this.first);
          this.CONSUME(B);
          this.CONSUME(C);
          this.SUBRULE(this.empty);
          this.SUBRULE(this.second);
        });

        public first = this.RULE("first", () => {
          this.CONSUME(A);
        });

        public empty = this.RULE("empty", () => {});

        public second = this.RULE("second", () => {
          this.CONSUME(D);
        });
      }

      const input = [
        createRegularToken(A, "", 1, 1, 1, 2, 1, 2),
        createRegularToken(B, "", 12, 1, 3, 13, 1, 4),
        createRegularToken(C, "", 15, 2, 10, 16, 3, 15),
        createRegularToken(D, "", 17, 5, 2, 18, 5, 4),
      ];
      const parser = new CstTerminalParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("B", "C", "first", "empty", "second");
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.C[0], C)).to.be.true;

      const first = cst.children.first[0] as CstNode;
      expect(first.name).to.equal("first");
      expect(tokenStructuredMatcher(first.children.A[0], A)).to.be.true;
      expect(first.location).to.deep.equal({
        startOffset: 1,
        startLine: 1,
        startColumn: 1,
        endOffset: 2,
        endLine: 1,
        endColumn: 2,
      });

      const second = cst.children.second[0] as CstNode;
      expect(second.name).to.equal("second");
      expect(second.location).to.deep.equal({
        startOffset: 17,
        startLine: 5,
        startColumn: 2,
        endOffset: 18,
        endLine: 5,
        endColumn: 4,
      });

      expect((cst.children.empty[0] as CstNode).location).to.deep.equal({
        startOffset: -1,
        startLine: -1,
        startColumn: -1,
        endOffset: -1,
        endLine: -1,
        endColumn: -1,
      });

      expect(cst.location).to.deep.equal({
        startOffset: 1,
        startLine: 1,
        startColumn: 1,
        endOffset: 18,
        endLine: 5,
        endColumn: 4,
      });
    });

    it("Can output a CST with node onlyOffset location information", () => {
      class CstTerminalParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            nodeLocationTracking: "onlyOffset",
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.SUBRULE(this.first);
          this.CONSUME(B);
          this.CONSUME(C);
          this.SUBRULE(this.empty);
          this.SUBRULE(this.second);
        });

        public first = this.RULE("first", () => {
          this.CONSUME(A);
        });

        public empty = this.RULE("empty", () => {});

        public second = this.RULE("second", () => {
          this.CONSUME(D);
        });
      }

      const input = [
        createRegularToken(A, "1", 1, -1, -1, 2),
        createRegularToken(B, "2", 12, -1, -1, 13),
        createRegularToken(C, "3", 15, -1, -1, 16),
        createRegularToken(D, "4", 17, -1, -1, 18),
      ];
      const parser = new CstTerminalParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("B", "C", "first", "empty", "second");
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.C[0], C)).to.be.true;

      const first = cst.children.first[0] as CstNode;
      expect(first.name).to.equal("first");
      expect(tokenStructuredMatcher(first.children.A[0], A)).to.be.true;
      expect(first.location).to.deep.equal({
        startOffset: 1,
        endOffset: 2,
      });

      const second = cst.children.second[0] as CstNode;
      expect(second.name).to.equal("second");
      expect(second.location).to.deep.equal({
        startOffset: 17,
        endOffset: 18,
      });

      expect((cst.children.empty[0] as CstNode).location).to.deep.equal({
        startOffset: -1,
        endOffset: -1,
      });

      expect(cst.location).to.deep.equal({
        startOffset: 1,
        endOffset: 18,
      });
    });

    if (recoveryMode === false) {
      it("uses -1 for an empty CST node at EOF", () => {
        for (const nodeLocationTracking of ["full", "onlyOffset"] as const) {
          class EmptyAtEofParser extends CstParser {
            constructor(input: IToken[]) {
              super(ALL_TOKENS, { nodeLocationTracking });
              this.performSelfAnalysis();
              this.input = input;
            }

            public testRule = this.RULE("testRule", () => {
              this.CONSUME(A);
              this.SUBRULE(this.empty);
            });

            public empty = this.RULE("empty", () => {});
          }

          const parser = new EmptyAtEofParser([
            createRegularToken(A, "", 1, 1, 1, 2, 1, 2),
          ]);
          const cst = parser.testRule();
          const empty = cst.children.empty[0] as CstNode;

          expect(empty.location).to.deep.equal(
            nodeLocationTracking === "full"
              ? {
                  startOffset: -1,
                  startLine: -1,
                  startColumn: -1,
                  endOffset: -1,
                  endLine: -1,
                  endColumn: -1,
                }
              : { startOffset: -1, endOffset: -1 },
          );
          expect(cst.location).to.deep.equal(
            nodeLocationTracking === "full"
              ? {
                  startOffset: 1,
                  startLine: 1,
                  startColumn: 1,
                  endOffset: 2,
                  endLine: 1,
                  endColumn: 2,
                }
              : { startOffset: 1, endOffset: 2 },
          );
        }
      });
    }

    it("Can output a CST with no location information", () => {
      class CstTerminalParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, {
            nodeLocationTracking: "none",
            recoveryEnabled: recoveryMode,
          });
          this.performSelfAnalysis();
          this.input = input;
        }

        public testRule = this.RULE("testRule", () => {
          this.SUBRULE(this.first);
          this.CONSUME(B);
          this.CONSUME(C);
          this.SUBRULE(this.second);
        });

        public first = this.RULE("first", () => {
          this.CONSUME(A);
        });

        public second = this.RULE("second", () => {
          this.CONSUME(D);
        });
      }

      const input = [
        createRegularToken(A, "", 1, 1, 1, 2, 1, 2),
        createRegularToken(B, "", 12, 1, 3, 13, 1, 4),
        createRegularToken(C, "", 15, 2, 10, 16, 3, 15),
        createRegularToken(D, "", 17, 5, 2, 18, 5, 4),
      ];
      const parser = new CstTerminalParser(input);
      const cst = parser.testRule();
      expect(cst.name).to.equal("testRule");
      expect(cst.children).to.have.keys("B", "C", "first", "second");
      expect(tokenStructuredMatcher(cst.children.B[0], B)).to.be.true;
      expect(tokenStructuredMatcher(cst.children.C[0], C)).to.be.true;

      const first = cst.children.first[0] as CstNode;
      expect(first.name).to.equal("first");
      expect(tokenStructuredMatcher(first.children.A[0], A)).to.be.true;

      expect(first.location).to.be.undefined;

      const second = cst.children.second[0] as CstNode;
      expect(second.name).to.equal("second");
      expect(second.location).to.be.undefined;

      expect(cst.location).to.be.undefined;
    });

    it("Can access the current CSTNode via currCSTNode", () => {
      let capturedNodeInner: CstNode | undefined;
      let capturedNodeOuter: CstNode | undefined;

      class CurrCSTNodeParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, { recoveryEnabled: recoveryMode });
          this.performSelfAnalysis();
          this.input = input;
        }

        public outerRule = this.RULE("outerRule", () => {
          // Capture the current node at the start of the outer rule
          capturedNodeOuter = this.currCSTNode;
          this.CONSUME(A);
          this.SUBRULE(this.innerRule);
        });

        public innerRule = this.RULE("innerRule", () => {
          // Capture the current node at the start of the inner rule
          capturedNodeInner = this.currCSTNode;
          this.CONSUME(B);
        });
      }

      const input = [createRegularToken(A), createRegularToken(B)];
      const parser = new CurrCSTNodeParser(input);
      const cst = parser.outerRule();

      // The captured nodes should be the same objects as the returned CST nodes
      expect(cst.name).to.equal("outerRule");
      expect(capturedNodeOuter).to.equal(cst);

      const innerCst = cst.children.innerRule[0] as CstNode;
      expect(innerCst.name).to.equal("innerRule");
      expect(capturedNodeInner).to.equal(innerCst);
    });

    it("Can attach custom properties to the current CSTNode via currCSTNode", () => {
      class CurrCSTNodeCustomPropsParser extends CstParser {
        constructor(input: IToken[] = []) {
          super(ALL_TOKENS, { recoveryEnabled: recoveryMode });
          this.performSelfAnalysis();
          this.input = input;
        }

        public myRule = this.RULE("myRule", () => {
          this.CONSUME(A);
          this.CONSUME(B);
          // Attach custom metadata to the CSTNode currently being built.
          // ACTION() ensures this does not run during the grammar recording phase.
          this.ACTION(() => {
            (this.currCSTNode as any).customProp = "hello";
          });
        });
      }

      const input = [createRegularToken(A), createRegularToken(B)];
      const parser = new CurrCSTNodeCustomPropsParser(input);
      const cst = parser.myRule();

      expect((cst as any).customProp).to.equal("hello");
    });

    context("Error Recovery", () => {
      it("re-sync recovery", () => {
        class CstRecoveryParserReSync extends CstParser {
          constructor(input: IToken[] = []) {
            super(ALL_TOKENS, {
              recoveryEnabled: true,
            });
            this.performSelfAnalysis();
            this.input = input;
          }

          public root = this.RULE("root", () => {
            this.MANY(() => {
              this.OR([
                {
                  ALT: () => {
                    this.SUBRULE(this.first);
                  },
                },
                {
                  ALT: () => {
                    this.SUBRULE(this.second);
                  },
                },
              ]);
            });
          });

          public first = this.RULE("first", () => {
            this.CONSUME(A);
            this.CONSUME(B);
          });

          public second = this.RULE("second", () => {
            this.CONSUME(C);
            this.CONSUME(D);
          });

          public canTokenTypeBeInsertedInRecovery(tokType: TokenType): boolean {
            // we want to force re-sync recovery
            return false;
          }
        }

        const parser = new CstRecoveryParserReSync(
          createTokenVector([A, B, C, D]),
        );
        parser.root();
        expect(parser.errors).to.be.empty;
        const caches = parser as unknown as MixedInParser;
        expect(caches.resyncFollows).to.be.undefined;

        const input = createTokenVector([A, E, E, C, D]);
        parser.input = input;
        const cst = parser.root();
        const follows = caches.resyncFollows;
        expect(follows).to.be.an("object");
        expect(parser.errors).to.have.lengthOf(1);
        expect(parser.errors[0].message).to.include(
          "Expecting token of type --> B <--",
        );
        expect(parser.errors[0].resyncedTokens).to.have.lengthOf(1);
        expect(tokenStructuredMatcher(parser.errors[0].resyncedTokens[0], E)).to
          .be.true;

        // expect(parser.errors[0]).
        expect(cst.name).to.equal("root");
        expect(cst.children).to.have.keys("first", "second");

        const firstCollection = cst.children.first;
        expect(firstCollection).to.have.lengthOf(1);
        const first = firstCollection[0] as CstNode;
        expect(first.recoveredNode).to.be.true;
        expect(first.children).to.have.keys("A");
        expect(tokenStructuredMatcher(first.children.A[0], A)).to.be.true;
        expect(first.children.B).to.be.undefined;

        const secondCollection = cst.children.second;
        expect(secondCollection).to.have.lengthOf(1);
        const second = secondCollection[0] as CstNode;
        expect(second.recoveredNode).to.be.undefined;
        expect(second.children).to.have.keys("C", "D");
        expect(tokenStructuredMatcher(second.children.C[0], C)).to.be.true;
        expect(tokenStructuredMatcher(second.children.D[0], D)).to.be.true;

        parser.input = input;
        parser.root();
        expect(parser.errors).to.have.lengthOf(1);
        expect(caches.resyncFollows).to.equal(follows);
      });

      it("re-sync recovery nested", () => {
        class CstRecoveryParserReSyncNested extends CstParser {
          constructor(input: IToken[] = []) {
            super(ALL_TOKENS, {
              recoveryEnabled: true,
            });
            this.performSelfAnalysis();
            this.input = input;
          }

          public root = this.RULE("root", () => {
            this.MANY(() => {
              this.OR([
                {
                  ALT: () => {
                    this.SUBRULE(this.first_root);
                  },
                },
                {
                  ALT: () => {
                    this.SUBRULE(this.second);
                  },
                },
              ]);
            });
          });

          public first_root = this.RULE("first_root", () => {
            this.SUBRULE(this.first);
          });

          public first = this.RULE("first", () => {
            this.CONSUME(A);
            this.CONSUME(B);
          });

          public second = this.RULE("second", () => {
            this.CONSUME(C);
            this.CONSUME(D);
          });

          public canTokenTypeBeInsertedInRecovery(tokType: TokenType): boolean {
            // we want to force re-sync recovery
            return false;
          }
        }

        const input = createTokenVector([A, E, E, C, D]);
        const parser = new CstRecoveryParserReSyncNested(input);
        const cst = parser.root();
        expect(parser.errors).to.have.lengthOf(1);
        expect(parser.errors[0].message).to.include(
          "Expecting token of type --> B <--",
        );
        expect(parser.errors[0].resyncedTokens).to.have.lengthOf(1);
        expect(tokenStructuredMatcher(parser.errors[0].resyncedTokens[0], E)).to
          .be.true;

        expect(cst.name).to.equal("root");
        expect(cst.children).to.have.keys("first_root", "second");

        const firstRootCollection = cst.children.first_root;
        expect(firstRootCollection).to.have.lengthOf(1);
        const firstRoot = firstRootCollection[0] as CstNode;
        expect(firstRoot.children).to.have.keys("first");

        const first = firstRoot.children.first[0] as CstNode;
        expect(first.recoveredNode).to.be.true;
        expect(first.children).to.have.keys("A");
        expect(tokenStructuredMatcher(first.children.A[0], A)).to.be.true;
        expect(first.children.B).to.be.undefined;

        const secondCollection = cst.children.second;
        expect(secondCollection).to.have.lengthOf(1);
        const second = secondCollection[0] as CstNode;
        expect(second.recoveredNode).to.be.undefined;
        expect(second.children).to.have.keys("C", "D");
        expect(tokenStructuredMatcher(second.children.C[0], C)).to.be.true;
        expect(tokenStructuredMatcher(second.children.D[0], D)).to.be.true;
      });
    });
  });
}

it("ignores synthetic tokens when updating CST locations", () => {
  const onlyOffset = { startOffset: -1, endOffset: -1 };
  setNodeLocationOnlyOffset(onlyOffset, {
    startOffset: -1,
    endOffset: -1,
  });
  setNodeLocationOnlyOffset(onlyOffset, { startOffset: 1, endOffset: 2 });
  expect(onlyOffset).to.deep.equal({ startOffset: 1, endOffset: 2 });

  const full = {
    startOffset: -1,
    startLine: -1,
    startColumn: -1,
    endOffset: -1,
    endLine: -1,
    endColumn: -1,
  };
  setNodeLocationFull(full, {
    startOffset: -1,
    startLine: -1,
    startColumn: -1,
    endOffset: -1,
    endLine: -1,
    endColumn: -1,
  });
  setNodeLocationFull(full, {
    startOffset: 1,
    startLine: 2,
    startColumn: 3,
    endOffset: 4,
    endLine: 5,
    endColumn: 6,
  });
  expect(full).to.deep.equal({
    startOffset: 1,
    startLine: 2,
    startColumn: 3,
    endOffset: 4,
    endLine: 5,
    endColumn: 6,
  });
});

defineTestSuite(true);
defineTestSuite(false);
