import { expect } from "chai";
import type { ErrorHandler } from "../../../src/parse/parser/traits/error_handler.js";
import { EmbeddedActionsParser } from "../../../src/parse/parser/traits/parser_traits.js";
import { createToken } from "../../../src/scan/tokens_public.js";
import { createRegularToken } from "../../utils/matchers.js";

describe("The error handler trait", () => {
  it("caches expected lookahead paths and reuses them on the next parse", () => {
    const A = createToken({ name: "A" });
    const B = createToken({ name: "B" });
    const C = createToken({ name: "C" });
    const unexpectedToken = createRegularToken(C, "C");

    class ErrorsParser extends EmbeddedActionsParser {
      constructor() {
        super([A, B, C]);
        this.performSelfAnalysis();
      }

      public choice = this.RULE("choice", () => {
        this.OR([
          { ALT: () => this.CONSUME(A) },
          { ALT: () => this.CONSUME(B) },
        ]);
      });
    }

    const parser = new ErrorsParser() as ErrorsParser &
      Pick<ErrorHandler, "lookaheadPathsForErrorsCache">;
    const errorLookaheadCache = parser.lookaheadPathsForErrorsCache;
    expect(errorLookaheadCache.size).to.equal(0);

    // First parse: populate the cache.
    parser.input = [unexpectedToken];
    parser.choice();

    expect(errorLookaheadCache.size).to.equal(1);
    const [cacheKey, paths] = errorLookaheadCache.entries().next().value!;
    expect(paths).to.deep.equal([[[A]], [[B]]]);

    // Second parse: check the error message with the original paths.
    parser.input = [unexpectedToken];
    parser.choice();
    expect(parser.errors[0].message).to.include(
      "1. [A]\n  2. [B]\nbut found: 'C'",
    );

    // Third parse: change the cached paths and check the new message.
    const CacheStateCheckTok = createToken({ name: "CacheStateCheck" });
    errorLookaheadCache.set(cacheKey, [[[CacheStateCheckTok]]]);
    parser.input = [unexpectedToken];
    parser.choice();
    expect(parser.errors[0].message).to.include(
      "1. [CacheStateCheck]\nbut found: 'C'",
    );
  });
});
